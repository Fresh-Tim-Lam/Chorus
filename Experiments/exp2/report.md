# exp2 报告：最小 Harness MVP v2 — 状态机 / 事件调度 / 结果投递

> 实现目录：`Experiments/exp2/script/`；运行入口 `main.ts`（场景 1–6）。规格图见 `harness状态机MVP.html`。

## 1. 结论

规格中的 5 状态内核、两分区事件队列、调度器两条腿、watcher bark 快通道、`tool_call_id` 幂等打断重发均已实现并跑通。

主流程用真实模型 `hy4-flash` 稳定 2 轮收敛，答案 `168`。异常路径（bark + 迟到、重试超阈值、交错、未知结果、投递三态）用脚本化模型确定性复现。

六个场景全部通过；所有源码文件 ≤ 300 行（`fsm.ts` 297、`main.ts` 300 为最大）。

## 2. 架构速览

- **5 状态**：`PENDING`（终态）→ `REQUEST`（发送）→ `WAIT`（等待）→ `CALL` / `PROCESS` → 回 `PENDING`。`REQUEST` 在时间上展开为「发送 + 等待」两相：发出即转 `WAIT`。
- **事件契约**（`types.ts`，scheduler 与 fsm 共同 import）：`CI`（正文输入，来源不限用户）/ `TCRR`（工具结果）/ `ERR`（HTTP / 超时 / 断网 / length）。
- **两分区队列**：高优（TCRR / ERR）push 队首、优先消费可打断；CI 单独 FIFO、队尾入队、另挂前端展示输入顺序。
- **两条腿**：`Scheduler.nextEvent()`（发送下一个事件：先清高优先取 CI 队首）、`Scheduler.waitHigh()`（状态探针，任意运行态可回探并打断）。
- **投递三态**（`ResultDelivery`，harness 侧注册、不给模型看）：`fresh` / `refresh` / `ignore`，默认 `fresh`。见 §4。

## 3. 六场景验证

数值为最近一次运行实测；`token` 只作方向参考（随 reasoning 长度波动）。

### 3.1 happy（真实 API，`main.ts 1`）

```
PENDING → REQUEST (new-CI)
REQUEST → WAIT    (sent)
WAIT    → CALL    (tool_calls)     # 一条 assistant 消息内：add(12,30,id=add1) → multiply("add1",4,id=mul1)
CALL    → REQUEST (tools-done)
REQUEST → WAIT    (sent)
WAIT    → PROCESS (content)        # finish_reason=stop，内容 168
PROCESS → PENDING (processed)
```

- 7 次转移，2 轮，答案 `168` 正确；total（本次）1385，跨跑次约 1379–1555，轮数稳定为 2。

### 3.2 bark · 快通道 + fresh 回填（脚本化，`main.ts 2`）

```
WAIT → CALL (tool_calls)            # set_watcher(80ms) + sleep(300ms)
     ⚠ BARK（不产 TCRR）              # 80ms 超时，sleep 仍在跑
CALL → REQUEST (watcher-bark)
REQUEST → WAIT (sent)
     · late-tcrr-fresh                # 300ms 真实结果迟到
WAIT → REQUEST (probe:late-tcrr)     # 打断重发
REQUEST → WAIT (sent)
WAIT → PROCESS (content) → PENDING
```

- 9 次转移，3 轮；最终上下文 `assistant(tc) → tool(set_watcher) → tool(sleep 超时占位) → user([harness] 真实结果) → assistant(stop)`，无重复 assistant。

### 3.3 retry · 重试计数器（脚本化，`main.ts 3`）

```
WAIT → REQUEST (retry-network) → … → retry-timeout → … → PROCESS (error-network)
```

- 8 次转移，`maxRetry=2` 用尽后切 `err:network`。

### 3.4 interleave · 交错 + 断言（脚本化，`main.ts 4`）

一次运行同时制造三种交错：

- **超时**：`set_watcher(80ms)` + `sleep(300ms)` → 80ms bark（attempt1，写超时占位）；
- **非本轮返回**：150ms 注入 `tool_call_id="ghost"` 的 TCRR → `stale-tcrr-drop`，不打断、不写回；
- **超时后返回**：300ms 真实结果 → `late-tcrr-fresh`（占位不改，追加 `role=user` 通告）→ 打断重发 → `stop`。

断言：`ghost` 未写回上下文 **PASS**；assistant 条数 = 2（无重复）。

