# exp2 生命壳与单 agent 框架分析，及与 DSH 单 agent 框架对照

> 工作范围：`Experiments/`。本轮只做分析，不改 `Experiments/exp2/script/`、产品 `src/`、测试或 `dist/`，不读写密钥，不迁移 `Experiments/`，不改 `scripts/check-layout.mjs` 白名单。  
> 分析对象：`Experiments/exp2`（最小 Harness MVP v2）；对照参考：仓库内 DSH 接入代码（`src/runtime/`、`src/daemon/commands/`）与 DSH 文档整理（`docs/research/agent-framework/`、`docs/refs/dsh-capability-notes.md`）。  
> 配套产物：[架构图 1（exp2）](exp2-life-shell-and-agent.svg)、[架构图 2（DSH）](dsh-single-agent.svg)、[对比表](comparison-table.md)。

## 0. 证据分级与结论摘要

### 0.1 证据分级（全文标签）

| 标签 | 含义 |
|---|---|
| 【已确认·代码】 | 直接来自本工作区源码的静态事实，可回到文件与符号核对。 |
| 【已确认·数据】 | 仓库内 `runs.jsonl` / `traces/` / `report.md` 等已有产物直接可见的事实。 |
| 【文档证据·DSH】 | 来自仓库内文档对 DSH 外部 checkout 的整理；该 DSH checkout 不在本工作区，本轮未复核 DSH 源码或运行行为。 |
| 【推测】 | 基于代码/文档的推断，未运行验证；不得当作已发生事实。 |

### 0.2 五条结论

1. 【已确认·代码】`Experiments/exp2` 已经有一套可运行的单进程、单事件循环生命壳：5 状态 `Kernel`、两分区 `Scheduler`、上下文/工具/模型/观测外围，以及 watcher bark 与迟到 TCRR 打断重发机制；源码在 `Experiments/exp2/script/`，入口在 `main.ts` 的 6 个场景函数。
2. 【已确认·代码】exp2 目前**没有独立的单 agent 框架层**（按仓库说法是 L1 / PersonalFrameworkDefinition 那一层）：没有 RoleSpec、AgentIdentity、Generation、Session 持久化、WorkflowDefinition/WorkflowRun、记忆卡、必读清单、工具绑定/审批。当前承担「单 agent 装配」的是 `main.ts` 每个 `scenario*` 函数里的手工 `new` 与字符串常量。
3. 【已确认·代码】exp2 的生命壳本身也只是 MVP：状态机/队列/投递三态可读且结构清楚，但存在若干可证缺口，例如 CI 载荷未注入上下文、正常工具完成时 TCRR 重复入队、WAIT 内高优 ERR 被丢弃、probe 打断后旧模型请求未 abort、trace 追加而序号重置、工具异常可击穿 `Kernel.run()`。
4. 【文档证据·DSH】DSH 单 agent 框架是一个更完整的宿主运行时：Agent 是带独立 session 与工具权限的活实例；Session 级 append-only `SessionEvent` 日志是模型上下文的唯一来源；turn/step/round 分层；定义层有 preset/persona/model route/spawn mode/tool filter；能力层有 scoped ToolRegistry、统一工具执行管线、Skill、Guard；上下文有每步 system prompt 组装、durable 注入、compaction、goal/plan。
5. 【已确认·代码 + 文档证据·DSH】Chorus 现有的 DSH 接入代码只是**薄适配层**：`DshRuntime` 通过 SDK `DeepSeekHarness` 起 `profile=sdk` 的 dsh 子进程，单轮传一个 prompt 字符串，只拿回 `finalResponse/finishReason/sessionId/events 数/notifications 数/resumed`，并强制 `read-only`；没有使用 DSH 的工具注册、上下文注入、记忆卡、事件流等细粒度能力。因此「DSH 本体能力」与「Chorus 实际用到的 DSH 能力」必须分开看。

---

## 1. 第一步：审视 `Experiments/exp2` 的底层生命壳

### 1.1 入口与目录地图

【已确认·代码】

| 位置 | 角色 | 事实 |
|---|---|---|
| `Experiments/exp2/script/main.ts` | 唯一运行入口 | 可用 `node main.ts [1-6|名称]` 选择场景；场景映射：1 happy、2 bark、3 retry、4 interleave、5 unstable、6 delivery；无参数顺序跑 6 个。入口自己读取 `OPENAI_BASE_URL` / `OPENAI_MODEL`，密钥从 `Experiments/hy4flash.txt` 读取。 |
| `Experiments/exp2/script/fsm.ts` | 生命壳内核 | `Kernel` 类：5 状态、`run()` while-switch 循环、`move()`、事件消费、REQUEST/WAIT/CALL/PROCESS 处理、重试计数、轮数上限、用量累计。 |
| `Experiments/exp2/script/scheduler.ts` | 事件队列/节律器 | `Scheduler`：`high`（TCRR/ERR，`unshift` 入队首、`shift` 出队首）与 `ci`（FIFO，`push`/`shift`）；`nextEvent()`、`probe()`、`waitHigh()`、`consumeHigh()`、`drainHigh()`、`pushCI()`、`pushTcrr()`。 |
| `Experiments/exp2/script/types.ts` | 事件与共享契约 | `State`、`ErrReason`、`FinishReason`、`ResultDelivery`、`CIEvent`、`TCRREvent`、`ErrEvent`、`ToolCall`、`ToolSchema`、`ToolOutcome`、`Message`、`ModelClient`、`FrontendSink`、`Decision`。只声明类型。 |
| `Experiments/exp2/script/kernel-types.ts` | 内核依赖/结果类型 | `KernelDeps` 与 `KernelResult`。 |
| `Experiments/exp2/script/context.ts` | 上下文管理（外围） | `ContextManager`：内存 `messages`、`seed()`、`inject()`、`commitAssistant()`、`commitTool()`、`commitUser()`、`replaceToolResult()`、`rollback()`、`transcript()`。 |
| `Experiments/exp2/script/tools.ts` | 工具路由/声明（外围） | `SCHEMAS`（7 个工具定义）、`DELIVERY`（投递策略表）、`deliveryOf()`、`schemasFor()`、`ToolsRouter`（参数解析、本地执行、`cache` 幂等、`results` 引用表）。 |
| `Experiments/exp2/script/call.ts` | CALL 阶段逻辑 | `runToolsWithWatcher()` 与 `executeToolTurn()`：元工具 `set_watcher`、`watched`/`detached` 分流、watcher 竞速、bark 超时占位、迟到结果回调、ignore 只 ack。 |
| `Experiments/exp2/script/model.ts` | Model Server 适配（外围） | `RealModelClient`：OpenAI Chat Completions HTTP 非流式请求；`ScriptedModelClient`：脚本化确定性步骤；均把请求/响应落到 `.raw/`。`normalizeFinish()` 规整 finish_reason。 |
| `Experiments/exp2/script/trace.ts` | 观测 | `Trace`：`transition()`、`bark()`、`write()`；每条追加到 `traces/<scenario>.jsonl`，同时打印到控制台。 |
| `Experiments/exp2/script/kernel-helpers.ts` | 纯函数 | `errEventFrom()` 规整错误为 `ERR`；`decideLate()` 按 `fresh/refresh/ignore` 给出迟到结果动作与 harness 通告文本。 |
| `Experiments/exp2/script/util.ts` | 小工具 | `nid()`、`sleep()`、`sleepUnref()`、`safeJson()`、`isObjectArgs()`。 |
| `Experiments/exp2/harness状态机MVP.html` | 规格图 | 用户侧状态机与事件调度规格图；`report.md` 说明实现按此图。 |
| `Experiments/exp2/.raw/` | 持久化报文 | 真实/脚本模型的 `NN-request.json`、`NN-response.json`；每个场景开始 `clearRaw()` 清空。 |
| `Experiments/exp2/traces/` | 回放轨迹 | 6 个场景各一个 JSONL；追加写。 |
| `Experiments/exp2/runs.jsonl` | 运行台账 | 每次场景运行追加一行摘要（`ts/scenario/transitions/rounds/totals/finish/finalState`）。 |

源码规模：`Experiments/exp2/script/` 共 12 个 `.ts` 文件、约 1453 行；单文件最大 `main.ts` 300 行、`fsm.ts` 297 行，均在 README 所说的 ≤300 行约束内（【已确认·代码】）。

### 1.2 运行时循环与状态机

