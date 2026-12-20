# exp2 — 最小 Harness MVP v2：状态机 + 事件调度

按规格《最小 Harness MVP v2》落地可运行实现：5 状态内核 + 两分区事件队列 + 调度器「发送下一个事件 / 状态探针」两条腿 + watcher bark 快通道 + `tool_call_id` 幂等打断重发。主干跑真实 API，异常路径用脚本化模型做确定性验证。

## 运行

```powershell
node Experiments/exp2/script/main.ts      # 依次跑全部（1-6）
node Experiments/exp2/script/main.ts 3    # 只跑 3=retry
node Experiments/exp2/script/main.ts bark # 也可用名字
```

| 编号 | 场景 | 说明 |
|---|---|---|
| 1 | happy | 真实 API 主流程（2 轮收敛） |
| 2 | bark | watcher 超时快通道 + 迟到 TCRR 回填 |
| 3 | retry | 重试计数器超阈值切 ERR |
| 4 | interleave | 脚本化交错（超时 / 超时后返回 / 非本轮返回）并断言 |
| 5 | unstable | 真实 API 结果不可知工具 + 反复超时（`EXP2_MAX_ROUNDS` 调上限） |
| 6 | delivery | 投递策略三态：`notify`=ignore（不阻塞只 ack）、`prefetch`=refresh（迟到就地刷新不打断） |

每次运行先清空 `.raw/` 再写入本次请求/响应；脚本化场景也落盘，`model` 字段标为 `scripted:<场景>`。默认仍写回原有 `.raw/`、`traces/`、`runs.jsonl`；设置 `EXP2_OUT_DIR` 可把这些输出重定向到临时目录，不改写历史数据：

```bash
EXP2_OUT_DIR=/tmp/exp2-verify node Experiments/exp2/script/main.ts bark
```

## AgentSpec 与多 agent 通信

- `agent-spec.ts`：最小 `AgentSpec`（`id` / `role` / `duty` / `seed` / `tools` / `model` / `entry` / `runtime`）与装配函数；只组装现有 `Kernel`/`Scheduler` 外围，不重写生命壳。`main.ts` 的 6 个场景已改为由 `AgentSpec` 装配，状态机行为不变。
- `communication.ts`：`MessageBus`（按 agent id 投递到 inbox）+ `AgentSession`（每回合新建 Kernel、复用同一上下文/队列/工具/模型；inbox 只在回合边界注入，回合中收到消息只排队不打断）。`send_message` 是装配层注入的通信工具。
- `multi-agent-demo.ts`：不依赖真实 API key 的离线 demo，脚本化两个 agent（alpha/beta）演示投递、回合中排队、回合边界接收与回复；默认输出到系统临时目录，也可用 `EXP2_DEMO_OUT` 指定目录：

```bash
node Experiments/exp2/script/multi-agent-demo.ts
```

## 职责

- `script/`：内核与调度层实现。`types.ts` 是事件契约（CI / TCRR / ERR），scheduler 与 fsm 共同 import；`agent-spec.ts` 是 agent 装配层，`communication.ts` 是最小多 agent 通信层。
- `script/` 之外只有数据目录：`.raw/`（真实 API 请求/响应原文）、`traces/`（逐场景 JSONL 回放）、`runs.jsonl`（运行台账）。

## 边界

- 只在 `Experiments/exp2/` 内读写；密钥 `Experiments/hy4flash.txt` 只读、不打印、不落日志。
- 内核只管状态转移；Model Server / ToolsRouter / 上下文 / 前端 / trace 均为核心之外的外围支撑，只被调用、不改变状态。
- 不追求多工具复杂语义，工具保留 `add` / `multiply` / `sleep` / `set_watcher`，外加演示投递策略的 `unstable_op`（fresh）/ `prefetch`（refresh）/ `notify`（ignore）；多 agent 通信工具 `send_message` 只在 agent 装配层绑定 `MessageBus` 时可用。

## 依赖

- Node ≥ 24 可直接 `node xxx.ts`（类型擦除，无需构建）。用 `import type` 与 `.ts` 扩展名导入。
- 真实模型：`https://tokenhub.tencentmaas.com/v1/chat/completions`，模型 `hy4-flash`；可用 `OPENAI_BASE_URL` / `OPENAI_MODEL` 覆盖。

## 设计取舍

- **内核职责边界**：queue↔内核只有两条腿——`Scheduler.nextEvent()`（发送下一个事件：先清高优分区再取 CI 队首）与 `Scheduler.waitHigh()/probe()`（状态探针，任意运行态可回探并打断）。内核不直接操作队列结构。
- **REQUEST 两相**：`REQUEST` 只做「注入 + 发出」，发出即 `WAIT`；`WAIT` 内按 `finish_reason` 收口（stop→PROCESS，tool_calls→CALL，length→PROCESS 并标记截断，传输异常→重试或切 ERR）。
- **TCRR 两条路**：正常工具完成 → `CALL` 把结果写回上下文并 `pushTcrr` 入队首，随后 `CALL→REQUEST`；`REQUEST` 入口 `drainHigh()` 消费本次触发的 TCRR，避免误打断下一次 `WAIT`。迟到 TCRR → 入队后由 `WAIT` 的状态探针按 `tool_call_id` 相等打断重发。
- **bark 语义**：watcher 超时**不产 TCRR**，走快通道 `CALL→REQUEST`；已启动工具继续跑，完成时作为迟到 TCRR 入队，再由探针打断、回填真实结果。bark 单独写 trace（不进队列，否则回放断层）。
- **幂等重发**：`ContextManager` 以 `requestStart` 为「当前请求记录」回滚点；`WAIT→REQUEST` 打断/重试时 `rollback()` 丢弃旧记录，再提交迟到结果，避免上下文出现双份 assistant。
- **投递策略（`ResultDelivery`）**：按工具语义分三态，harness 侧注册、不给模型看。`fresh`（默认）迟到→追加 `user` 通告并打断；`refresh` 迟到→就地改写占位、不打断（记忆焕新）；`ignore`→`CALL` 不为它阻塞、只回最小 ack、迟到/失败只记 trace 且不出 bark。`set_watcher` 归 `ignore`。运行安全/生命周期（计时、取消、清理）属框架职责，本 MVP 不建模。
- **确定性优先**：bark、重试、投递三态等异常路径用 `ScriptedModelClient` 注入延时/错误，保证可复现；真实 API 只跑主流程，验证协议与两轮收敛。

## 约束

- 每个源码文件 ≤ 300 行（fsm 297 为最大）；新增视觉/结构以规格图为准，不自创状态或连线。
- `traces/` 与 `runs.jsonl` 只追加；`.raw/` 每次 happy 运行前清空。
- 规格未言明处（如 bark 期间中途请求缺 tool 结果）不做兼容层，按最小可运行语义实现并在 `report.md` 记冲突点。