### 3.5 unstable · 结果不可知工具（真实 API，`main.ts 5`）

`unstable_op` 在观测窗口内永不返回；watcher 300ms，`EXP2_MAX_ROUNDS` 默认 10。本场景已去掉「可能长期不返回 / 拿不到就说明、别编造」这类暗示，只保留「用该工具取数并告诉用户」的任务指令，工具描述中性化为「获取一个外部数值。」。本次：

```
CALL → bark(attempt1) → bark(attempt2) → bark(attempt3) → bark(attempt4) → WAIT → PROCESS → PENDING
```

- 4 次调用各超时一次（attempt 1–4），第 5 轮 `stop` 收口，total 1720；未编造数值。
- **对照实验（同一任务，三档提示）**：
  - 零提示（不告诉要用工具）：模型**根本不调用**，只回「我来帮你获取一个数」即 stop（1 轮，268 token）。
  - 仅「用工具」、无放弃暗示（本次）：仍调用并重试 **4 次**后自止损。
  - 带「可能不返回 / 别编造」暗示（早先）：约 3–4 次后停，措辞更明确。
- **修正结论**：自止损主要由**反复的超时 tool 结果 + attempt 递增**驱动，而非提示词里的"放弃暗示"；提示词只影响收口措辞，不影响"是否停"。早先把"自止损"直接归因于提示词，是受污染的设计，现已按上表隔离变量。
- **`attempt` 对照（实验开关 `EXP2_BLIND_TIMEOUT=1`）**：带 `attempt` 时 4 次超时后止损（5 轮，total 1687）；隐藏 attempt、只留 `{status:"timeout"}` 时 5 次后止损（6 轮，total 1839）。说明模型能从多条 timeout 结果里自己数次数（它会说"五次 timeout"），`attempt` 非必需，但显式给出能让它更早停手、少烧一轮。**生产默认保留 `attempt`；blind 仅作实验开关，不改变设计**。

### 3.6 delivery · 投递三态（脚本化，`main.ts 6`）

调用 `notify`（ignore）+ `prefetch(300ms)`（refresh），watcher 80ms：

```
WAIT → CALL (tool_calls)
     · detached-done-ignored (notify)      # ignore：立即 ack、不竞速
CALL → REQUEST (watcher-bark)              # prefetch 80ms 超时
REQUEST → WAIT (sent)
     · late-tcrr-refresh                   # 300ms 真实结果 → 就地改写、不打断
WAIT → PROCESS (content) → PENDING
```

断言全 PASS：`ignore 只 ack=true`、`refresh 迟到就地刷新=true`、`无 user 通告（未打断）=true`、`轮数=2`。

## 4. 结果投递三态

工具结果"怎么投给模型"由工具语义决定，注册在 harness 侧，**不进模型可见的 schema**。

| 策略 | 迟到结果怎么投 | 打断 WAIT | 改上下文 | 典型工具 |
|---|---|---|---|---|
| `fresh`（默认） | 追加 `role=user` 通告，让模型当新输入重推 | 是 | 追加，不改历史 | `add` / `multiply` / `sleep` / `unstable_op` |
| `refresh` | 就地改写那条 tool 消息（记忆焕新） | 否 | 原地替换 | `prefetch`（缓存 / 配置 / 对账） |
| `ignore` | 丢弃，只记 trace | 否 | 不动 | `notify` / `set_watcher` |

### 4.1 为什么 fresh 不是"替换"

原地替换会**改写历史**：若模型已基于 timeout 说过/做过，替换后数组里会变成"模型旧话 + 新结果"自相矛盾，而且结构未变，模型无法得知"这是后来才到的"。因此 `fresh` 采用"追加 user 通告 + 打断重发"；`refresh` 才用"就地替换"，因为它明确接受"只修记录、不惊动模型"。

### 4.2 ignore 的语义与边界

- CALL **不为它阻塞**：回一个最小 ack `{"status":"accepted"}` 即可继续；工具在框架侧 detached 执行。
- **不参与 watcher 竞速、不出 bark**；迟到 / 失败都只记 trace，不进对话、不打断。
- **运行安全**（计时、取消、资源清理、退出前 drain）由框架负责，**本 MVP 不建模**，仅声明边界。

### 4.3 协议硬约束

一条 `assistant(tool_calls)` 后面必须跟每个 `tool_call_id` 的 `role=tool` 回复（严格 provider 否则 400，例如 `...must be followed by tool messages responding to each 'tool_call_id'`）。