【已确认·代码】`Kernel.run()` 是一个单循环：

```text
while (!finished):
  PENDING  -> onPending()   同步
  REQUEST  -> await onRequest()
  WAIT     -> await onWait()
  CALL     -> await onCall()
  PROCESS  -> onProcess()   同步
结束时 trace.write('end', ...) 并返回 KernelResult
```

`move(to, via, detail)` 是唯一状态写入口：写 `transition` trace、离开 `WAIT` 时清掉模型超时 timer、更新 `state` 与 `transitions` 计数。

五状态的实际职责：

| 状态 | 代码行为 | 进入下一状态 |
|---|---|---|
| `PENDING` | `scheduler.nextEvent()`；无事件则 `finished = true`；`ERR` 事件则设 `errPayload`；`trace.write('event-consume')`。 | `ERR` → `PROCESS`（`err-event`）；其他事件 → `REQUEST`（`new-CI` / `new-TCRR`）。 |
| `REQUEST` | 若 `resendFromInterrupt` 则 `context.rollback()`；把 `pendingNotices` 逐条 `commitUser()` 后清空；`scheduler.drainHigh()`（只写 `request-trigger` trace，不把事件写入上下文）；`round += 1`；超过 `maxRounds` 则 `truncated = true`、`finalContent = '（达到最大轮数 ...）'` 并转到 `PROCESS`；否则 `context.inject()` 取消息、创建 `AbortController` 与 `setTimeout(modelTimeoutMs)`、调用 `model.chat({messages, tools: toolSchemas}, signal)` 存入 `inflight`。 | `WAIT`（`sent`）或 `PROCESS`（`round-guard`）。 |
| `WAIT` | `race()` = `Promise.race([inflight.then(response/error), scheduler.waitHigh() -> probe])`；对 `probe` 消费一个高优事件：若为 `TCRR` 且 `pendingLate` 命中该 `tool_call_id`，按投递策略决定 `fresh`（追加 notice + 设置重发）或 `refresh`（`replaceToolResult` + 继续等）；其他情况写 `stale-tcrr-drop` 并继续；对 `error` 调 `handleRetryOrFail()`；对成功响应累计 usage、写 `response` trace，按 `finish_reason` 分支。 | `tool_calls` → `CALL`（先校验参数为合法 JSON 对象，否则按 `length` 错误重试；然后 `commitAssistant` 并保存 `activeToolCalls`）；`length` → `PROCESS`；其他（`stop`）→ `PROCESS`；传输错误 → `REQUEST` 重试或 `PROCESS` 错误；`probe fresh` → `REQUEST`（`probe:late-tcrr`）。 |
| `CALL` | 调用 `executeToolTurn()`：拆 `set_watcher`、把 `deliveryOf(name)==='ignore'` 放 `detached`、其余放 `watched`；detached 立即回 `{"status":"accepted"}` 并异步执行，仅写 trace；无 watched 直接返回；有 watched 则 `runToolsWithWatcher()` 让整批 `Promise.all` 与 `sleep(watcherMs)` 竞速。 | 完成：`commitTool` + `pushTcrr` + trace → `REQUEST`（`tools-done`）；超时 bark：为每个 watched 调用写 timeout 占位工具消息、写 `bark` trace、返回 watched 的 id 与投递策略 → `REQUEST`（`watcher-bark`）；内核把超时 id 存入 `pendingLate`。 |
| `PROCESS` | 若有 `errPayload`，只写 `process-error` trace，不写 assistant、不推前端；否则 `commitAssistant(finalContent)`、`frontend.push(...)`、写 `process` trace。 | 总是 `PENDING`（`processed`）。 |

几个值得注意的语义细节（均为【已确认·代码】）：

- **REQUEST 是「发送 + 等待」的展开**：`REQUEST` 内发起 `chat()` 后立即 `move('WAIT')`；模型请求的实际等待在 `WAIT`。
- **正常工具路径的 TCRR 不会打断 WAIT**：`CALL` 完成后 `pushTcrr` 入高优队列，随后 `CALL→REQUEST`；`REQUEST` 入口 `drainHigh()` 清空这些本来为本次触发的事件，避免它们误打断下一次 `WAIT`。这也是 trace 中 `request-trigger` 出现的原因。
- **bark 不产 TCRR、但仍写 timeout 占位**：`report.md` 已说明这是规格「bark 不产 TCRR」与严格 provider「`assistant(tool_calls)` 后每个 `tool_call_id` 必须有 `role=tool` 回复」的冲突取舍；实现为写 timeout 占位，迟到的真实结果才经 `scheduler.pushTcrr()` 回流并在 `WAIT` 的探针里按 `tool_call_id` 匹配。
- **投递三态在 `tools.ts` 的 `DELIVERY` 表里硬编码**：默认 `fresh`；`set_watcher`、`notify` 为 `ignore`；`prefetch` 为 `refresh`。`ignore` 工具在 `CALL` 不参与 watcher 竞速，只回 `accepted`；迟到/失败只写 trace，不写上下文、不打断。`set_watcher` 是模型可见的元工具 schema，但 `CALL` 阶段会特殊处理，按 `ms` 覆盖本轮 watcher 超时并回一条 tool 消息。
- **`finish` 的口径**：`KernelResult.finish` 按 `errPayload ? err:<reason> : truncated ? 'length' : 'stop'` 生成；`round-guard` 达到最大轮数也会把 `truncated` 置 true，因此报告里会显示 `length`（【已确认·代码】，会与 provider 的 `finish_reason=length` 混用同一标签）。
- **`round` 与 turn 不是同一概念**：`round` 每次进入 `REQUEST` 自增，即模型请求次数；工具调用、bark、迟到打断重发、重试都会消耗 `round`。`Kernel.run()` 会一直消费到队列空才结束，期间可以处理多条 CI。

### 1.3 状态与持久化

【已确认·代码】

**在内存中（进程结束即丢）**：

- `Kernel`：`state`、`finished`、`inflight`、`timer`、`resendFromInterrupt`、`activeToolCalls`、`pendingLate`（`Map<tool_call_id, ResultDelivery>`）、`pendingNotices`、`barkAttempts`、`finalContent`、`lastReasoning`、`errPayload`、`truncated`、`retries`、`round`、`transitions`、`totals`。
- `Scheduler`：`high`、`ci`、`highWaiters`。
- `ContextManager`：`messages`、`requestStart`。
- `ToolsRouter`：`cache`、`results`。
- `ModelClient`：`RealModelClient.counter` / `ScriptedModelClient.steps` 等。

**落盘产物**：

| 产物 | 写入方式 | 内容/限制 |
|---|---|---|
| `Experiments/exp2/.raw/NN-request.json` / `NN-response.json` | 每个场景开头 `clearRaw()` 递归删除目录，再由 `RealModelClient` / `ScriptedModelClient` 写入 | 只保留本次场景的报文；跑全部 6 个场景时，最终只留下最后一个场景的 `.raw/`。 |
| `Experiments/exp2/traces/<scenario>.jsonl` | `Trace` 构造时只建目录、不截断；每次 `write()` 追加 | 记录 transition、request、response、tool-result、bark、late-tcrr、end 等。`seq` 在每个 `Trace` 实例中从 0 开始，因此重复跑同一场景会在同一文件里出现多个从 `seq:1` 开始的段（`bark.jsonl` 可见多个 `seq:1`）。 |
| `Experiments/exp2/runs.jsonl` | `main.ts` 的 `recordRun()` 每跑完一个场景追加一行 | 摘要字段：`ts/scenario/transitions/rounds/totals/finish/finalState`；不记录 PASS/FAIL，也不记录 trace 文件路径。 |

没有持久化：`sessionId`、`messages` 上下文、队列、`pendingLate`、重试计数、状态机当前状态都没有落盘，也没有 resume 逻辑。崩溃/退出后只能从 trace/runs 回放，不能恢复运行态。【已确认·代码】

### 1.4 进程/线程模型与并发

【已确认·代码】

- **单 Node 进程、单线程事件循环**：没有 worker_threads、child_process、daemon 或 IPC；所有组件都是同一进程内对象。
- **异步并发来源**：
  - `WAIT` 的 `Promise.race`：模型请求 promise 与 `scheduler.waitHigh()` promise 竞速；
  - `CALL` 的 `Promise.race`：一批 watched 工具的 `Promise.all` 与 `sleep(watcherMs)` 竞速；
  - `ignore` 工具的 detached `invoke()` 是 fire-and-forget；
  - `RealModelClient` 用 `fetch(..., { signal })` + `AbortController` 支持模型超时；`unstable_op` 用 `sleepUnref()` 让定时器不阻止进程退出，其他 `sleep`/`prefetch` 使用普通 `setTimeout`。
- **没有隔离**：模型、工具、上下文、trace 与内核同进程、同权限；工具是本地函数，没有沙箱、子进程、权限校验或审批门。

### 1.5 对外接口与依赖

【已确认·代码】

- **入口接口**：`main.ts` 的命令行参数（场景编号/名称）与进程退出码（异常时 `process.exitCode = 1`）；场景函数返回 `KernelResult`。
- **内核依赖接口**（`KernelDeps`）：`model: ModelClient`、`tools: ToolsRouter`、`context: ContextManager`、`trace: Trace`、`scheduler: Scheduler`、`frontend: FrontendSink`、`toolSchemas: ToolSchema[]`，以及可选 `defaultWatcherMs/maxRetry/modelTimeoutMs/maxRounds`。默认值：`DEFAULT_WATCHER_MS=5000`、`MAX_RETRY=2`、`MODEL_TIMEOUT_MS=20000`、`MAX_ROUNDS=8`。
- **事件契约**（`types.ts`）：
  - `CI`：`{kind,id,ts,text,source}`；来源不限用户，`Scheduler.pushCI(text, source)` 默认 `source='user'`。
  - `TCRR`：`{kind,id,ts,tool_call_id,ok,content,turn_id?}`；`turn_id` 可选，`call.ts` 传入 `turnId: String(this.round)`。
  - `ERR`：`{kind,id,ts,reason:'http'|'timeout'|'network'|'length',detail}`。
- **模型接口**：`ModelClient.chat(req, signal?) -> Promise<ModelResult>`；`ModelRequest={messages, tools}`。`RealModelClient` 以 POST 访问 `OPENAI_BASE_URL`（默认 `https://tokenhub.tencentmaas.com/v1/chat/completions`），模型默认 `hy4-flash`，请求体含 `model/messages/tools/tool_choice:'auto'/stream:false`，认证头 `Bearer <key>`；`ScriptedModelClient` 按 `steps` 顺序 `shift()` 返回预置 reply 或抛出带 `reason` 的错误，可选 `delayMs`。
- **工具接口**：`ToolsRouter.invoke(call)` 解析 arguments JSON（失败返回 `ok:false` error 内容并缓存），按工具名执行 `add`/`multiply`/`sleep`/`unstable_op`/`notify`/`prefetch`，未知工具返回 `ok:false`；`cache` 以 `call.id` 幂等；`results` 支持操作数用 `tool_call_id` 字符串引用前序结果。`SCHEMAS` 定义模型可见 schema；`schemasFor(names)` 在场景侧挑子集。
- **外部依赖**：仅 Node 内置模块（`node:fs`、`node:path`、`fetch`、`AbortController`、定时器）；无 npm 依赖、无构建步骤，依赖 Node 直接执行 `.ts`（README 写 Node ≥24，当前工作区 `node --version` 为 v22.23.4；本轮未复跑）。
- **环境变量**：`OPENAI_BASE_URL`、`OPENAI_MODEL`、`EXP2_MAX_ROUNDS`（默认 10，传给 `unstable` 场景的 `maxRounds`）、`EXP2_BLIND_TIMEOUT`（=1 时 timeout 占位只留 `{status:'timeout'}`）。
- **密钥**：`main.ts` 的 `readKey()` 读 `Experiments/hy4flash.txt`；该文件不在当前工作区可见文件/跟踪文件中（且按边界不读取、不打印）。缺少该文件时真实 API 场景（happy、unstable）无法运行；脚本化场景（bark/retry/interleave/delivery）不需要网络或密钥。

### 1.6 现在能跑到什么程度

【已确认·代码 + 已确认·数据】

- 代码层面，6 个场景覆盖的路径已经实现：真实 API 两轮工具调用（happy）、watcher bark + 迟到 fresh 回填（bark）、重试超阈值切 ERR（retry）、交错/ghost TCRR/超时后返回（interleave）、结果不可知工具反复超时（unstable）、投递三态 `ignore/refresh`（delivery）。
- 仓库产物显示此前已运行过：`runs.jsonl` 有 37 行台账，覆盖 bark/retry/happy/interleave/unstable/delivery；`traces/` 有 6 个场景的轨迹；最近一条 happy 记录为 7 次转移、2 轮、`total=1300`、`finish=stop`、`finalState=PENDING`；最近一条 unstable 为 6 轮、`total=1839`、`finish=stop`。`report.md` 声称「六个场景全部通过」、主流程稳定 2 轮、答案 168。
- **但本轮没有复跑**：`Experiments/hy4flash.txt` 不在当前工作区；且运行场景会清空 `.raw/` 并追加 `runs.jsonl` / `traces/`，属于对现有实验数据的写入，本分析轮次按只分析边界不执行。因此「六个场景全部通过」只能记为报告声明，不能记为本轮独立验证结果（【推测】当前环境是否可直接复现取决于 Node 版本与外部密钥/网络）。
- 额外说明：`runs.jsonl` 只存摘要、不含 PASS/FAIL 和断言结果；`interleave` 与 `delivery` 的断言文本只打印在控制台，不写入 trace/runs，所以数据文件本身不能证明这些断言曾通过。【已确认·代码/数据】

### 1.7 缺口与风险清单

#### A. 已确认·代码（可直接从源码核对）