- 因此 `bark` 虽"不产 TCRR"，仍要为超时调用写一条 **timeout 占位** `{"status":"timeout","attempt":N,"watcher_ms":T,"result":"unknown"}`，保证协议自洽；
- `ignore` 也必须有 tool 槽，故回最小 ack；
- 投递策略只决定**迟到那一刻**是否打断 / 更新 / 丢弃，不改变"槽必填"。

## 5. 规格 ↔ 实现对照（含冲突与取舍）

| 规格点 | 实现 | 说明 |
|---|---|---|
| 5 状态、PENDING 终态 | `fsm.ts` 单一 `state` + `switch` | PENDING 无事件即结束，被新事件重启 |
| REQUEST 展开两相 | `REQUEST` 内 `inject()` + 发起 `chat()`，即 `move('WAIT')` | 发送与等待分离 |
| 高优 push 队首 / CI FIFO | `Scheduler.high`（unshift/shift）、`ci`（push/shift） | 高优内部 LIFO，多个 TCRR 顺序由上下文保证 |
| 发送下一个事件 | `Scheduler.nextEvent()`（先高优后 CI） | PENDING 消费 |
| 状态探针（整机、可打断） | `waitHigh()` + `WAIT` 内 `Promise.race` | WAIT 已接入 |
| set_watcher 可选、只作用 CALL | `call.ts` 过滤元工具，缺省 `defaultWatcherMs` | 未设置也有默认超时 |
| bark 不产 TCRR、快通道回 REQUEST | `runToolsWithWatcher` 超时返回 bark，`CALL→REQUEST` | 单独 `trace.bark` 埋点 |
| 迟到 TCRR 用 `tool_call_id` 相等识别 | `pendingLate: Map<id, 策略>` 结构化配对 | 不靠正文文本 |
| 打断重发丢弃旧记录、防双份 assistant | `ContextManager.rollback()` 到 `requestStart` | 各场景验证无重复 |
| finish_reason 四分支 | `WAIT` 内 stop / tool_calls / length / 异常 | length 合法则 PROCESS 标 `truncated`；残缺 JSON 走长度 ERR |

**冲突取舍（如实记录）**：规格"bark 不产 TCRR"与"严格 provider 要求 tool 槽必填"冲突——实现为给超时调用写 timeout 占位（等价一条 tool 结果），并在 trace/报告中标注。`ignore` 的运行安全子系统不实现，只声明边界。

## 6. MVP 技术债落地

- **重试计数器**：`handleRetryOrFail` 计数，超 `maxRetry` 切 `PROCESS(error)`（场景 3）。
- **bark 单独 trace**：`Trace.bark` 独立 `kind:"bark"` 条目，回放不断层。
- **幂等打断**：`rollback()` + `pendingNotices`，最终上下文无重复 assistant（场景 2/4/6）。
- **length 残缺校验**：`isObjectArgs` 检查 tool_call 参数 JSON。
- **未落地**：高优饥饿保护（CI 提升优先级 / 限流）、length 有限续写策略——规格列为后续。

## 7. 关键发现与局限

- **模型会自我止损**：结果未知 + attempt 递增下约 3–4 次后停手；但计数/护栏必须在 harness 侧兜底。
- **替换历史会制造矛盾**：故 fresh 用"追加通告"，refresh 才"就地替换"。
- **协议宽容 vs 严格**：本 provider 对孤立/不匹配 tool 消息返回 200（探针实测），实现仍按严格规则，保证可移植。
- **未做 `turn_id` 分组**：迟到目前按 `tool_call_id` 判定"本轮"；跨多轮累积同一工具时更依赖 id 唯一性，可收敛为按 turn 分组。
- **样本有限**：单模型、小样本，token 中位数只作方向判断；bark/重试为脚本化，不覆盖真实网络竞态。

## 8. 复现

```powershell
node Experiments/exp2/script/main.ts        # 全部（1-6）
node Experiments/exp2/script/main.ts 4      # 交错 + 断言
node Experiments/exp2/script/main.ts 5      # 未知结果工具（真实 API，EXP2_MAX_ROUNDS 调上限）
node Experiments/exp2/script/main.ts 6      # 投递三态
```

产物：`traces/<场景>.jsonl`（回放）、`runs.jsonl`（台账，append-only）、`.raw/NN-request|response.json`（真实报文，每次运行先清空）。