| # | 缺口/风险 | 依据（文件与符号） | 影响 |
|---|---|---|---|
| 1 | **CI 载荷没有进入上下文** | `fsm.ts` 的 `onPending()` 只根据事件类型转到 `REQUEST`，没有保存 `ev.text`；`main.ts` 各场景事先 `context.seed(system, user)` 把同一段文本写进消息，`pushCI(text)` 的 `text` 实际只是触发信号。 | 若通过 `scheduler.pushCI(newText)` 注入一条新用户输入，当前内核不会把它作为 `user` 消息送给模型；`CIEvent.text/source` 语义没有真正落地。 |
| 2 | **正常工具路径 TCRR 重复入队** | `call.ts` 的 `runToolsWithWatcher()` 在 `batch.then(outs => outs.forEach(onLate))` 中无条件回调 `onLate`（即 `scheduler.pushTcrr`）；`executeToolTurn()` 的 `done` 分支又对每个 `out` 再次 `commitTool` + `scheduler.pushTcrr`。`traces/happy.jsonl` 的 `request-trigger` 记录到 4 个 TCRR（实际 2 个工具）可佐证。 | 高优队列出现重复事件；目前靠 `REQUEST` 入口 `drainHigh()` 清掉而未影响上下文，但队列语义、trace 审计和未来若用队列做事件源时会产生重复消费。 |
| 3 | **WAIT 内高优 ERR 被当作 stale 丢弃** | `WAIT` 的 probe 分支只处理 `ev.kind === 'TCRR' && pendingLate.has(...)` 的 fresh/refresh，其他一律 `stale-tcrr-drop` 后 `continue`；`ERR` 只在 `PENDING` 的 `onPending()` 里处理。 | 若在 `WAIT` 期间向队列放入 `ERR` 事件（当前代码没有生产路径，但接口允许），它不会触发重试/失败，而是被静默丢弃。 |
| 4 | **打断/重试后旧模型请求未 abort** | `onRequest()` 创建 `AbortController` 并把 `setTimeout(abort)` 存到 `this.timer`；`move()` 在离开 `WAIT` 时只 `clearTimeout`，不调用 `controller.abort()`；`inflight` 也没有被取消/清空，下一次 `REQUEST` 直接覆盖 `inflight`。 | probe（迟到 TCRR fresh）或重试打断后，旧 HTTP/脚本请求仍在运行，可能产生无主响应与额外 token；`ScriptedModelClient` 的 `delayMs` 也会继续等完。 |
| 5 | **`waitHigh()` 监听器累积** | 每次 `onWait()` 的 `race()` 都新建 `scheduler.waitHigh()`；若模型响应先返回，这个 promise 不会被取消，`highWaiters` 里留下回调，之后有高优事件时会解析旧 waiter。 | 多次响应/探针循环后 `highWaiters` 可能积累、带来无用的 promise 解析；当前单场景影响小，但长会话会泄漏。 |
| 6 | **工具异常会击穿 `Kernel.run()`** | `executeToolTurn()` 的 `watched` 路径 `await runToolsWithWatcher()`；`runToolsWithWatcher()` 返回的 `finished` promise 若 reject（例如 `resolveOperand()` 在引用缺失时抛错），`onCall()` / `run()` 没有 try/catch；`run()` 只有 `main().catch` 兜底。 | 工具运行异常不会被规整为 `ERR`/工具结果，而是整个场景运行失败；`ignore/detached` 路径有 catch，watched 没有。 |
| 7 | **toolSchemas 不是权限边界** | `Kernel` 把 `toolSchemas` 只作为模型请求的 `tools` 字段；`ToolsRouter.invoke()` / `run()` 不检查被调用的工具是否在本次 `schemasFor([...])` 子集里，只按全局 `SCHEMAS` 名字执行。 | 模型若输出未下发的工具名，仍能执行已知本地工具；当前只是演示工具，但说明「挂载工具」没有权限/白名单语义。 |
| 8 | **trace 追加重跑序号重置** | `Trace` 构造不截断旧文件，`seq` 实例内从 0 开始；`traces/bark.jsonl` 可见多处 `seq:1`。 | 回放需要按时间/段切分；同一文件里存在多个独立运行段。 |
| 9 | **`.raw` 每个场景都清空** | `main.ts` 每个 `scenario*` 开头都调用 `clearRaw()`；一次跑全部场景只保留最后场景的请求/响应。 | 不能在一次「全部运行」后查看前面场景的原始报文；`README.md` 说「每次运行先清空 `.raw/`」与实际行为一致，但容易误以为每场景保留。 |
| 10 | **`finish` 混淆 `length` 与轮数上限** | `KernelResult.finish` 在 `truncated` 时统一返回 `length`；`round-guard` 也把 `truncated` 置 true。 | 调用方无法区分 provider 输出被截断与本地 `maxRounds` 强制收口。 |
| 11 | **`turn_id` 未参与匹配** | `TCRREvent` 有可选 `turn_id`，`call.ts` 也传 `turnId: String(this.round)`；但 `fsm.ts` 只用 `pendingLate.has(ev.tool_call_id)` 判断本轮迟到结果，不比较 `turn_id`。 | 跨轮/跨 turn 复用同一 `tool_call_id` 时可能误匹配；`report.md` 也把「未做 `turn_id` 分组」列为局限。 |
| 12 | **无上下文恢复/会话持久化** | `ContextManager` 只在内存；`main.ts` 每场景新建；无 `sessionId`/resume/落盘。 | 进程退出即丢失上下文、队列、待回填的 `pendingLate`；无法做跨命令连续会话。 |
| 13 | **无 token 预算/压缩** | `ContextManager` 只做浅拷贝与增删；`maxRounds` 限制请求次数，不限制上下文长度；`truncated` 只靠 finish_reason/轮数。 | 长对话/长工具结果会持续膨胀，超出模型窗口时没有 compaction/裁剪策略。 |
| 14 | **无真实权限/审批/沙箱** | 工具全为本地函数，`ToolsRouter` 直接调用；无 `allow/deny`、无写域、无审批、无子进程/隔离。`ignore` 工具的「运行安全（计时、取消、资源清理、退出前 drain）」在 `report.md` 明确声明未建模。 | 不能承载有副作用/不可信工具；`detached` 任务可能在进程退出前丢失且无清理。 |
| 15 | **前端只是 console** | `main.ts` 的 `FrontendSink.push()` 打印 `content.slice(0, 160)`；只有 `PROCESS` 调用。 | 无 UI、无流式输出、无队列/状态可视化接口；`frontend` 不参与状态。 |
| 16 | **模型适配简化** | `RealModelClient.normalizeFinish()` 只要有 `tool_calls` 就返回 `tool_calls`（即使 provider 原始 finish_reason 是 `length`）；非 JSON 响应归为 `network`；无流式、无退避重试、`ScriptedModelClient` 只在 `delayMs` 后检查 `signal.aborted`。 | 与真实 provider 的边界情形（length+残缺 tool_calls、SSE、网络抖动）覆盖有限。 |

#### B. 推测（未运行验证，仅供后续验证）

- 【推测】`waitHigh()` 监听器累积在长会话或多轮重试下会造成内存增长与陈旧 waiter 干扰；当前单场景短流程可能观察不到。
- 【推测】probe 打断后旧模型请求继续运行，在真实网络/真实 API 下可能造成额外计费或后到的响应覆盖风险；代码上是覆盖 `this.inflight`，旧 promise 的回调不会再被消费。
- 【推测】工具结果依赖 `resolveOperand()` 的引用在 `Promise.all` 并发下目前能工作，是因为 `add`/`multiply` 的执行体在返回 promise 前已同步完成 `results.set`；若未来工具真正异步（先 await 再写结果），同一条 assistant 消息内的后序引用可能解析失败。
- 【推测】`runs.jsonl` / `traces/` 里显示的「通过」路径是基于脚本化模型的确定性场景；真实 API 的网络竞态、流式/错误响应未覆盖。

---

## 2. 第二步：exp2 的单 agent 框架梳理

先给结论：【已确认·代码】exp2 没有以类/对象/配置形式存在的「单 agent 框架」层。按仓库的说法，生命壳是 L0 Harness Runtime，框架封装是 L1（RoleSpec / PersonalFrameworkDefinition / Agent+Generation / WorkflowDefinition）；exp2 目前只有 L0 生命壳（且是 MVP）和 `main.ts` 里的场景装配代码。场景装配承担了部分「单 agent 装配」职责，但不是可复用框架。

### 2.1 角色/会话如何创建

| 问题 | exp2 现状 | 证据 |
|---|---|---|
| 有没有 Role / 角色模板？ | 没有。系统提示词是 `main.ts` 里的字符串常量（如 `SYSTEM_HAPPY`）或直接传给 `context.seed(system, user)` 的字符串；不同场景的「角色」只体现在提示词文本与工具子集上。 | `main.ts` 各 `scenario*`。 |
| 有没有 Agent 实例 / 身份 / generation？ | 没有 `agentId`、`sessionId`、generation/revision；每次 `scenario*` 构造一个 `Kernel`，运行一次 `kernel.run()`，结束后丢弃。 | `fsm.ts` 的 `Kernel`、`kernel-types.ts` 的 `KernelDeps/KernelResult`。 |
| 会话如何创建？ | 每个场景函数直接 `new Scheduler()`、`new ContextManager()`、`new Trace(...)`、`new ToolsRouter()`、`new RealModelClient/ScriptedModelClient(...)`、`new Kernel({...})`，然后 `context.seed(...)`、`scheduler.pushCI(...)`、`await kernel.run()`。`Trace.scenario` 填场景名（`happy/bark/...`），不是会话 id。 | `main.ts`、`trace.ts`。 |
| 会话持久化/恢复？ | 不持久化上下文；只有 `traces/`、`runs.jsonl`、`.raw/` 观测文件。没有 resume、session 文件、跨运行上下文。 | `context.ts`、`main.ts`。 |
| `ScriptedModelClient` 的 label 是不是角色/会话？ | 不是；它是脚本化模型的标识（写入 `.raw` 的 `model: "scripted:<label>"`），场景函数里传 `'bark'`/`'retry'` 等。 | `model.ts`、`main.ts`。 |

### 2.2 上下文如何组织

【已确认·代码】

- 数据结构：`ContextManager.messages: Message[]`，采用 OpenAI Chat 形态：`system/user`（`content`）、`assistant`（`content` + 可选 `tool_calls`）、`tool`（`tool_call_id` + `content`）。
- 初次装配：`seed(system, user)` 直接写两条消息，并把 `requestStart` 设为 `messages.length`。各场景的 system 提示词与 user 任务都是硬编码字符串。
- 请求时：`REQUEST` 调 `context.inject()`，保存 `requestStart = messages.length` 并返回 `messages.map(m => ({...m}))` 浅拷贝。发给模型的是全量历史。
- 写回方式：
  - 模型返回 `tool_calls`：`commitAssistant(content ?? null, tool_calls)` 写入带工具调用的 assistant 消息；
  - 工具执行：`commitTool(tool_call_id, content)` 追加 `role=tool` 消息（每个 `tool_call_id` 一个槽）；
  - 普通回答：`PROCESS` 调 `commitAssistant(finalContent)`；
  - 迟到 `fresh` 通告：`pendingNotices` 在下一个 `REQUEST` 入口经 `commitUser()` 追加为 `role=user` 的 `[harness] 工具调用 ... 超时后返回了真实结果...` 文本；
  - 迟到 `refresh`：`replaceToolResult(tool_call_id, content)` 从后向前找到该 `tool_call_id` 的 `tool` 消息并原地改 `content`；
  - 打断/重试幂等：`resendFromInterrupt=true` 时在下一次 `REQUEST` 入口 `rollback()`，把 `messages.length` 截回 `requestStart`，丢弃旧记录，避免出现双份 assistant。
- 缺少的能力：
  - 无 `requiredReads` / 共同必读 / AGENTS.md 注入 / 文件读取 / 记忆卡注入；
  - 无 token 计数/预算/裁剪/compaction/摘要；
  - 无多 session / 历史持久化 / 恢复；
  - 无结构化上下文来源或引用记录（除 trace 的 `messageCount`）。
- 注意：`REQUEST` 入口 `drainHigh()` 只写 `request-trigger` trace；正常工具结果已经由 `call.ts` 写进 `ContextManager`，所以这里不是上下文缺失，而是队列事件被清空。真正未写入上下文的是 `CIEvent.text`（见 §1.7 #1）。

### 2.3 工具与权限如何挂载

【已确认·代码】

- **声明**：`tools.ts` 的 `SCHEMAS` 是全局工具定义表（`add`、`multiply`、`sleep`、`set_watcher`、`unstable_op`、`notify`、`prefetch`），每个是 OpenAI function schema；`binarySchema()` 为 `add/multiply` 提供 `a/b/tool_call_id` 参数约定。
- **选择**：每个场景在构造 `Kernel` 时传 `toolSchemas: schemasFor([...])` 挑选下发给模型的子集；不同场景子集不同（happy：add/multiply/set_watcher；bark：sleep/set_watcher；delivery：notify/prefetch/set_watcher；unstable：unstable_op）。
- **执行**：`ToolsRouter.invoke(call)`：
  - 以 `call.id` 查 `cache`，命中直接回放；
  - JSON 解析 `call.function.arguments`，失败返回 `ok:false` 错误内容并缓存；
  - `run()` 按名字执行本地逻辑：`add/multiply` 解析数字或引用 `tool_call_id` 并写 `results`；`sleep`/`prefetch` 等待；`unstable_op` 用 `sleepUnref(60_000)` 模拟不返回；`notify` 直接返回 `notified:true`；未知工具返回错误。
- **挂载语义**：
  - `DELIVERY` 表把工具分为 `fresh/refresh/ignore`，这是 harness 侧策略，不进入模型可见 schema；
  - `set_watcher` 虽在 `SCHEMAS` 中可见，但在 `executeToolTurn()` 中被特殊拦截，不作为普通 watched 工具跑；
  - `ignore` 工具（`set_watcher`/`notify`）在 `CALL` 中立即回 `{"status":"accepted"}` 并在后台 detach 执行，不阻塞、不竞速、不出 bark。
- **权限缺口**：没有权限模型、工具白名单执行校验、写域、审批、沙箱、并发上限、速率限制、取消/清理、结果大小限制。`schemasFor()` 只影响模型看到的 schema，不影响 `ToolsRouter` 能执行什么（见 §1.7 #7）。`unstable_op` 的 `unref` 只是避免阻止进程退出，不是安全隔离。

### 2.4 一轮对话的完整生命周期

下面按「一次 CI 触发 → 模型回复 → 工具 → 再请求 → 收口」描述；实际同一 `Kernel.run()` 可连续处理队列中多条事件。

```text
场景装配（main.ts）
  new Scheduler / ContextManager / ToolsRouter / ModelClient / Trace / Kernel
  context.seed(system, user)
  scheduler.pushCI(text, source)
  kernel.run()

[PENDING]
  nextEvent()：先高优（TCRR/ERR），再 CI FIFO。
  无事件 -> finished=true，写 end trace，返回 KernelResult。
  有 ERR -> errPayload，PROCESS(error) -> PENDING。
  有 CI/TCRR -> REQUEST（事件文本本身不再注入）。

[REQUEST]
  若 resendFromInterrupt -> context.rollback()（丢弃旧请求记录）。
  把 pendingNotices 逐条 commitUser 后清空。
  scheduler.drainHigh()（消费本次正常工具产生的 TCRR，避免误打断下一次 WAIT）。
  round++；若 round > maxRounds -> truncated，PROCESS(round-guard)。
  context.inject() 生成 messages；创建 AbortController + 模型超时 timer；
  model.chat({messages, tools: toolSchemas}, signal) -> inflight。
  -> WAIT(sent)

[WAIT]
  Promise.race([inflight -> response/error, scheduler.waitHigh() -> probe])。
  - probe + 匹配 pendingLate 的 TCRR：
      fresh -> pendingNotices.push(通告)，resendFromInterrupt=true -> REQUEST(probe:late-tcrr)
      refresh -> context.replaceToolResult(id, content)，继续循环等待（不打断）
  - probe + 其他（ghost / 已结算 / 非 TCRR）-> 写 stale-tcrr-drop，继续等待
  - error -> handleRetryOrFail：
      retries <= maxRetry -> resendFromInterrupt=true -> REQUEST(retry-<reason>)
      否则 errPayload -> PROCESS(error-<reason>)
  - response：
      累计 usage；retries=0；lastReasoning；写 response trace
      finish_reason=tool_calls 且有 tool_calls：
        参数 JSON 不合法 -> 按 length 错误走 handleRetryOrFail
        合法 -> context.commitAssistant(content, tool_calls) -> CALL(tool_calls)
      finish_reason=length -> truncated，finalContent -> PROCESS(length)
      其他（stop）-> finalContent -> PROCESS(content)

[CALL]
  executeToolTurn(calls=activeToolCalls, watcherMs=defaultWatcherMs 或 set_watcher 覆盖, attempt=barkAttempts, turnId=String(round))：
    - set_watcher：解析 ms，更新本轮 watcherMs，commitTool(watcher_ms)，trace set-watcher
    - ignore 工具：detached，异步 invoke（只写 trace），commitTool({"status":"accepted"})
    - 其他：watched
    - 无 watched -> 返回 barked=false -> REQUEST(tools-done)
    - 有 watched -> runToolsWithWatcher(Promise.all(tools.invoke) vs sleep(watcherMs))：
        done：逐个 commitTool + pushTcrr + trace tool-result -> REQUEST(tools-done)
        bark：attempt+1；每个 watched 写 timeout 占位 tool 消息（或 blind 最小占位）；
              trace.bark；内核把 watched 的 id -> delivery 放入 pendingLate
              -> REQUEST(watcher-bark)
              后台 Promise.all 完成时通过 onLate -> scheduler.pushTcrr 回流（迟到 TCRR）

[PROCESS]
  有 errPayload：只写 process-error trace（不写 assistant，不推前端）
  否则：context.commitAssistant(finalContent)
        frontend.push({role:'assistant', content, reasoning})
        trace process（content 截断 240 字符）
  -> PENDING(processed)

回到 PENDING：
  队列还有事件（例如后续 CI、或 probe 未消费的高优事件）则继续；否则结束。
```

【已确认·代码】关键时序点：

- `PROCESS` 只负责写回 assistant / 推前端，**不判断业务验收**；也没有证据产出、任务状态、review 等 L1 上游概念。
- `bark` 的 `timeout 占位` 是为了满足 provider 工具槽必填；迟到真实结果走 `pendingLate` + 探针，不改写超时占位（`fresh` 追加 `user` 通告，`refresh` 原地替换占位）。
- `ignore` 的迟到/失败只写 trace（`detached-done-ignored` / `detached-error-ignored`），不进对话。
- 一次 `scenario` 运行可能经历多轮 `REQUEST/WAIT/CALL`；`round` 统计请求次数，`transitions` 统计状态转移次数；没有独立 `turn` 对象/`turn_id` 分组。

### 2.5 与仓库术语对齐

| 仓库说法（`docs/research/agent-framework/`） | exp2 对应 | 判断 |
|---|---|---|
| 生命躯壳 / Harness Runtime（L0） | `Kernel` + `Scheduler` + `ContextManager` + `ToolsRouter` + `ModelClient` + `Trace` + `FrontendSink` | 已有 MVP 实现（【已确认·代码】）；但仅有单进程/内存态，且含 §1.7 所列缺口。 |
| 框架封装 / PersonalFrameworkDefinition（L1） | `main.ts` 的场景函数：seed 提示词、选 toolSchemas、设置参数 | 不是框架对象，只是每个场景的手工装配（【已确认·代码】）；没有 RoleSpec/Agent+Generation/WorkflowDefinition/记忆卡/必读。 |
| 智能表现 | 模型在给定 system/user/tools 下产生的回复与工具选择 | 不是存储对象；exp2 用 trace/runs 观测。 |
| WorkflowDefinition / WorkflowRun（慢时钟） | 无 | 完全缺失；exp2 只有 turn-level 状态机；`PROCESS` 不做验收。 |
| Protocol / Channel（通信） | 只有 `Scheduler` 内部 CI/TCRR/ERR 队列；`CIEvent.source` 字段 | 无 agent 间通信、无 Channel、无 control；`source` 只是字符串标记。 |

---

## 3. DSH 单 agent 框架梳理

### 3.1 证据边界

【文档证据·DSH】本节 DSH 本体概念来自：

- `docs/research/agent-framework/dsh-harness-concepts.md`（整理自本地只读 DSH checkout `D:\deepseek-harness`，commit `9fb030ad35`，2026-11-02）；
- `docs/refs/dsh-capability-notes.md`（整理自 `.refs/dsh` @ `39163dd`，2026-11-13）；
- `docs/research/agent-framework/chorus-framework-gap.md`、`agent-framework-mvp-design.md`、`harness-state-machine-mapping.md`、`living-shell-layer-model.md`、`professional-terminology.md` 等仓库内分析文档。

这些 DSH checkout **不在当前工作区**（`.refs` 不存在），因此本节是「仓库文档对 DSH 的转述」，不是本轮对 DSH 源码或运行行为的复核。Chorus 自己的 DSH 接入代码事实另标【已确认·代码】。

### 3.2 DSH 单 agent 的对象与分层

【文档证据·DSH】

```text
平台/装载：
  Cordis plugin（service + 类型化事件 + 可逆副作用）
  profile（有序 bundle + patch）/ bundle / patch / config row
  capability seam（Service Definition + Provider + Consumer）

个人框架 definition（declare）：
  agent preset（Cordis YAML 子插件：tools/prompt section/skill 等）
  persona（可组合人格/角色提示，按 agent scope shadowing）
  model route（provider/model/reasoningEffort；在 Session 创建时固定）
  spawn mode（mechanical / standard / deep / creator）
  tool filter / restriction（按 scope allow/deny）
  context 注入插件（AGENTS.md/CLAUDE.md、@file、其他 session 快照、时间、tmux）
  goal、plan mode、skill catalog

运行态（runtime）：
  Agent（活实例；AgentLoop 创建；running/inactive）
  Session（持久化可恢复对话上下文；append-only SessionEvent 日志是模型上下文唯一来源）
  scope（全局或按 agent scope 注册；lineage 只是数据，不影响可见性）
  turn → 0..n step；step = 一次模型请求 + 其引发的工具执行
  event 三分：session event（durable）/ agent event（live）/ capability event（策略/适配器）

历史（history）：
  SessionEvent log（可 replay / projection）
  团队插件侧另有 memory card / trajectory / dispatch audit（属 team framework，不是单 agent 核心）
```

来源：`docs/research/agent-framework/dsh-harness-concepts.md` 的 §1–§4；`docs/refs/dsh-capability-notes.md` 的 C2/C3/C8。

### 3.3 一轮生命周期（turn / step / round）

【文档证据·DSH】按 `dsh-harness-concepts.md` 与 `docs/refs/dsh-capability-notes.md`：

- **turn**：一个 session 里一次「排空已接纳输入」的过程；开 turn → 认领输入 → 组装 prompt → 0..n step → `agent/turn-stopping` → 关 turn；durable `turn/start` / `turn/end`。
- **step**：一次模型请求 + 它引发的工具执行；`step/start` → `agent/request` → `llm/stream` → `assistant/message` → `tool/call*` → `tool/result*` → `step/end`。
- **round**：更外层策略迭代（如 goal round、Ralph round），包含一个 turn；不属于 session 内每个 turn 的计数。
- **事件三类**：session event 进 append-only 日志可 replay；agent event 是 live 协调扩展点不落日志；capability event 给 seam 挂策略/适配器。
- **工具调用管线**：`tools/pre-execute` → `execute` → `tools/post-execute` → `tool/result`；分类执行模式、barrier / 有界滚动并发池、按模型顺序回填结果；失败也要记录 missing tool result；只有显式 `isConcurrencySafe=true` 才并行。
- **持久化**：JSONL session 存储、格式版本与迁移链、checkpoint；写打开先编码、校验、独占发布新代；已发布代路径不重命名/替换/删除。

### 3.4 上下文、工具、记忆、通信边界

【文档证据·DSH】

| 维度 | DSH 单 agent 框架的做法 | 证据 |
|---|---|---|
| 上下文 | 每步请求前由 `ctx.systemPrompt` 组装 prompt section 与工具 schema（瀑布式 `system-prompt/assemble`）；prompt 只以 `system/message` 历史进入模型；context 注入插件把 AGENTS.md/CLAUDE.md、`@file`、其他 session 快照、时间、tmux 等作为 durable user 消息注入；有自动/手动 compaction、工具输出裁剪、图片 offload、token 计量；goal 是持久目标状态机，plan mode 是每 agent 记录型协作状态（软引导，不是沙箱）。 | `dsh-harness-concepts.md` §2.4；`dsh-capability-notes.md` C3 |
| 工具 | scoped `ToolRegistry` 中的 `ToolDefinition`：模型可见 schema（name/description/parameters）+ canonical output + `execute` + 宿主调度元数据 + 可选 presenter；`schemas()` 只把 name/description/parameters 发给模型；工具过滤器 allow/deny 后，被过滤工具既不在 prompt 里也拒绝执行；Skill 是程序性知识包（`SKILL.md`），模型用 `skill` 工具按需加载，本身不是可执行代码/session event；Guard 提供重复工具调用提醒与超时策略。 | `dsh-harness-concepts.md` §2.3、§2.5；`dsh-capability-notes.md` C4 |
| 记忆 | 单 agent 的持久记忆底座是 Session 的 append-only `SessionEvent` 日志 + compaction + 注入的上下文文档；团队插件侧另有有界记忆卡（lead/human/self 权威）、结构化 trajectory、dispatch audit。`dsh-harness-concepts.md` 明确把 memory card 放在 team framework 下，不是单 agent 必然自带的字段。 | `dsh-harness-concepts.md` §2.1、§3.2 |
| 通信边界 | 单 agent 内部通过 inbox / agent events 接收输入与打断；跨 agent 委托走 subagent seam（child 可以是进程内 fresh/历史 seed、进程外 ACP/Codex/Claude Code/DSH SDK，one-shot 或 continuable）；团队消息走 Team 插件的 `send_message` 压入目标 inbox（接受 ≠ 模型已处理，运行中目标在最近 step 边界收到）；没有跨 Session 全局 run 注册表；DSH 单 agent 框架没有正式可编辑 FSM，只有 turn/step/round + goal/plan/workflow 策略。 | `dsh-harness-concepts.md` §3.1、§3.2、§6；`dsh-capability-notes.md` C6 |

### 3.5 可编辑性边界

【文档证据·DSH】`dsh-harness-concepts.md` 与 `chorus-framework-gap.md` 指出：

- agent preset 定义会立即装载，但**编辑只影响之后创建的 Agent**，活着的 Agent 组合保持不变；session log 记 preset id，恢复时用该 id 的**当前**定义，缺失定义会被拒。
- model 在 Session 创建时固定；改 model 只对下一次新 child Session 生效。
- 工具集/scope 在 Session 创建时固定；同一 session 内换工具集没有标准接口。
- DSH 没有内置 preset 写回 API/GUI 编辑器；新增/改 preset 走 bundle patch + plugin manager（Creator mode 可在对话里写 bundle）。
- DSH 没有「agent 个人工作流的正式 FSM」、没有统一的 team definition 权威对象；TeamSpec 只是导入/导出视图。

### 3.6 Chorus 的 DSH 接入实际做了什么（与 DSH 本体的边界）

【已确认·代码】下面这些是仓库内 `src/runtime/` 与 `src/daemon/commands/` 的实际行为：

1. **启动与权限**
   - `DshRuntime.ensureHarness()` 动态 `import('@deepseek-ai/dsh-sdk-client')` 的 `DeepSeekHarness`；默认 `profile: 'sdk'`、`provider: 'deepseek-official'`、`model: 'deepseek-v4-flash'`、`maxTokens: 4096`、`dshHome: .chorus/runtime/dsh-home`。
   - 启动前从进程环境或仓库根 `.env` 解析 `DEEPSEEK_API_KEY`（不打印、不落日志；错误信息经 `redactSecrets` 脱敏），并只把 key 放进子进程 env。
   - `sanitizeLeadRuntimeEnv()` 强制子进程 `DSH_PERMISSION_MODE=read-only`，覆盖宿主继承的 `danger-full-access`/`workspace-write`；Electron 宿主额外注入 `ELECTRON_RUN_AS_NODE=1`（因为 SDK 用 `process.execPath` spawn dsh runtime）。
   - `getInfo()` 返回 `dshHome/sessionFile/profile/provider/model/maxTokens/closed/startedAt/permissionMode/hostPermissionMode/permissionOverridden/electronHost/electronRunAsNode`；`permissionMode` 恒为 `read-only`。
2. **单轮执行与恢复**
   - `LeadRuntime` 接口：`runLeadTurn(prompt, options?)` + `close()`。
   - `DshRuntime.runLeadTurn()`：校验非空 prompt 与未关闭 → `ensureHarness()` → 读 `sessionFile` 中 `chorus/lead-session/v1` 的 `sessionId` → `runLeadTurnOnHarness()`：
     - 有 saved session 且 harness 支持 `resumeSession`：先 `harness.resumeSession(savedId)` 再 `session.run(prompt)`，成功则 `resumed=true, resumeReason=null`；
     - resume 失败：fallback `harness.run(prompt)`，`resumed=false`，`resumeReason` 记录脱敏原因；
     - 无 saved session / 不支持 resume：直接 `harness.run(prompt)`，reason 如实标注；
     - 每步有超时；超时/内部 `DshRuntimeError` 不 fallback，避免重复执行。
   - 成功拿到 `sessionId` 后原子写 `.chorus/runtime/<session>.json`（tmp + rename）；写失败不伪造成功。
   - 返回 `{finalResponse, finishReason, sessionId, durationMs, events(个数), notifications(个数), resumed, resumeReason}`。
   - 超时或 `timeout` 类错误会 `close()`；`close()` 幂等，带超时兜底。
3. **上下文注入方式**
   - `buildRoleContextPacket()`：读 `AGENTS.md` 摘要、`team/roles/manifest.json`、角色记忆卡（≤30k 字符）、`todo/plan.md` 末尾 2000 字、`todo/decisions.md` 末尾 2000 字，拼成文本并返回 `sha256`。
   - `buildTeamContextPacket()`：读全队记忆卡原文（VERBATIM / EXACT-EXCERPT:tail）与当前角色 session 文件（≤12k），拼成文本。
   - `src/runtime/slice/runtime-slice.ts` 与 `src/daemon/commands/task-orchestrator.ts` 把上下文包作为 **prompt 前缀** 拼进传给 `runLeadTurn(prompt)` 的字符串；不是结构化 system/user 消息，也没有使用 DSH 的 context 插件或 `agent.inject()` 接口。
4. **角色与会话**
   - `RolePool` / `createRoleSession()`：从冻结的 `docs/migration/dsh-transition-2026-11-18/roster.json` 读取 6 个角色（含 id/name/role/domain/writeScopes/memoryCardPath），每个角色一个独立 `DshRuntime`/`OpenAiCompatRuntime` 与 `.chorus/runtime/<role>-session.json`；`RolePool.create()` 复用、`close()` 关闭全部；README 声明 pool 底座不接 UI / 命令派发 / 不自动启动 harness。
   - `runSlice()`：快 leader（已有 Lead session）→ 可选慢 leader（独立 session）→ 单 worker（独立 `worker-session.json`，maxTokens 8192）；每次 `runSlice` 各自 close；事件写 `.chorus/runtime/slice-events.jsonl`；失败/空结果不伪造完成。
   - 另有 `OpenAiCompatRuntime`（provider `tencent-tokenhub`/`openai-compatible`）：纯 OpenAI-compatible Chat Completions，保存 `chorus/openai-session/v1` 的消息列表，截取最后 24 条，无 tools；与 DSH SDK 路径不同。
5. **没有接入的 DSH 能力**
   - 没有在 Chorus adapter 中注册/调用 DSH 工具、没有消费 DSH 的 `SessionEvent` 事件流（只记录 SDK 返回的 `events.length`/`notifications.length`）、没有用 DSH 的 context 注入/compaction/goal/plan/skill/team 能力；
   - 没有直接注入记忆卡到 DSH session（记忆卡是拼进 prompt 文本的）；
   - 没有审批 answerer；只读模式下工具被拦截时模型回复文本可能仍让命令状态为 `completed`，调用方需按文本判断（README 已注明）；
   - 没有多 worker 编排 / 工具审批流；`RolePool` 底座与实际调度/UI 的接线程度以 `src/runtime/README.md` 与 `src/daemon/commands/` 为准。

---

## 4. 对比分析（exp2 vs DSH 单 agent 框架）

完整逐项表见 [`comparison-table.md`](comparison-table.md)。这里给出关键差异与判断：

### 4.1 定位差异：实验用 turn-level 生命壳 vs 宿主级个人运行时

- exp2 的目标是验证「最小 Harness MVP v2」的 5 状态、事件队列、watcher/bark、迟到结果投递三态；它的中心对象是 `Kernel`，**一个进程里跑一次场景**。它没有把「一个 agent 是谁、有什么角色、跨轮记忆、如何验收」建模为对象。生命壳是显式的、可读的、源码可审计的；代价是很多宿主能力需要自建。
- DSH 单 agent 框架的中心对象是 **Agent 活实例 + Session 持久日志**；turn/step/round 只是循环层次，定义层（preset/persona/model/tool filter）在创建时绑定，会话日志是上下文的唯一来源。它的生命壳（agent loop）隐藏在插件化宿主里，通过 Cordis 扩展点/事件暴露；能力强但 Chorus 的 SDK 接入只用了「单 prompt 进、finalResponse 出」这一薄面。

### 4.2 逐维度对照（要点）

| 维度 | exp2 | DSH 单 agent 框架（文档证据） | 判断 |
|---|---|---|---|
| **职责** | 5 状态 turn-level 内核 + 事件队列 + 场景装配；不做角色/验收/团队。 | 宿主个人运行时：Agent 实例 + Session + turn/step + 上下文/工具/记忆/模型路由；另有 Team/Subagent 插件扩展多 agent。 | 层次不同：exp2 是 E0 级可控原型；DSH 是产品级宿主运行时。 |
| **生命周期** | `PENDING→REQUEST→WAIT→CALL/PROCESS→PENDING`；`run()` 消费队列到空；`round` 为请求数；无持久化/恢复；无 turn 对象。 | turn（排空输入，0..n step）→ step（model request + tools）；durable `turn/start`/`turn/end`；session create/run/persist/resume/fork；进程/宿主管理。 | 状态机清晰度 exp2 更显式；持久化、恢复、事件模型 DSH 完整。 |
| **角色/身份** | 无 Role/AgentIdentity/Generation；system prompt 是场景常量；每个场景新建 Kernel。 | Agent 是活实例；preset/persona/model route/tool filter 在 Session 创建时绑定；agent scope 隔离注册；定义变更影响新 Agent。 | exp2 需要补 L1 定义/生成机制才有「agent 身份」。 |
| **会话** | 内存 `ContextManager`；无 sessionId/resume；只有 trace/runs 观测。 | Session + append-only SessionEvent 日志 + 版本/迁移 + resume/fork/checkpoint；Chorus adapter 只存 DSH `sessionId` 到 JSON。 | exp2 无恢复；Chorus 接入的恢复也只到 sessionId 粒度。 |
| **上下文** | 全量 `messages` 数组；seed(system,user)；commit/rollback/replaceToolResult；无必读/记忆/压缩/预算。 | 每步组装 system prompt（sections + tool schemas）；durable 注入（AGENTS.md 等）；compaction/token 计量；goal/plan。 | exp2 只有对话消息拼接；Chorus 通过 prompt 前缀注入文本上下文包。 |
| **工具** | 本地 `SCHEMAS` + `ToolsRouter`；场景选子集；watcher 竞速/bark/投递三态；无 scoped registry/审批/并发分类。 | scoped ToolRegistry + ToolDefinition；pre/post-execute 管线；barrier/有界并发；`isConcurrencySafe`；Skill/Guard；tool filter。 | exp2 的投递三态是 DSH 单 agent 文档中没有直接对应的实验机制，值得保留验证；其余工具生命周期远未达到 DSH 层次。 |
| **权限** | 无权限模型；schema 子集不限制执行；无沙箱/审批/写域。 | tool filter/restriction allow/deny 且被过滤工具不可见不可执行；宿主 sandbox-policy（DSH_PERMISSION_MODE）；Chorus 接入强制 read-only。 | exp2 无安全边界；DSH 有 scope 过滤 + 宿主沙箱，但 Chorus 仅使用只读模式。 |
| **记忆** | 无记忆卡/持久记忆；只有上下文消息与 trace。 | 单 agent：SessionEvent 日志 + compaction + 注入文档；Team 插件：记忆卡/trajectory/dispatch audit。Chorus：记忆卡文本拼进 prompt。 | exp2 缺记忆层；Chorus 目前是把记忆卡当 prompt 前缀，不是 DSH session 原生记忆。 |
| **通信边界** | 只有内核内部队列（CI/TCRR/ERR）；`source` 仅标记；无 agent 间通道。 | inbox/agent events；subagent seam；Team `send_message`（消息在 step 边界到达）；无跨 session 全局 run 注册表；control 在 Chorus 仍 BLOCKED。 | exp2 不涉及通信；若要往上堆团队/协议，需要先补 Protocol/Channel；不要把 probe/watcher 当 control。 |
| **可观测/审计** | trace JSONL + runs.jsonl + `.raw` 报文；无事件分类；trace 重跑序号重置。 | session event（durable）/ agent event（live）/ capability event；projection/stateOf；trace 与事件可关联；版本化存储。 | exp2 观测够实验用，但不具备 DSH 的事件溯源与投影能力。 |
| **可扩展/可编辑** | 改代码/场景函数；无定义文件；无版本/revision。 | preset/bundle/patch 定义层可组合；但无内置写回 GUI，编辑影响新 Agent；model/tools 在 session 创建时固定。 | exp2 仍是原型；将来若做「可编辑单 agent 框架」，exp2 的壳需要补定义/application 层，DSH 的定义分层可作参照但不能直接当 Chorus 事实。 |

### 4.3 对 exp2 的定位判断

- exp2 最有价值的部分是**把生命壳显式化并可回放**：五状态、两分区队列、`nextEvent`/`waitHigh` 两条腿、watcher bark 与 `pendingLate` 按 `tool_call_id` 配对、投递三态 `fresh/refresh/ignore`、`ContextManager.rollback()` 幂等重发。这些在 DSH 文档里没有一一对应的可编辑机制，属于 Chorus 底层尝试的资产。
- exp2 目前**不能**被当作「单 agent 框架」使用：它缺少 DSH 单 agent 框架已有的会话持久化、定义层绑定、scoped 工具/权限、上下文压缩、记忆/必读、多轮恢复，也缺少仓库规划中的 L1 单元（RoleSpec/PersonalFrameworkDefinition/Agent+Generation/WorkflowDefinition）。
- 两者不是替代关系：按仓库 `harness-state-machine-mapping.md` 的分层，exp2 对应 L0 生命壳的雏形；DSH 单 agent 框架对应宿主级「个人运行时」；Chorus 的 L1 需要架在生命壳之上，同时明确与 DSH 宿主能力的边界（用宿主还是自建）。

---

## 5. 已确认 / 文档证据 / 推测清单

### 5.1 已确认（代码/数据）

- exp2 的入口、文件地图、状态机转移、队列分区、后半段 CALL/PROCESS 逻辑、投递三态、模型/工具适配、trace/runs/.raw 写入方式，均来自 `Experiments/exp2/script/` 源码与本仓库内 `runs.jsonl`/`traces/` 数据。
- exp2 没有角色/会话/持久化/记忆/权限/Workflow 对象；只有场景函数装配。
- exp2 存在 §1.7 A 表中的 16 项代码可证缺口/风险（其中重复 TCRR、CI 文本未注入、WAIT 内 ERR 丢弃、旧请求未 abort、trace 序号重置等均可在代码或现有 trace 中直接核对）。
- Chorus 的 DSH 接入代码：`DshRuntime`、`lead-session.ts`、`runtime-env.ts`、`runtime-errors.ts`、`role-session.ts`、`pool.ts`、`runtime-slice.ts`、`context-packet.ts`、`create-runtime.ts`、`openai-compat-runtime.ts`、`task-orchestrator.ts` 的职责与边界均来自 `src/runtime/`、`src/daemon/commands/` 源码。
- `Experiments/hy4flash.txt` 不在当前工作区可见文件/跟踪文件；本轮未读取、未运行真实 API 场景。

### 5.2 文档证据（DSH 外部 checkout 转述，未在本工作区复核）

- DSH 平台/Cordis/profile/bundle/patch、Agent/Session/scope/lineage、turn/step/round、preset/persona/model route/spawn mode/tool filter、system prompt/context inject/compaction/goal/plan、ToolDefinition/管线/Skill/Guard、subagent/Team/消息/记忆卡/trajectory、事件三类、持久化细节，均来自 `docs/research/agent-framework/dsh-harness-concepts.md` 与 `docs/refs/dsh-capability-notes.md` 对本地 DSH checkout 的整理。
- 这些 DSH 事实的版本以文档所记 commit 为准；当前运行环境中的 DSH 版本可能不同，具体行为需以实际运行的 DSH 环境复核。

### 5.3 推测（未运行验证）

- §1.7 B 表中的并发/资源/长会话风险属于静态推断；当前已有脚本场景没有覆盖。
- exp2 在当前 Node 版本/无密钥/无网络条件下的可复现性未验证；报告中的「六场景全通过」本轮没有独立复跑。
- DSH 文档转述的概念行为（如「编辑 preset 只影响新 Agent」「tool filter 后拒绝执行」）在本工作区的 Chorus 接入代码中无法直接观察，需真实 DSH 环境或 DSH 源码复核。

---

## 6. 证据索引（写文件夹/文件，不写行号）

| 主题 | 位置 |
|---|---|
| exp2 入口与场景 | `Experiments/exp2/script/main.ts` |
| exp2 内核 | `Experiments/exp2/script/fsm.ts`、`kernel-types.ts`、`kernel-helpers.ts` |
| exp2 事件/队列 | `Experiments/exp2/script/types.ts`、`scheduler.ts` |
| exp2 CALL/工具/投递三态 | `Experiments/exp2/script/call.ts`、`tools.ts`、`util.ts` |
| exp2 上下文 | `Experiments/exp2/script/context.ts` |
| exp2 模型适配 | `Experiments/exp2/script/model.ts` |
| exp2 观测/数据 | `Experiments/exp2/script/trace.ts`、`Experiments/exp2/traces/`、`runs.jsonl`、`.raw/` |
| exp2 说明/报告/规格图 | `Experiments/exp2/README.md`、`report.md`、`harness状态机MVP.html` |
| Chorus DSH 接入 | `src/runtime/session/`、`src/runtime/pool/`、`src/runtime/slice/`、`src/daemon/commands/`、`src/contracts/` |
| DSH 概念整理 | `docs/research/agent-framework/dsh-harness-concepts.md`、`docs/refs/dsh-capability-notes.md` |
| Chorus 现状/缺口/术语 | `docs/research/agent-framework/chorus-framework-gap.md`、`harness-state-machine-mapping.md`、`agent-framework-mvp-design.md`、`living-shell-layer-model.md`、`professional-terminology.md`、`editable-mvp-spec.md`、`docs/conventions/lexicon.md` |

## 7. 本轮不做的事

- 不修改 `Experiments/exp2/script/`、`README.md`、`report.md`、`runs.jsonl`、`traces/`、`.raw/` 与规格图。
- 不修改 `src/`、`tests/`、`dist/`、`scripts/check-layout.mjs` 白名单，不迁移 `Experiments/`。
- 不读取/打印任何密钥文件；本轮未启动真实 API 调用。
- 不把 DSH 文档转述写成 Chorus 已具备能力；不替用户裁决后续建模/实现顺序。
