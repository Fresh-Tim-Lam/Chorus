# 生命壳（exp2）与 DSH 单 agent 框架：逐维度结构对比

> 分析日期：2026-12-20  
> 对比对象：`Experiments/exp2`（分支 `trae/agent-148b5606424185cd`，commit `5ef202a`）vs DSH 单 agent 框架（以本仓库 `docs/` 中的 DSH 文档转述为准）  
> 性质：只读分析。未修改 `src/`、`tests/`、`dist/`、exp2 现有代码、历史实验数据；未新增第二份 HTML。  
> 说明：本报告不复述共享 HTML v3.1 的 15 项对比表；把它作为输入，改为按结构轴重新分析，并补充 5ef202a 代码级不变量、可比性边界、能力归属与优先级差距清单。

---

## 0. 证据基线、读取范围与限制

### 0.1 exp2 的代码基线

- 本地初始只有 `main` 与 `trae/agent-f609fd80724a3ca7`（`afa7602`），没有 `trae/agent-148b5606424185cd`。通过 `git fetch origin trae/agent-148b5606424185cd` 取到该分支；远端分支 HEAD 为 `050b576`，`5ef202a` 在其历史中。本报告用 `git show 5ef202a:...` 读取 exp2 文件，**未 checkout、未改工作树**。
- 当前工作树（`trae/agent-f609fd80724a3ca7`）与 `5ef202a` 的 exp2 **不一致**：当前 checkout 没有 `script/agent-spec.ts`、`script/communication.ts`、`script/multi-agent-demo.ts`；`main.ts`、`tools.ts` 也是较早版本（没有 `AgentSpec` 装配、`EXP2_OUT_DIR`、`send_message`、`ToolsRouter.register`）。因此凡涉及“最小 AgentSpec / MessageBus / AgentSession”的结论，均指 `5ef202a` 快照，不代表当前 checkout。
- 已读的 5ef202a 源码：`script/` 下 `fsm.ts`、`scheduler.ts`、`call.ts`、`context.ts`、`tools.ts`、`model.ts`、`types.ts`、`kernel-types.ts`、`kernel-helpers.ts`、`trace.ts`、`util.ts`、`agent-spec.ts`、`communication.ts`、`multi-agent-demo.ts`、`main.ts`；并只读查看 `README.md`、`report.md`、`runs.jsonl`、`traces/` 的部分内容。
- 未复跑 exp2：运行会写 `.raw/`、`traces/`、`runs.jsonl`，且当前环境没有 `Experiments/hy4flash.txt`（真实 API 密钥文件不存在）。因此本报告对 exp2 的判断是**静态代码确认**，历史运行数据只作为既有数据参考，不宣称复跑验证。

### 0.2 DSH 的文档基线

DSH 侧不凭记忆补细节，全部来自本仓库文档：

- `docs/research/agent-framework/dsh-harness-concepts.md`：DSH 概念表；其证据来自外部只读 checkout `D:\deepseek-harness`，commit `9fb030ad35`（2026-11-02）；文档自述是概念级整理，不是源码逐行证明。
- `docs/refs/dsh-capability-notes.md`：DSH 插件能力核对 C1–C10；基于外部 `.refs/dsh` @ `39163dd`（2026-11-13），静态核对、未运行验证。
- `docs/research/agent-framework/` 下的 Chorus 分析/规格文档：`harness-state-machine-mapping.md`、`living-shell-layer-model.md`、`editable-mvp-spec.md`、`agent-framework-mvp-design.md`、`chorus-framework-gap.md`、`professional-terminology.md`。这些是 Chorus 侧的分析框架/规格提案，不是 DSH 官方事实。
- 当前工作区没有 `.refs/dsh`，也没有 DSH 源码或运行环境；因此 DSH 行为未复核源码/运行。
- Chorus 现有 DSH 接入代码 `src/runtime/session/dsh-runtime.ts` 与 `src/runtime/session/lead-session.ts` 已读，用于区分“DSH 文档描述的能力”与“Chorus 实际消费的 DSH 能力”。

### 0.3 证据等级（全文统一标签）

| 标签 | 含义 | 本报告中的例子 |
|---|---|---|
| **【代码已确认】** | 直接阅读 exp2@5ef202a 或 Chorus `src/` 静态源码得到；未运行验证 | 5 状态内核、两分区队列、`ContextManager.rollback()`、`AgentSession` 每回合新建 Kernel |
| **【文档转述】** | 来自本仓库 DSH 文档/共享 HTML/Chorus 设计规格；是对外部 DSH checkout 或设计意图的转述，未复核 DSH 源码/运行 | DSH session event log 是模型上下文唯一来源、preset 编辑只影响新 Agent、DSH 没有正式个人工作流 FSM |
| **【推测】** | 基于代码与文档的结构性判断、归因、建议；不是已证事实 | “事实源倒置是 exp2 与 DSH 最深的结构差异”、优先级建议、能力归属判断 |

> 重要限制：**“DSH 文档没写”不等于“DSH 没有”**。例如错误分类/重试策略、取消语义、sandbox 细节，仓库文档未覆盖，只能标“不可判定/不可比”，不能写成 DSH 缺失。

### 0.4 与共享 HTML v3.1 的关系

共享盘 `/trae/shared/agv2_620fda9f69b65b9c32a074022ab4792c5107edc0/exp2-dsh-audit/v3.1/harness状态机MVP.html` 已给出 exp2/DSH 对照表、两张架构图、证据标签和 16 项缺口。本报告只把它当输入，做三点增量：

1. 按 `5ef202a` 重新核对 exp2 代码，补充更细的机制/不变量/缺陷（尤其正常工具路径 TCRR 重复入队、CI 载荷未注入、WAIT 内 ERR 被丢弃、旧 inflight 未 abort、`AgentSession` 每回合新建 Kernel 导致跨回合状态丢失等）；
2. 明确区分“同层可比 / 仅部分可比 / 不可比”，不把不同抽象层级的对象逐格评分；
3. 给出“生命壳该补 / L1 单 agent 框架需要 / DSH 宿主才需要”的能力归属，以及面向“可用单 agent 底座”的 P0–P3 差距清单。

---

## 1. 核心结论摘要

1. **不是同层竞品，不能做同层能力评分。** exp2 是单进程、内存态、turn-level 的 L0 生命壳原型；DSH（文档转述）是 all-plugin 宿主级个人运行时，包含定义层、运行循环、上下文、能力、持久会话事实和宿主平台。用“谁的功能多”比较会失真。**【代码已确认】+【文档转述】+【推测】**
2. **exp2 真正有价值的资产是“把 turn-level 控制面显式化”**：5 状态 FSM、两分区事件队列、状态探针/watcher bark、迟到 TCRR 按 `tool_call_id` 配对、`fresh/refresh/ignore` 投递语义、脚本化模型确定性复现。这些是实验资产，不是完整单 agent 框架。**【代码已确认】**
3. **最深的差异是“事实源”而非功能清单**：exp2 以可变的内存 `ContextManager.messages[]` 为模型上下文事实源，trace 只是旁路观测；DSH 文档把 append-only session event log 定义为模型上下文唯一来源，强调“模型可见即已记录”，并提供 replay/projection/resume。这个差异决定了恢复、回放、审计、历史改写（refresh/rollback）的语义。**【代码已确认】+【文档转述】+【推测】**
4. **5ef202a 的 AgentSpec / MessageBus / AgentSession 是“装配层 + L2 通信实验”，不是 L1 个人框架。** `AgentSpec` 是场景装配描述，`role/duty` 未进入运行时；`MessageBus` 是单进程内存投递；`AgentSession` 每回合新建 `Kernel`，复用 context/scheduler/tools/model，但 Kernel 局部状态（`pendingLate`、`barkAttempts`、`round`、`retries`、`totals` 等）会随旧 Kernel 丢弃。**【代码已确认】**
5. **当前生命壳的核心不变量还不成立。** 代码已确认的问题包括：CI 的 `text/source` 只作触发信号、未注入上下文；正常工具路径 TCRR 重复入队；WAIT 内高优 ERR 被当 stale 丢弃；probe 打断后旧 inflight 未 abort；`waitHigh` 监听器在响应先胜时累积；工具异常可击穿 `Kernel.run()`；watcher 是批次级而非按调用结算；trace 的 `seq` 跨进程运行重置却追加同一文件；`turn_id` 未参与迟到匹配。**【代码已确认】**
6. **可比性要分层看。** 控制循环语义、上下文组装、工具执行契约、会话持久化“有无”、可观测性需求可以对照；但 DSH 文档未覆盖错误分类/重试/取消细节、sandbox 细节、测试方法，且 DSH 明确没有正式个人工作流 FSM，因此这些维度不能拿 exp2 的实现去判 DSH “弱/强”。**【文档转述】+【推测】**
7. **能力归属要分清。** 生命壳应补的是：turn-level 不变量、队列/探针/watcher 语义、请求生命周期与取消、工具执行边界、上下文事务/来源、trace 关联、跨回合会话状态连续性、可自动验证的测试。L1 单 agent 框架（定义/会话/上下文预算/工具策略/可选 Workflow）是“可用底座”需要但不应塞进 Kernel 的层。DSH 宿主特性（Cordis 插件、profile/bundle/patch、preset registry、Team/Subagent/Workflow、goal/plan、skill catalog、UI slots 等）不是 exp2 单 agent 底座的前置。**【推测】**
8. **优先级：先证伪/修复 P0 不变量，再做会话持久化与最小定义层，再做工具策略/可观测性/自动化测试；多 agent 与 DSH 宿主特性后置或不做。** 详见 §6。

---

## 2. 可比性边界：哪些维度可比、哪些不可比

| 维度 | 可比性 | 判断依据 |
|---|---|---|
| 运行循环 / 状态机 | **仅部分可比（机制对照）** | exp2 有显式 5 状态 FSM【代码已确认】；DSH 文档明确没有正式“个人工作流 FSM”，只有 turn/step/round 循环与 goal/plan/workflow 策略【文档转述】。可比的是“一次 turn 如何推进/停止/打断”的语义，不是“谁有状态机”。 |
| 事件 / 队列 | **仅部分可比** | exp2 的 CI/TCRR/ERR 两分区队列是代码事实【代码已确认】；DSH 文档描述 session event / agent event / capability event 三分与 turn flow，但没有给出与 exp2 同粒度的队列实现【文档转述】。只能比事件分类原则，不能比“队列 API 谁更强”。 |
| 上下文组装 | **部分可比** | 两边都在回答“模型每步看到什么”。exp2 是 `messages[]` 最小缓冲【代码已确认】；DSH 文档描述 system prompt 组装、durable 注入、compaction、goal/plan 引导【文档转述】。范围与成熟度不同。 |
| 会话持久化 / 恢复 | **可比（有无能力），但证据强度不同** | exp2 无 sessionId/resume，只有内存上下文与旁路 trace【代码已确认】；DSH 文档描述 sessionId、append-only session log、resume/fork、版本迁移【文档转述】。不能把文档描述当成已验证实现。 |
| 工具执行 | **部分可比（契约层）** | exp2 是本地函数 `ToolsRouter`，`schemasFor` 只控制模型可见 schema【代码已确认】；DSH 文档描述 ToolDefinition、pre/post 管线、显式并发安全、missing tool result、scope 过滤、Skill、Guard【文档转述】。可对照执行契约，不宜按功能数量评分。 |
| 身份 / 定义 / 创建 | **不可比同层** | exp2 的 `AgentSpec` 是场景装配描述【代码已确认】；DSH 文档的 Agent/Session/preset/persona/model route 是定义-实例-会话体系【文档转述】。对象不同。 |
| 错误 / 重试 / 取消 | **细节不可比** | exp2 有代码级错误分类、重试计数、watcher、probe【代码已确认】；DSH 仓库文档只描述 turn/step、turn stopping、工具失败记 missing result，**未覆盖**错误分类/重试策略/取消细节【文档转述】。不能断言 DSH 没有或更弱。 |
| 通信 / 多 agent | **不可比单 agent 核心** | exp2 的 `MessageBus`/`AgentSession` 是单进程内存通信实验【代码已确认】；DSH 文档把 Team/Subagent/Workflow 放在单 agent 核心之外（Team 插件/委托 seam/编排）【文档转述】。DSH 单 agent 核心的 inbox 仅在文档中间接提及，细节不足。 |
| 权限 / 沙箱 | **部分可比** | DSH 文档有 scope 工具过滤/限制，被过滤工具既不在 prompt 也不执行【文档转述】；但仓库所引文档未覆盖 sandbox-policy 细节，故沙箱实现不可比。exp2 无权限模型【代码已确认】。 |
| 观测 / 审计 | **部分可比** | exp2 有 JSONL trace 与 runs 台账【代码已确认】；DSH 文档有 session event 持久日志、projection，Team 审计/轨迹属 Team 插件【文档转述】。可对照“事实记录 vs 调试 trace”的职责，不宜把 Team 审计算成单 agent 核心。 |
| 扩展 / 可编辑 | **不可比** | exp2 是硬编码工具表 + `AgentSpec` 对象，改代码/改对象【代码已确认】；DSH 是 Cordis all-plugin、profile/bundle/patch、preset 定义体系【文档转述】。宿主级 vs 实验原型。 |
| 模型适配 / 路由 | **部分可比** | 两边都有模型客户端/适配 seam。exp2 是 `ModelClient.chat` + OpenAI Chat 非流式/脚本化实现【代码已确认】；DSH 文档描述 `ctx.llm` 适配器、model route 在 Session 创建时固定、流式事件【文档转述】。provider 细节不可比。 |
| 记忆 | **不可比对 DSH 单 agent 核心** | 记忆卡在 DSH 文档中属 Team 插件能力，在 Chorus 是本地机制；DSH 单 agent 核心的持久底座是 session log + compaction + 注入上下文【文档转述】。不应把“记忆卡”当 DSH 单 agent 核心字段对比。 |
| 测试 / 验证 | **不可比** | exp2 有 6 场景 + 脚本化模型 + 离线多 agent demo【代码已确认】；DSH 仓库文档未描述测试方法【文档转述】。 |

> 结论：**可比的是“问题与契约”，不可比的是“实现成熟度与范围”**。exp2 是 L0 实验壳，DSH 文档描述的是宿主级个人运行时；本报告后续比较的是结构、不变量与能力归属，不做同层评分。

---

## 3. 逐维度深挖

### 3.1 时间尺度与循环对象：turn / step / round 的对齐与命名陷阱

**exp2 代码事实【代码已确认】：**

- `Kernel.run()` 在 `PENDING` 消费一个事件后，进入 `REQUEST → WAIT → CALL/PROCESS → PENDING` 循环，直到队列空且无事件时结束。`Kernel.round` 每次 `REQUEST` 加 1，表示模型请求次数；`maxRounds` 超限时强制 `PROCESS` 并标 `truncated`。
- `AgentSession`（5ef202a）把“回合”实现为一次 `Kernel.run()`：`executeTurn()` 每回合通过 `kernelForAgent(spec, parts)` **新建一个 Kernel 实例**，复用同一 `ContextManager`、`Scheduler`、`ToolsRouter`、`ModelClient`、`Trace`。`AgentSession.turns` 记录回合数，`busy` 防并发。
- `PENDING` 是 Kernel 本轮终态/待命，无事件则 `finished=true`；有新事件可重启。`KernelResult.finish` 在无错误时用 `truncated ? 'length' : 'stop'`，因此 `maxRounds` 强制收口与模型 `length` 截断在结果上被混为 `length`。

**DSH 文档转述【文档转述】：**

- `turn`：一个 session 里一次“排空已接纳输入”的过程，开 turn → 认领输入 → 组装 prompt → 0..n step → `agent/turn-stopping` → 关 turn；有 durable `turn/start` / `turn/end`。
- `step`：一次模型请求 + 它引发的工具执行；一个 turn 含 0..n 个 step；事件链含 `step/start`、`agent/request`、`llm/stream`、`assistant/message`、`tool/call*`、`tool/result*`、`step/end`。
- `round`：更外层策略迭代（goal round、Ralph round），不统计 session 内每个 turn；属于外层策略，不属于核心循环。
- DSH 文档明确：没有“agent 个人工作流的正式 FSM”，只有 turn/step/round 循环与 goal/plan/workflow 策略。

**结构性判断【推测】：**

- 命名要对齐，不能直接混用：**exp2 的 `round` 大致对应 DSH 的 `step`（一次模型请求）**；**exp2 的 `AgentSession` 一次 `Kernel.run()` 大致对应 DSH 的 `turn`**；DSH 的 `round` 是外层策略，与 exp2 的 `round` 不是同一概念。若未来把 exp2 接入 Chorus/DSH 术语体系，建议把 exp2 的 `round` 改名为 `step` 或 `modelRequestIndex`，避免与 DSH 的 goal/Ralph round 冲突（与 `living-shell-layer-model.md` 建议的 `TurnState` / `WorkflowRunState` 命名方向一致）。
- exp2 的 `AgentSession` 每回合新建 Kernel 是为了复用外围而不重写生命壳，但副作用是 **turn 边界成为状态断点**：Kernel 内的 `pendingLate`、`barkAttempts`、`retries`、`round`、`totals`、`activeToolCalls`、`truncated`、`errPayload` 等全部重置；只有 context/scheduler/tools/model/trace 跨回合保留。对单轮实验足够，对“可用单 agent 底座”不够（详见 §3.8、§6）。
- DSH 的 turn/step 是持久事件链中的一等对象；exp2 的 `round` 只是内存计数，没有 durable turn/step 事件。**这是“时间尺度”差异，也是“事实记录粒度”差异。**

---

### 3.2 状态机与核心不变量：显式 FSM 是资产，但当前不变量不成立

**exp2 的显式状态机【代码已确认】：**

- 5 状态：`PENDING` / `REQUEST` / `WAIT` / `CALL` / `PROCESS`；单一 `Kernel.state`，`move()` 统一写 trace 并更新状态。
- `REQUEST` 做“回滚（若打断重发）/ 注入待发通告 / `drainHigh()` / 轮数守卫 / `context.inject()` / 发起 `model.chat` / 转 `WAIT`”；`WAIT` 用 `Promise.race` 竞速模型响应、错误、`scheduler.waitHigh()` 探针；`CALL` 委托 `executeToolTurn`；`PROCESS` 写回 assistant 或记录错误并回 `PENDING`。
- watcher bark 快通道：`CALL` 超时直接 `CALL → REQUEST`，不产 TCRR，但为协议槽写 timeout 占位；迟到真实结果作为 TCRR 入高优队列，由 `WAIT` 探针按 `tool_call_id` 命中 `pendingLate` 后按 `fresh/refresh/ignore` 处理。

**但 5ef202a 代码里多项核心不变量不成立【代码已确认】：**

| 不变量 | 5ef202a 现状 | 代码位置/机制 |
|---|---|---|
| CI 事件正文进入模型上下文 | **不成立**：`onPending` 只把 CI 当触发信号，`onRequest` 不读取 `ev.text/source`；实际依赖 `context.seed()` 预先写入 user 文本或 `AgentSession` 预先 `commitUser` | `fsm.ts` 的 `onPending/onRequest`；`agent-spec.ts` 的 `buildAgentParts`；`communication.ts` 的 `runNextTurn` |
| 一次工具调用只产生一条 TCRR | **不成立**：正常路径 `runToolsWithWatcher` 的 `onLate` 回调对每个结果 `pushTcrr`，随后 `executeToolTurn` 的 done 分支又对每个结果 `pushTcrr`，每条工具结果入队两次 | `call.ts` 的 `runToolsWithWatcher` 与 `executeToolTurn` |
| WAIT 内到达的高优 ERR 被处理 | **不成立**：`onWait` 探针分支只处理 `pendingLate` 命中的 TCRR；其它高优事件（包括 ERR）被 `consumeHigh()` 后记为 `stale-tcrr-drop` 丢弃 | `fsm.ts` 的 `onWait` 探针分支 |
| probe 打断后旧请求被取消 | **不成立**：`onRequest` 创建的 `AbortController` 是局部变量，只被 `timer` 持有；`move()` 离开 WAIT 时只清 timer，不调用 `abort()`；旧 `inflight` 仍继续跑，只是被新请求覆盖引用 | `fsm.ts` 的 `onRequest/move` |
| 状态探针监听器不泄漏 | **不成立**：`race()` 每次循环都新建 `scheduler.waitHigh()` Promise；若模型响应先胜出，`waitHigh` 的 waiter 仍留在 `Scheduler.highWaiters`，直到未来有高优事件才被清空；多轮响应会累积 | `fsm.ts` 的 `race`；`scheduler.ts` 的 `waitHigh/notifyHigh` |
| 工具异常不会击穿 `run()` | **不成立**：`runToolsWithWatcher` 中 `batch.then(...).catch(()=>{})` 只处理一条派生链；`finished = batch.then(...)` 在工具抛错时 reject，`Promise.race` 把 reject 传给 `executeToolTurn` → `onCall` → `Kernel.run()`，`run()` 没有捕获，也没有 `trace.end`；内置 `add/multiply` 的 `resolveOperand` 可抛错 | `call.ts` 的 `runToolsWithWatcher`；`tools.ts` 的 `resolveOperand`；`fsm.ts` 的 `run/onCall` |
| watcher 按调用结算 | **不成立**：watcher 是整个 watched 批次的竞速；任一调用超过 watcher，所有 watched 调用都被写 timeout 占位；已完成但尚未提交的快调用也会被标 timeout，随后其真实结果作为迟到 TCRR 再触发 `fresh` | `call.ts` 的 `runToolsWithWatcher/executeToolTurn` |
| trace 的 `seq` 可唯一回放 | **不成立**：`Trace.seq` 在构造时重置为 0，但 `write()` 是向已有文件 `appendFileSync`；同场景重跑会追加新的 `seq=1..`。既有 `traces/happy.jsonl` 可见不同时间戳的同序号段 | `trace.ts` 的 `Trace`；`traces/happy.jsonl` 既有数据 |
| `turn_id` 参与迟到匹配 | **不成立**：`TCRREvent.turn_id` 被 `pushTcrr` 写入，但 `onWait` 只按 `pendingLate.has(ev.tool_call_id)` 判定，未使用 `turn_id` | `types.ts`、`scheduler.ts`、`fsm.ts` |
| 跨回合迟到结果不丢 | **不成立**：`pendingLate` 是 Kernel 实例字段；`AgentSession` 每回合新建 Kernel，上一回合 bark 后未到达的迟到 TCRR 到达时，新 Kernel 的 `pendingLate` 为空，只会被当 stale 丢弃 | `fsm.ts` 的 `pendingLate`；`communication.ts` 的 `executeTurn` |

**DSH 侧对照【文档转述】：**

- DSH 文档明确没有正式的个人工作流 FSM；它用 turn/step 循环与 `agent/turn-stopping` 等机制描述工作循环，而不是声明一个可编辑的状态集合与转换规则。
- DSH 文档提到工具失败也要记录 missing tool result；但错误分类、重试预算、取消语义在仓库文档中没有展开。

**结构性判断【推测】：**

- exp2 的显式 FSM 是实验资产，不是负担：它把“状态转移/中断/重试”变成可观测、可回放的对象。但当前实现的问题是 **happy path 能跑，交错/异常路径的不变量不成立**；这比“缺功能”更危险，因为会让人误以为底座已经可用。
- 与 DSH 比较时，不应说“DSH 没有 FSM 所以不如 exp2”。DSH 的循环由宿主运行时、持久事件和插件 seam 支撑；exp2 的 FSM 是 L0 原型。真正该做的是把 exp2 的 FSM 不变量变成机器检查项（见 §6 的 P0）。

---

### 3.3 事件队列与打断：turn 内部的控制面，不是领域事件总线

**exp2 代码事实【代码已确认】：**

- `Scheduler` 两个分区：`high`（TCRR/ERR，`unshift` 入队首、`shift` 出队首，内部 LIFO）和 `ci`（CI，`push` 队尾、`shift` 队首，FIFO）。
- 两条腿：`nextEvent()` 先取 high 再取 ci；`waitHigh()/probe()` 供 WAIT 竞速探针；`consumeHigh()` 消费队首；`drainHigh()` 在 `REQUEST` 入口一次性清空 high。
- CI 只在 `PENDING` 被 `nextEvent()` 消费；CI 不能打断运行中的 `WAIT` 或 `CALL`。`AgentSession` 的 inbox 又是另一条输入路径：消息先入 `inbox`，只在 `runNextTurn()` 的回合边界 `commitUser` 后 `pushCI`。
- 高优分区无饥饿保护；`drainHigh()` 会静默丢弃其中的 ERR；错误有两个通道：模型 Promise reject 走 `race()` 的 `error` 分支，而 `ERR` 事件只在 `PENDING` 被消费，`WAIT` 内被当 stale 丢弃。

**DSH 文档转述【文档转述】：**

- 事件三分：session event（durable，进日志可 replay）/ agent event（live 协调，不落日志）/ capability event（策略与适配器，不 import agent loop）。
- turn flow：开 turn、认领输入、组装 prompt、0..n step、turn-stopping、关 turn；Team 的 `send_message` 把消息压入目标 inbox，运行中的目标在最近 step 边界收到，非活跃目标会启动或冷恢复；接受 ≠ 模型已处理；没有新的 outbox/重发去重。
- 文档没有给出与 exp2 同粒度的“两分区队列”实现细节，因此只能比较事件分类与输入接纳语义。

**结构性判断【推测】：**

- exp2 的队列是 **turn 内部的控制面**（决定当前请求/工具循环下一步做什么），不是领域事件总线。它把 CI（输入）、TCRR（工具结果）、ERR（模型异常）放在同一队列里，但没有区分“harness 事件”与“agent 队列项/持久事件”。Chorus 现有分析 `harness-state-machine-mapping.md` 已明确指出：CI/TCRR/ERR 是 harness-only 事件；TaskItem/ApplyRequestItem/CommunicationItem 是 agent 队列项，由 adapter 转成 CI；TCRR/ERR 不进 agent 工作队列。exp2 目前还没有这层分类。
- 当前有两条输入路径（CI 队列 vs AgentSession inbox），且 `AgentSession.runNextTurn` 先 `commitUser` 再 `pushCI`；由于 CI 正文不被 Kernel 注入，这条路径“碰巧”靠 `commitUser` 生效。未来接入前端、定时器、外部系统时，必须收敛为**单一准入 adapter**：外部输入 → 规范化事件（带 source/id/ts）→ 注入上下文 + 入队触发，避免“谁负责把正文写进 context”变成隐式约定。
- 探针/watcher 是 exp2 最有实验价值的部分，但需要把“探针是显式命令、可审计、可幂等、不直接改状态”写成契约（Chorus `editable-mvp-spec.md` §2.6.3 已有方向）；当前 `waitHigh` 泄漏、`drainHigh` 丢 ERR、无饥饿保护都是契约未闭环的表现。

---

### 3.4 上下文、历史与可恢复性：可变缓冲 vs append-only 会话事实

**exp2 代码事实【代码已确认】：**

- `ContextManager` 只维护内存 `messages[]`：`seed(system,user)`、`inject()`（返回浅拷贝并记录 `requestStart`）、`commitAssistant`、`commitTool`、`commitUser`、`replaceToolResult`（从后往前找 `tool_call_id` 原地改 content）、`rollback()`（`messages.length = requestStart`）。
- 没有 token 预算、没有 compaction/裁剪、没有 requiredReads/记忆卡/系统提示分步组装、没有 sessionId/resume/持久化；没有“模型可见即已记录”的事件日志。
- `fresh/refresh/ignore` 是本地投递语义：`fresh` 追加 `role=user` 的 harness 通告并打断重发；`refresh` 原地替换 tool 消息内容、不打断；`ignore` 只 ack，迟到/失败只写 trace。`refresh` 与 `rollback` 都会改写/截断历史。
- `Trace` 是旁路观测：JSONL 记录 transition/request/response/tool-result/bark/retry 等，但 `seq` 跨进程重跑重置、没有 run/session/turn/step 关联 ID；`.raw` 默认在每次场景开头清空；`runs.jsonl` 追加摘要。
- 既有数据：`runs.jsonl` 37 行；`traces/happy.jsonl` 可见不同时间戳但重复的 `seq` 段，说明同文件追加与序号重置并存。

**DSH 文档转述【文档转述】：**

- Session 是持久化、可恢复的 LLM 对话上下文（`sessionId`）；append-only `SessionEvent` 日志是模型上下文的唯一来源；create → run（多 turn）→ persist → resume/fork；格式有版本与迁移链。
- 模型可见即已记录（model-visible means logged）；新增模型可见输入需要 session event（`dsh-capability-notes.md` C3 引用 DSH 架构文档）。
- context 注入是 durable 的：注入的指令/引用作为 user 角色消息进入 session 历史，可持久、replay、compact；compaction 支持自动压缩、手动 `/compact`、pruner、图片 offload；token 计量在独立服务。
- 压缩摘要是否作为 session event 落日志：仓库文档未逐字说明，标为**待复核/推测**，不能写成确定事实。
- session projection 把已提交事件增量折叠为当前值；持久化后端是 JSONL + 格式版本 + 相邻迁移链 + checkpoint 策略；已发布代路径不重命名/替换/删除。

**结构性判断【推测】：**

- 这是 exp2 与 DSH 最深的结构差异：**exp2 是“可变内存上下文 + 旁路 trace”，DSH 文档是“append-only 会话事件日志作为唯一事实源 + 投影/恢复”**。前者适合单进程实验，后者支撑恢复、回放、审计、fork 和多 consumer 投影。
- exp2 的 `rollback()` 和 `refresh` 在“可变数组”语义下自洽，但与 append-only 事实源不兼容：`rollback` 删除历史，`refresh` 静默改写历史。若未来采用事件日志，必须把二者重新表达为：
  - `fresh`：追加一条 durable 的迟到结果/通告事件（可 replay）；
  - `refresh`：追加一条“结果更新”事件，由投影决定模型可见值，而不是直接改旧事件；
  - `rollback`：请求事务/epoch 语义（丢弃未提交的请求记录），或显式记录一条“请求中止/回滚”事件，而不是删除日志。
- 对“可用单 agent 底座”，不必一开始就复制 DSH 的格式迁移/checkpoint 全套；但至少需要：sessionId、append-only 会话事件（或等价 journal + snapshot）、从日志重建上下文、resume、以及 durable 与 debug trace 的分离。否则“重启即失忆、回放不可信、审计只是日志文本”。

---

### 3.5 工具能力边界：schema 可见性 ≠ 可执行权限

**exp2 代码事实【代码已确认】：**

- 工具表 `SCHEMAS` 是全局对象；`schemasFor(names)` 只挑选下发给模型的 schema；`ToolsRouter.invoke()` 按模型给出的 `name` 直接查 `handlers` 或内置分支执行，**没有校验该 name 是否在本次允许的 schema 列表里**。也就是说，`schemasFor` 只影响模型“看见什么”，不构成执行边界。
- `ToolsRouter`：按 `call.id` 缓存幂等；`results` 支持操作数引用；5ef202a 增加 `register(name, handler)`，handler 异常会被捕获成 `{ok:false, content:{error}}`；但内置 `add/multiply` 的 `resolveOperand` 可抛错，未捕获。
- 执行并发：`runToolsWithWatcher` 用 `Promise.all(calls.map(invoke))`，所有 watched 调用一起并发，没有“是否并发安全”的分类；没有 pre/post 钩子、没有 canonical output 校验、没有 missing tool result 的统一记录（只有 timeout 占位）。
- 工具超时：watcher 是批次级，不是 per-call；`set_watcher` 是模型可见元工具，可设置任意正数毫秒（无上下界）；`ignore` 类工具（`notify`/`set_watcher`）detached 执行，没有取消/清理/退出前 drain（README 明确“本 MVP 不建模”）。
- 没有权限/审批/写域/沙箱；没有 Skill/Guard；`DELIVERY` 表硬编码在 `tools.ts`。

**DSH 文档转述【文档转述】：**

- ToolDefinition：模型可见 schema + 强制 canonical output + execute + 宿主调度元数据；调用走 `tools/pre-execute` → `execute` → `tools/post-execute` → `tool/result`。
- Tool call pipeline：分类执行模式、barrier / 有界滚动并发池、按模型顺序回填结果；失败也要记录 missing tool result；`isConcurrencySafe` 只有显式 `true` 才并行。
- scope 工具过滤/限制：`tool_filter.allow/deny` 在 spawn 时传入；`tools.restrict` 是 scope 内交集过滤；被过滤掉的工具既不在 prompt 里，也拒绝执行，表现与不存在一致。
- Skill 是可复用的程序性知识包，按需加载；Guard 是循环卫生策略（重复工具调用提醒、工具调用超时策略），都是可调可移除插件。
- sandbox-policy 细节：仓库所引 DSH 文档未覆盖，不能断言 DSH 沙箱行为。

**结构性判断【推测】：**

- exp2 目前有的是“工具 schema 选择”，不是“能力绑定（capability binding）”。对于只有 `add/multiply/sleep` 的实验够用；一旦接真实文件/网络/命令/消息工具，**必须在执行层强制 allowlist**，而不是只靠模型看不到 schema。
- “可用单 agent 底座”至少需要：执行层 allowlist、per-call timeout/cancel、工具异常统一转成 tool result/ERR、显式并发安全分类、结果按模型顺序回填、missing tool result 记录、detached 工具生命周期管理。Skill/Guard/审批流可以先留接口，后置。
- DSH 的 Skill/Guard/ToolDefinition 元数据是文档转述的能力；可借鉴其契约（尤其是“被过滤即不可执行”“显式并发安全才并行”“失败也记 missing result”），但不需要把整套插件管线搬进 exp2。

---

### 3.6 模型适配、错误、超时与取消

**exp2 代码事实【代码已确认】：**

- `ModelClient.chat(req, signal)` 是无状态 seam；`RealModelClient` 走 OpenAI Chat Completions 非流式 HTTP，记录 `.raw` 请求/响应；`ScriptedModelClient` 用脚本步骤提供确定性输入/延迟/错误；`AgentSpec.model` 支持 `openai-chat` / `scripted`。
- `Kernel` 每次请求创建 `AbortController` 并设 `modelTimeoutMs` 定时器；`RealModelClient` 将 Abort 映射为 `timeout`，HTTP 非 2xx 映射 `http`，其它网络/JSON 错误映射 `network`；`length` finish 在 WAIT 内处理。
- `handleRetryOrFail` 按模型错误计数，`retries <= maxRetry` 时重发，否则切 `PROCESS` 带 `errPayload`；任意成功响应会把 `retries` 归零。
- 局限：旧请求被 probe 打断时未 `abort()`；没有 requestId/epoch 防止旧响应回写；没有流式；没有退避/重试间隔；`normalizeFinish` 把未知 finish 归为 `stop`；工具异常不走 ERR 通道；`finish` 结果混淆 `length` 与 `round-guard`。

**DSH 文档转述【文档转述】：**

- agent 通过 `ctx.llm` 适配器向模型 provider 发请求；Team 在创建子 Session 前解析 provider/model/reasoningEffort；**model 在 Session 创建时固定**，改 model 只对下一次新 child Session 生效。
- turn flow 包含 `llm/stream` 等事件；模型适配器是宿主插件；provider 可以是本地或远程能力 seam。
- 错误分类/重试策略/取消细节：仓库文档未展开，不可比。

**结构性判断【推测】：**

- `ModelClient` seam 是 exp2 做对的地方，应保留；但“可中断的请求生命周期”必须补齐：requestId/epoch、AbortController 存到 Kernel/session、probe/retry/close 时 abort、旧响应按 epoch 丢弃、waitHigh waiter 清理。否则“打断重发”只是逻辑上忽略旧响应，实际仍在消耗模型/网络资源，并可能造成竞态。
- 可借鉴 DSH 文档的“model 在 Session 创建时固定”作为定义/会话不变量：模型或工具绑定变化应产生新 session/generation，不要热改活 session 的组成（与 Chorus `agent-framework-mvp-design.md` §3.2 的理由一致）。
- 流式、provider registry、退避策略不是单 agent 底座的第一优先级；先把非流式请求的正确性/取消/错误分类做扎实。

---

### 3.7 身份、定义、会话：AgentSpec 是装配描述，不是定义层

**exp2 代码事实【代码已确认】：**

- `AgentSpec`（5ef202a）字段：`id`、`role`、`duty`、`seed{system,user}`、`tools[]`（全局 schema 名列表）、`model`（openai-chat/scripted）、`entry{text,source}`、`runtime`（watcher/retry/timeout/maxRounds）。
- `role` / `duty` 被存进 spec，但 `buildAgentParts` / `kernelForAgent` / `Kernel` 都没有使用它们；真正进入模型的是 `seed.system` 与 `seed.user`。`entry.text` 只作为 CI 触发；初始 user 文本实际来自 `seed.user`。
- `buildAgentParts` 创建 `Trace(path.join(traceDir, `${spec.id}.jsonl`), spec.id)`、`Scheduler`、`ContextManager`（seed）、`ToolsRouter`（或复用 deps.tools）、`ModelClient`、`toolSchemas = schemasFor(spec.tools)`；不创建 Kernel、不推入口事件。
- `assembleAgent` 在 parts 基础上创建 Kernel 并 `pushCI(spec.entry.text, source)`；`runAgentSpec` 跑一次 `kernel.run()`。没有 sessionId、resume、revision、generation、校验、apply/rollback；`id` 只用于 trace 文件名和 `MessageBus` 注册键。
- `AgentSession` 持有 `spec` + `parts` + `inbox` + `turns` + `busy` + `initialDone`；同一 agent 的多回合复用同一 context，但每回合新 Kernel。

**DSH 文档转述【文档转述】：**

- Agent 是有独立会话与工具权限的 LLM 执行实例；Session 是持久化、可恢复的对话上下文（sessionId），append-only session event log 是模型上下文唯一来源。
- agent preset 是 Cordis YAML 声明（工具、prompt section、skill 等），session 选一个 preset；**编辑只影响之后创建的 Agent，活着的 Agent 组合保持不变**；revision 保留；session log 记 preset id，恢复时用该 id 的当前定义，缺失定义会被拒。
- persona 是可组合人格/角色提示；model route 在 Session 创建时固定；agent scope 决定工具/prompt/variable/restriction 的可见域；lineage 只是数据，不影响可见性。
- DSH 没有内置 preset 写入 API 或 GUI 编辑器；新增/改 preset 走 bundle patch + plugin manager/Creator mode。
- 没有“编辑当前活 Agent 组合”的接口；preset/工具/模型在 Session 创建时固定，改定义影响新 Agent。

**结构性判断【推测】：**

- `AgentSpec` 是**场景装配便利对象**，不是 DSH 意义上的定义层，也不是 Chorus `agent-framework-mvp-design.md` 所说的 `PersonalFrameworkDefinition`（身份画像、tools、上下文必读、工作循环/验收、记忆卡）。它的存在有价值（把 main.ts 的 6 个场景从硬编码装配中解放出来），但不要把它当成“已有单 agent 框架”。
- 对“可用单 agent 底座”，最小定义层不必是 Cordis/YAML，可以是一个受校验的 JSON/TS `AgentDefinition`：稳定 `agentId`、`persona/system`、工具绑定（执行层强制）、模型配置、运行时上限、版本/hash、上下文 seed 策略；编辑产生新版本/新 session，不热改活 session。这样既满足 DSH 文档强调的“创建时绑定/新 Agent 生效”不变量，又不引入 DSH 的插件宿主复杂度。
- DSH 的 preset registry/YAML/Creator mode/plugin manager/scope shadowing 是宿主级实现，不是 exp2 的前置。

---

### 3.8 多 agent 通信：MessageBus / AgentSession 是 L2 实验，不是单 agent 核心

**exp2 代码事实【代码已确认】：**

- `MessageBus`：内存 `endpoints` Map，按 agent id 注册/投递；`send(from,to,text)` 校验非空与目标存在，生成 `msg-N`、记录 `sentAt/queuedAt`，写 trace `message-sent`，同步调用目标 `deliver()`；没有持久化、ACL/权限、消息 schema 版本、去重/重试、离线/冷恢复、注销、背压、跨进程。
- `AgentSession`：构造时若接入 bus，就在自己的 `ToolsRouter` 上注册 `send_message` handler；`deliver()` 把消息 push 到 `inbox` 并写 `message-queued`（标 `busy` 与 `boundary`）；`runNextTurn()` 在回合边界 `splice` inbox，逐条 `commitUser(formatInbound)` + trace `message-received`，再把合并文本 `pushCI(text, sources)`；`executeTurn()` 新建 Kernel 跑一轮。
- `multi-agent-demo.ts`：alpha/beta 脚本化模型，演示 beta 预热 busy 时 alpha 发消息只入 inbox、不进入当前上下文；beta 下一回合边界接收并回复；alpha 再下一回合接收。断言在控制台，离线可跑。
- 局限：消息只在 turn 边界处理（不是 step 边界）；busy 期间消息排队但没有中断/steer；`send_message` 返回 `queued:true` 即视为成功，不保证对方处理；没有消息持久化/恢复；没有 `inbox` 上限；没有 `close/dispose`；`AgentSession` 每回合新 Kernel 导致 `pendingLate` 等状态不连续；`runInitialTurn` 依赖 `seed.user` 与 `entry.text` 重复约定。

**DSH 文档转述【文档转述】：**

- Team 的 `send_message` 把消息压入目标 inbox；运行中的目标在最近 step 边界收到，非活跃目标会启动或冷恢复；接受 ≠ 模型已处理；每条消息都尝试 Steer；没有新的 outbox/重发去重；历史 mailbox 记录只读保留。
- Team/Subagent/Workflow 位于单 agent 核心之外：Team 把 session 升格为 Lead，状态写在 Lead Session 日志；Subagent 是委托 seam；Workflow 是可选编排能力，不属于 agent loop。
- 单 agent 核心的 inbox 作为 agent event 被提及，但仓库文档没有给出与 exp2 `MessageBus` 同粒度的 API/持久化语义。

**结构性判断【推测】：**

- exp2 的 `MessageBus` 是 L2/L3 的种子实验，不是单 agent 生命壳的必需组件。它目前直接 `commitUser` + `pushCI`，与 harness 的 CI 准入路径并行；按 Chorus `harness-state-machine-mapping.md` 的反混流规则，CommunicationItem 应由 adapter 转成 CI 并保留 `communicationEventId`，而不是自己直接写上下文。
- 如果目标只是“可用单 agent 底座”，**建议冻结 MessageBus/AgentSession 的扩展**，或明确标为 experimental；不要把多 agent 消息语义（step 边界、冷恢复、ACL、持久 inbox）当成 L0 生命壳的阻塞项。等单 agent 会话/事件日志稳定后，再把 MessageBus 作为 L2 Protocol/Channel 的一个 adapter 重建，会干净得多。
- `AgentSession` 作为“回合封装”有参考价值，但应上移为 session lifecycle 对象，而不是每回合 new Kernel；否则跨回合状态丢失会持续存在（见 §3.2、§6）。

---

### 3.9 权限、安全与扩展性

**exp2 代码事实【代码已确认】：**

- 没有权限模型、审批、写域、沙箱；`schemasFor` 只控制模型可见 schema，不限制 `ToolsRouter` 执行；`ignore` 工具 detached 执行无生命周期管理；`set_watcher` 可设任意正数毫秒；没有密钥脱敏逻辑（真实模型 key 由 `main.ts` 读文件传入，`.raw` 不记录 auth header，但代码没有通用 redaction 层）。
- 工具表、投递策略表硬编码；新增工具需要改 `tools.ts`（schema、delivery、run 分支）或通过 5ef202a 的 `ToolsRouter.register` 注入 handler；没有插件/配置装载。
- 没有 `close/dispose` 统一清理；`AgentSession` 只有 busy 标志，没有取消/排空协议。

**DSH 文档转述【文档转述】：**

- Cordis plugin 是唯一扩展单元；profile/bundle/patch 组合插件树；service/capability seam 是可替换能力；agent loop、session log、tool registry 本身都是插件。
- tool filter/restriction 在 scope 内强制：被过滤工具既不在 prompt 也不执行；`tools.restrict` 是交集过滤。
- DSH 没有 preset 写回 API/GUI；Team 面板是实验性写操作面；TeamSpec 是导入导出视图，不是持久事实源。
- sandbox-policy 细节未被仓库所引文档覆盖；不能断言 DSH 沙箱实现。

**结构性判断【推测】：**

- exp2 目前没有安全边界，这是实验原型的合理简化，但一旦工具产生真实副作用（文件、网络、命令、消息），**执行层 allowlist + 审批钩子 + 副作用边界**必须优先于“更多工具”。沙箱本身可以作为可替换 capability seam（本地/远程）后置，不必塞进 Kernel。
- DSH 的 Cordis/all-plugin/profile/patch 是宿主平台架构，不是 exp2 单 agent 底座的前置。exp2 需要的是小而清晰的 seam/registry（ModelClient、ToolRegistry、ContextAssembler、Observer、Policy），并保证契约被执行，而不是复制插件框架。
- Chorus 现有 `DshRuntime` 的只读环境约束（`DSH_PERMISSION_MODE=read-only`、Electron `ELECTRON_RUN_AS_NODE`）是 Chorus 适配层代码事实【代码已确认】；这与 DSH 文档的 tool filter/restriction 不是同一层，不能混写。

---

### 3.10 观测、审计与测试

**exp2 代码事实【代码已确认】：**

- `Trace`：JSONL append；`transition`、`bark`、`event-consume`、`request`、`response`、`tool-result`、`retry`、`give-up`、`process`、`end` 等；`seq` 进程内单调、跨进程重跑重置；没有 runId/sessionId/turnId/stepId/requestId 关联字段（个别条目有 round/tool_call_id）；没有 schema 版本。
- `FrontendSink` 只在 `PROCESS` 推送 assistant 文本到 console；没有投影/UI；`runs.jsonl` 追加摘要；`.raw` 每次场景开头清空。
- 测试：`main.ts` 6 场景（happy/bark/retry/interleave/unstable/delivery），`interleave`/`delivery` 用 `console.log` 打印 PASS/FAIL，不抛错、不退出非零；`multi-agent-demo.ts` 用 `node:assert/strict` 断言；没有测试框架/CI/golden 机制；真实 API 依赖不存在的密钥文件。

**DSH 文档转述【文档转述】：**

- session event（durable，可 replay）/ agent event（live，不落日志）/ capability event；session projection 把已提交事件折叠为当前值；Team 的 dispatch audit、trajectory 属 Team 插件事实与审计，不是单 agent 核心自带。
- 仓库文档没有描述 DSH 的测试方法/测试框架，故测试维度不可比。

**结构性判断【推测】：**

- exp2 的 trace 是**调试观测**，不是审计事实源；它无法独立重建模型上下文（尤其 `refresh`/`rollback` 后），也没有跨进程唯一序号。对“可用底座”，至少要给每个事件加 run/session/turn/step/request/toolCall 关联 ID，保证 trace 覆盖所有状态转移/探针/bark/错误，并让每次运行有独立 runId 或单调序号；再逐步引入 durable session journal，把“事实”和“调试日志”分开。
- 测试应从 console 断言升级为可失败的测试入口（失败退出非零），覆盖 P0 不变量：CI 注入、TCRR 幂等、WAIT ERR、取消/epoch、listener 清理、工具异常、batch watcher、trace 关联、跨回合迟到结果。脚本化模型是很好的确定性基础，应保留并扩展故障注入。

---

## 4. 最重要的结构性差异（归纳）

| # | 结构性差异 | exp2（5ef202a） | DSH（仓库文档转述） | 对自研 harness 的含义 |
|---|---|---|---|---|
| S1 | **事实源** | 可变内存 `ContextManager.messages[]`；trace 是旁路观测【代码已确认】 | append-only session event log 是模型上下文唯一来源；model-visible means logged；projection/replay/resume【文档转述】 | 先决定“事实源”是什么；若继续用可变数组，就不要宣称可恢复/可审计；若要可用底座，至少补 append-only session journal 或等价快照。 |
| S2 | **控制面分层** | CI/TCRR/ERR 全在一个 turn 内部队列；CI 是触发信号；AgentSession inbox 是第二输入路径【代码已确认】 | 事件三分（session/agent/capability）；Team 消息在 step 边界；领域队列与 harness 事件分开【文档转述】 | 不要把 harness 队列当领域事件总线；用单一准入 adapter 把外部输入转成带来源的 CI；Team/Protocol 队列以后另建。 |
| S3 | **能力边界** | `schemasFor` 只控制模型可见 schema；`ToolsRouter` 执行不校验 allowlist；批次级 watcher；无 pre/post【代码已确认】 | scope 工具过滤/限制强制（不在 prompt 也不执行）；ToolDefinition 管线、显式并发安全、missing tool result、Skill/Guard【文档转述】 | 可见性不是权限；执行层必须强制 allowlist/超时/错误归一/并发策略；Skill/Guard/审批后置。 |
| S4 | **定义-实例-会话** | `AgentSpec` 是场景装配描述；`role/duty` 未进入运行时；无 sessionId/revision/generation；`AgentSession` 每回合新 Kernel【代码已确认】 | Agent 活实例 + Session 持久上下文；preset 创建时绑定、编辑影响新 Agent；model 创建时固定；resume 用当前定义【文档转述】 | 需要最小定义层 + sessionId + 版本/hash + “改定义走新 session/generation”的不变量；不需要 Cordis/preset registry。 |
| S5 | **扩展模型** | 硬编码工具/投递表 + `ToolsRouter.register`；单进程脚本装配【代码已确认】 | all-plugin Cordis、profile/bundle/patch、service/capability seam；agent loop 本身可替换【文档转述】 | 用小型 seam/registry 满足可替换性即可；不要把 DSH 宿主插件体系当 exp2 前置。 |
| S6 | **时间与状态所有权** | 一次 Kernel.run 的 turn-level 状态；AgentSession 每回合重建 Kernel；没有 durable turn/step 事件【代码已确认】 | turn（排空输入）→ 0..n step（模型请求+工具）；durable turn/step 事件；round 属外层策略；没有正式个人工作流 FSM【文档转述】 | 把 turn/step 作为一等运行对象；TurnState 与 WorkflowRunState 必须隔离（Chorus 文档已明确）；不要用一个 `round` 混三层时间尺度。 |
| S7 | **多 agent 通信** | 内存 MessageBus，回合边界 inbox；直接 `commitUser`+`pushCI`；无持久/ACL/冷恢复【代码已确认】 | Team/Subagent/Workflow 在单 agent 核心外；Team 消息 step 边界、非活跃目标冷恢复、接受≠处理【文档转述】 | MessageBus 是 L2 实验，不是单 agent 底座前置；先稳定会话/事件日志，再按 Protocol/Channel 重建。 |

**一句话结构性判断【推测】：** exp2 把“turn 怎么跑”做成了显式可回放的实验壳；DSH 文档把“agent 是什么、历史是什么、能力边界是什么”做成了宿主级分层。exp2 要成为可用单 agent 底座，关键不是补 DSH 的插件/团队/工作流功能，而是把**事实源、控制面分层、能力边界、定义-会话生命周期**这四个结构补齐到最小可用，同时保持 Kernel 薄。

---

## 5. 能力归属：生命壳本身该补 vs L1 框架需要 vs DSH 宿主才需要

> 这里的“生命壳”指 L0 turn-level harness runtime（与 Chorus `living-shell-layer-model.md` 的 L0 对应）；“L1 单 agent 框架”指定义/身份/上下文策略/工作循环/验收；“DSH 宿主”指 all-plugin 平台与产品层能力。分类是**【推测】**，依据是 exp2 代码事实与 DSH 文档转述。

| 能力 | 归属 | 是否为 exp2“可用单 agent 底座”前置 | 说明 |
|---|---|---|---|
| 5 状态 FSM 不变量、事件队列语义、探针/watcher 契约 | **生命壳（L0）** | 是（P0） | exp2 已有雏形；需修 CI 注入、TCRR 幂等、WAIT ERR、取消/epoch、listener 清理、饥饿保护、trace 覆盖。 |
| 请求生命周期（requestId/epoch、AbortController、close/drain） | **生命壳（L0）** | 是（P0） | 打断/重试/关闭必须真正取消旧请求；旧响应不能回写。 |
| 工具执行契约（allowlist 强制执行、per-call timeout、异常转 tool result/ERR、并发策略、结果顺序、幂等） | **生命壳（L0）** | 是（P0） | `schemasFor` 不够；工具执行器必须知道允许集合并强制执行。 |
| 上下文事务/来源追踪（request 边界、注入 provenance、预算钩子） | **生命壳（L0）** | 是（P0/P1） | 先把“谁在什么时候把什么写进上下文”显式化；预算/压缩策略可放 L1。 |
| 跨回合会话状态连续性（pendingLate/retry/round/totals/active calls） | **生命壳（L0）运行时/session 对象** | 是（P0） | 不要每回合 new Kernel 丢掉状态；把 session 级状态上移。 |
| 观测关联（run/session/turn/step/request/toolCall ID、schema、覆盖） | **生命壳（L0）** | 是（P0/P1） | 先保证 trace 可回放/可关联，再谈 UI 投影。 |
| 自动化不变量测试、脚本化故障注入、回放/golden | **生命壳（L0）工程** | 是（P0/P1） | 6 场景是种子；console 断言要变成失败退出非零的测试。 |
| 最小个人定义（agentId、persona/system、工具绑定、模型、limits、版本/hash） | **L1 单 agent 框架** | 是（P1，最小版） | 不必是 Cordis/YAML；但要校验、版本化、创建时绑定。 |
| Session 身份/持久化/resume、generation/apply 规则 | **L1 单 agent 框架 + 存储** | 是（P1，最小版） | 先做 sessionId + append-only journal + 重建上下文；完整 generation/审批/回滚可后置。 |
| 上下文策略（requiredReads、记忆注入、compaction/裁剪策略） | **L1 单 agent 框架** | 是（P1，最小版） | 先做 token 预算与确定性裁剪；记忆卡/必读清单按 Chorus 需要再加。 |
| 工具策略（风险分级、审批、副作用分类、detached 生命周期、set_watcher 上限） | **L1/L0 边界** | 是（P1） | 执行强制在 L0；审批/风险策略可在 L1；沙箱实现作为宿主 capability seam 后置。 |
| 可执行 Workflow/验收（WorkflowDefinition/WorkflowRun） | **L1 单 agent 框架** | 否（可后置） | 与 TurnState 隔离；若“可用底座”只要求单轮/多轮对话与工具，可暂不做。 |
| 可观测投影/UI、审计导出 | **L1/L4** | 否（P2） | 先把事件流做对；UI 只读投影后置。 |
| MessageBus / 多 agent 通信加固 | **L2/L3（Protocol/Channel/Team）** | 否（P2/冻结） | 当前是单进程实验；先稳定单 agent 会话/事件，再按 Protocol/Channel 重建。 |
| Cordis all-plugin、profile/bundle/patch、service 注入 | **DSH 宿主平台** | 否（P3） | DSH 文档的宿主架构；exp2 不需要复制。 |
| preset registry / YAML / Creator mode / plugin manager / UI 编辑面 | **DSH 宿主/产品层** | 否（P3） | DSH 文档明确没有 preset 写回 API/GUI；这是 DSH 宿主问题，不是 exp2 生命壳问题。 |
| capability seam provider 生态（fs/subprocess/sandbox 远程化） | **DSH 宿主平台** | 否（P3） | 需要时用小型 adapter 接入；不必先造插件平台。 |
| Team / Subagent / Workflow / Ralph | **DSH 产品层（单 agent 核心外）** | 否（P3） | 多 agent 编排不是单 agent 底座前置；Chorus 侧另有 L2/L3 规划。 |
| goal / plan mode | **DSH 策略/宿主层** | 否（P3） | 属外层策略/协作状态；不要塞进五状态 Kernel。 |
| Skill catalog/provider、Guard 插件 | **DSH 能力/宿主层** | 否（P2/P3） | 可借鉴契约；exp2 单 agent 底座可先不做。 |
| UI slots/panels、TeamSpec/roster/task board | **DSH 产品/UI 层** | 否（P3） | 与生命壳无关。 |
| session 格式迁移链/checkpoint 全套 | **DSH 持久化宿主层** | 否（P3） | exp2 先做最小 journal/resume；迁移链可后置。 |
| Chorus 契约/角色/记忆卡/dispatch audit | **Chorus 本地机制** | 否（不在 exp2） | 不是 DSH 单 agent 核心，也不是 exp2 生命壳职责。 |

**判断【推测】：** 很多看起来像“exp2 缺 DSH 能力”的项目，实际是 L1/L2/L3/宿主层能力。把它们塞进 Kernel 会让生命壳重新变成“大泥球”；正确做法是让 L0 只负责 turn 执行与适配契约，把定义/会话/策略/编排放在上层。反过来，L0 自身的正确性、取消、工具执行边界、事实记录必须先补齐，否则上层无法可靠建立在它之上。

---

## 6. 把 exp2 做成“可用单 agent 底座”的差距清单与优先级

> 优先级定义：**P0** = 不修就不能称为可用底座（正确性/不变量/安全边界）；**P1** = 可用底座的最小完整能力（持久化、定义、上下文、观测、测试）；**P2** = 单 agent 框架增强或可选能力；**P3** = DSH 宿主/多 agent/产品层，不作为 exp2 单 agent 底座前置。  
> 所有差距均基于 5ef202a 代码【代码已确认】；与 DSH 对照处标【文档转述】；优先级判断为【推测】。

### 6.1 P0：先让生命壳“可证正确”

| ID | 差距 | 证据 | 建议动作 | 验收口径 |
|---|---|---|---|---|
| P0-1 | **CI 正文/来源未进入上下文**；外部输入只触发不携带载荷；`seed.user`/`AgentSession.commitUser` 隐式补内容 | `fsm.ts` `onPending/onRequest`；`agent-spec.ts` `buildAgentParts`；`communication.ts` `runNextTurn` | 建立单一准入 adapter：CI → 带 `id/source/ts` 的 user 消息（或明确契约）→ 入队触发；去掉“预先把正文塞进 seed”的隐式约定；trace 记录来源与内容摘要 | 不经 seed 预置的外部 CI 也能进入模型请求且只出现一次；trace 可还原输入来源 |
| P0-2 | **正常工具路径 TCRR 重复入队**（`onLate` 与 done 分支各 push 一次）；`drainHigh` 把重复项一起丢掉，队列计数/回放失真 | `call.ts` `runToolsWithWatcher` + `executeToolTurn`；`scheduler.ts` `pushTcrr` | 只保留一条 TCRR 入队路径；按 `tool_call_id` 幂等去重；队列/上下文写入统一事务 | 每个工具调用恰好一条 TCRR；正常/迟到/重复投递均不产生双份上下文或双份队列项 |
| P0-3 | **错误通道不统一**：WAIT 内 ERR 被当 stale 丢弃；工具异常可 reject `Kernel.run()`；模型错误走 Promise 而非 ERR；`run()` 异常路径不写 `trace.end` | `fsm.ts` `onWait/run/onCall`；`call.ts` `runToolsWithWatcher`；`tools.ts` `resolveOperand` | 统一错误归一：模型/传输/工具/协议错误都转成明确结果（tool outcome 或 ERR）；WAIT 处理 ERR；`Kernel.run()` 顶层捕获并落终态 trace；禁止未处理 rejection | 模型错误、工具抛错、超时、残缺 JSON 都能得到确定终态与完整 trace；无崩溃/无静默丢事件 |
| P0-4 | **打断/重试不取消旧请求，且监听器泄漏**：`AbortController` 局部变量、离开 WAIT 只清 timer；旧 inflight 继续跑；`race()` 每次新建 `waitHigh`，响应先胜时 waiter 累积 | `fsm.ts` `onRequest/move/race`；`scheduler.ts` `waitHigh/notifyHigh` | 引入 requestId/epoch；Kernel/session 持有当前 AbortController；probe/retry/close 时 abort 旧请求；清理/复用 waiter；旧响应按 epoch 丢弃 | probe/retry/close 后旧请求被取消；迟到响应不能回写；连续多轮响应后 `highWaiters` 不增长 |
| P0-5 | **工具执行边界不成立**：`schemasFor` 只控制可见 schema，`ToolsRouter` 执行不校验允许列表；`Promise.all` 全并发；watcher 批次级而非按调用；工具异常未转结果 | `tools.ts` `ToolsRouter.invoke/run`；`call.ts` `runToolsWithWatcher/executeToolTurn` | 执行层接收 allowed 工具集合，未授权直接拒绝；每调用独立 timeout/AbortController；所有异常转 `ToolOutcome`/ERR；显式并发安全分类（默认串行）；按调用结算 watcher；结果按模型顺序回填 | 调未授权工具被拒；慢调用不连坐快调用；工具抛错不击穿 run；并发/顺序有测试 |
| P0-6 | **trace 不能唯一回放/关联**：`seq` 跨进程重置但追加同文件；无 run/session/turn/step/request/call ID；`.raw` 每次清空；覆盖不全 | `trace.ts` `Trace`；`main.ts` `clearRaw`；既有 `traces/happy.jsonl` 重复 seq | 引入 runId/sessionId/turnId/stepId/requestId/toolCallId；每次运行独立目录或单调序号；trace schema 版本；所有 transition/probe/bark/err/队列事件必写；`.raw` 按 run 隔离 | 同一文件无序号冲突；可从 trace 还原一次运行的输入/状态转移/工具/错误；回放测试通过 |
| P0-7 | **跨回合状态不连续**：`AgentSession` 每回合新建 Kernel，`pendingLate/barkAttempts/retries/round/totals/activeToolCalls` 等随旧 Kernel 丢失；上一回合迟到 TCRR 在新回合被当 stale | `communication.ts` `executeTurn`；`fsm.ts` Kernel 字段与 `pendingLate` | 把 session 级状态从 Kernel 上移（或让 Kernel 跨回合复用但显式 reset turn 局部字段）；定义 turn 结束/关闭时未决工具与迟到结果的处理（等待/隔离/取消并 trace） | 跨回合 totals/rounds 连续；迟到结果按契约被处理或显式隔离，不静默丢；关闭时 drain/cancel |
| P0-8 | **测试入口不可失败**：`main.ts` 的 interleave/delivery 只 `console.log` PASS/FAIL，不抛错/不退出非零；无 P0 不变量测试 | `main.ts` 场景函数；`report.md` | 把断言改为测试框架/`node:assert`，失败退出非零；为 P0-1..P0-7 建不变量测试；脚本化模型扩展故障注入（延迟、乱序、抛错、重复投递） | 测试命令失败即非零退出；覆盖 P0 不变量；可重复运行不依赖真实 API |

### 6.2 P1：可用底座的最小完整能力

| ID | 差距 | 证据 | 建议动作 | 验收口径 |
|---|---|---|---|---|
| P1-1 | **无 durable 会话事实与恢复**：上下文只在内存；无 sessionId/resume；refresh/rollback 改写/截断历史；trace 非事实源 | `context.ts`；`fsm.ts` `onRequest/onProcess`；`communication.ts`；DSH 文档 session log【文档转述】 | 增加 append-only session journal（事件或消息+元数据）与 sessionId；从日志重建上下文；resume；`fresh` 追加事件、`refresh` 追加更新事件由投影生效、`rollback` 记录中止/事务语义 | 进程重启可 resume；日志可重建模型上下文；refresh/rollback 可审计；不依赖内存态 |
| P1-2 | **无上下文预算/压缩/来源策略**：只有全量 `messages[]` 浅拷贝；无 token 预算/裁剪/compaction；无 requiredReads/记忆注入 | `context.ts`；`fsm.ts` `onRequest`；DSH 文档 compaction/durable 注入【文档转述】 | 记录每次请求 token 计量；设 max context 与确定性裁剪/压缩策略；注入带 provenance；为 requiredReads/记忆卡留 adapter | 超预算行为确定可测；压缩/裁剪有事件记录；不静默丢关键上下文 |
| P1-3 | **AgentSpec 不是定义层**：`role/duty` 未使用；`seed.system` 才是真 prompt；无版本/校验/创建时绑定；改 spec 即改对象 | `agent-spec.ts`；`fsm.ts`；`communication.ts`；DSH 文档 preset/model 创建时固定【文档转述】 | 定义最小 `AgentDefinition`：agentId、persona/system、工具绑定（执行强制）、模型、limits、版本/hash；校验未知工具/模型 fail-closed；改定义产生新版本/新 session，不热改活 session | 定义 hash 写入 session；未知工具启动即失败；改定义不影响已运行 session；`role/duty` 要么进入 prompt/元数据要么删除 |
| P1-4 | **工具策略/生命周期缺失**：无审批/风险/副作用分类；detached 工具无取消/清理；`set_watcher` 无上下界；无通用脱敏 | `tools.ts` `DELIVERY`；`call.ts` detached 分支；`model.ts` 无 redaction；DSH 文档 tool filter/restriction【文档转述】 | 给工具加风险/副作用元数据与审批钩子；detached 工具登记并在 close 时 cancel/drain；`set_watcher` 设上下界；trace/日志统一脱敏；为沙箱留 capability seam | close 时无悬挂 detached 任务；高风险工具需审批；watcher 不可无限；trace 无密钥 |
| P1-5 | **观测/投影不足**：trace 只有 console/JSONL；无 durable vs live 事件区分；无投影/审计导出 | `trace.ts`；`types.ts` `FrontendSink`；DSH 文档事件三分/projection【文档转述】 | 定义结构化事件（至少区分 durable session facts 与 live/debug trace）；提供投影/查询/导出接口；trace 与 session journal 关联 | 能从事件重建当前会话/状态摘要；durable 事件可 replay；UI 可只读投影（不强制本轮实现 UI） |
| P1-6 | **多回合 session 生命周期不完整**：只有 `busy`/`turns`；无 close/dispose/取消/错误恢复；inbox 无上限；消息只回合边界接收 | `communication.ts` `AgentSession`；DSH 文档 Team 消息 step 边界/冷恢复【文档转述】 | 定义 session 生命周期：open/run/close/dispose、错误恢复、inbox 上限/背压、close 时 drain/cancel；明确消息准入边界（回合或 step，先选一个契约） | 并发 run 被拒；close 后可重开/不可用；错误不卡死 busy；inbox 有界；行为有测试 |
| P1-7 | **测试矩阵/回放/golden 不足**：场景少、无 golden trace、无 replay 验证、无 CI | `main.ts`；`multi-agent-demo.ts`；`report.md` | 在 P0-8 基础上增加：脚本化乱序/重复/迟到/断网/取消矩阵；trace golden/replay 对比；`multi-agent-demo` 纳入测试；CI 可跑（不依赖真实 key） | 关键不变量有回归测试；golden/replay 稳定；CI 可重复通过 |

### 6.3 P2：单 agent 框架增强 / 可选

| ID | 差距 | 建议 | 优先级理由 |
|---|---|---|---|
| P2-1 | 可执行 Workflow/验收（WorkflowDefinition/WorkflowRun） | 若需要任务级验收，另建慢时钟 FSM，与 TurnState 隔离；旧 run 钉旧定义；不把验收塞进 `PROCESS` | 单 agent 对话/工具底座可先不做；Chorus 文档已强调双 FSM 隔离 |
| P2-2 | 记忆/必读/Skill/上下文注入管线 | 以 adapter 形式接入 L1；记忆卡内容/注入策略分离；Skill 按需加载 | 不是生命壳职责；按 Chorus 需求后置 |
| P2-3 | 模型适配增强（流式、finish 保真、退避、provider 配置） | 保留 `ModelClient` seam；先补错误/取消正确性；流式/多 provider 按需 | 非流式已能验证主流程；流式是体验/性能增强 |
| P2-4 | MessageBus / 多 agent 通信加固或冻结 | 要么标 experimental 并冻结扩展；要么按 L2 Protocol/Channel 重建：持久 inbox、ACL、去重、背压、step 边界、冷恢复；不直接写 context | 当前不是单 agent 底座前置；直接 `commitUser` 会绕过准入契约 |

### 6.4 P3：DSH 宿主/产品层，不作为 exp2 单 agent 底座前置

| ID | 项目 | 处理建议 |
|---|---|---|
| P3-1 | Cordis all-plugin、profile/bundle/patch、service 注入 | 不复制；exp2 用小型 registry/seam 即可 |
| P3-2 | preset registry / YAML / Creator mode / plugin manager / UI 编辑面 | DSH 宿主问题；exp2 只需最小定义 + 版本化 |
| P3-3 | capability seam provider 生态（fs/subprocess/sandbox 远程化） | 需要时接一个 adapter；不先造平台 |
| P3-4 | Team / Subagent / Workflow / Ralph | 单 agent 核心外；Chorus L2/L3 另行规划 |
| P3-5 | goal / plan mode | 外层策略/协作状态；不进五状态 Kernel |
| P3-6 | Skill catalog/provider、Guard 插件 | 可借鉴契约；exp2 底座可后置 |
| P3-7 | UI slots/panels、TeamSpec/roster/task board | 产品层；与生命壳无关 |
| P3-8 | session 格式迁移链/checkpoint 全套 | 先做最小 journal/resume；迁移链后置 |

### 6.5 建议推进顺序（里程碑）

1. **M0 生命壳可证正确（P0-1..P0-8）**：先修 CI 注入、TCRR 幂等、错误通道、取消/epoch、工具执行边界、trace 关联、跨回合状态，并把断言变成可失败测试。  
2. **M1 可恢复单 agent 会话（P1-1、P1-2、P1-3、P1-6）**：session journal/resume、上下文预算/来源、最小定义层、session 生命周期。  
3. **M2 可安全接工具与可观测（P1-4、P1-5、P1-7）**：工具策略/生命周期、事件/投影/审计导出、测试矩阵/golden/CI。  
4. **M3 可选 L1/多 agent（P2）**：Workflow/验收、记忆/Skill、模型增强、MessageBus 重建或冻结。  
5. **不做 P3**：除非目标从“单 agent 底座”升级为“自建宿主平台”，否则不复制 DSH 的插件/团队/工作流/UI 体系。

---

## 7. 对 Chorus 自研 harness 的含义

1. **先把层级说清楚，再谈能力。** Chorus 现有文档已经把 L0 harness / L0.5 事件分类 / L1 单 agent 框架 / L2 Protocol/Channel / L3 Team / L4 UI 分开（`living-shell-layer-model.md`、`harness-state-machine-mapping.md`）。exp2 目前是 L0 雏形 + 最小装配；`MessageBus`/`AgentSession` 是 L2 种子。自研 harness 若把 L1/L2/L3 的需求塞进 Kernel，会重演“状态是展示出来的、不是执行出来的”问题。**【文档转述】+【推测】**
2. **把 DSH 文档当“不变量/契约参考”，不要当“功能清单蓝图”。** 可借鉴的原则包括：模型可见即已记录；定义/模型在创建时绑定，改定义影响新 session；工具过滤必须在执行层生效；显式并发安全才并行；失败也记 missing tool result；session 事实 append-only、可 replay/projection；事件分 durable/live/capability。它们来自 DSH 文档转述，不是 exp2 已具备能力。**【文档转述】+【推测】**
3. **Kernel 保持薄，事实源放在 session。** 生命壳只拥有 turn-level 状态、队列、探针/watcher、适配器契约；不要把 Workflow、Team、记忆卡、UI、插件系统放进 `Kernel`。exp2 当前最需要的是“把 session 级状态从 Kernel 上移 + durable session journal”，而不是加更多状态或功能。**【推测】**
4. **先选路线：复用 DSH 宿主还是自建 L0/L1。**
   - Chorus 当前 `DshRuntime` 是薄适配：单轮 prompt、sessionId resume/fallback、events/notifications 计数、只读权限环境；没有消费 DSH 的工具、结构化上下文注入/压缩、goal/plan/skill、Team/Subagent/Workflow。**【代码已确认】**
   - 若 Chorus 继续以 DSH 为宿主，应把 DSH 已提供的 session log/preset/tools 能力用起来，避免在 Chorus/exp2 重复造；Chorus 侧重点应是自身契约、编排与适配。若走“自研 harness”，exp2 就是 L0 种子，按 §6 的 P0/P1 补最小能力即可，不必复制 DSH 宿主特性。两条路线不能同时半做，否则会出现两套事实源/两套工具边界。**【推测】**
5. **L12 文件粒度约束要提前考虑。** 5ef202a 的 `fsm.ts` 297 行、`main.ts` 270 行、`tools.ts` 220 行、`communication.ts` 171 行，已接近或触及 300 行上限。后续补 P0/P1 时，继续往 `fsm.ts`/`main.ts` 堆会违反 L12；应拆成职责文件夹（如 session/journal、tools/execution、trace/event）并配 README 五段语料，而不是靠单文件膨胀。**【代码已确认】+【推测】**
6. **对 Chorus 的验收含义。** 如果未来把 exp2 作为自研 harness 候选，验收不应只看“happy path 能跑/6 场景通过”，而应看：P0 不变量测试是否可失败、取消/迟到/重复/异常是否可证、trace 是否可回放、session 是否可恢复、工具 allowlist 是否执行层强制、定义变更是否走新 session。DSH 的文档级能力不能作为 Chorus 已具备能力的证据；exp2 的历史 runs/traces 也不能替代复跑验收。**【推测】**

---

## 8. 证据索引与未复核项

### 8.1 主要证据索引

| 结论/事实 | 证据 |
|---|---|
| exp2 5 状态、REQUEST 两相、WAIT 竞速、CALL/PROCESS | `Experiments/exp2/script/fsm.ts`（5ef202a）【代码已确认】 |
| 两分区队列、waitHigh/consumeHigh/drainHigh | `Experiments/exp2/script/scheduler.ts`（5ef202a）【代码已确认】 |
| 正常路径 TCRR 重复、批次 watcher、detached ignore、timeout 占位 | `Experiments/exp2/script/call.ts`（5ef202a）【代码已确认】 |
| 可变上下文、rollback、replaceToolResult | `Experiments/exp2/script/context.ts`（5ef202a）【代码已确认】 |
| 全局 SCHEMAS/DELIVERY、ToolsRouter、register、schemasFor 不限制执行 | `Experiments/exp2/script/tools.ts`（5ef202a）【代码已确认】 |
| ModelClient、Real/Scripted、错误分类、finish 归一 | `Experiments/exp2/script/model.ts`（5ef202a）【代码已确认】 |
| AgentSpec 字段、装配函数、role/duty 未使用 | `Experiments/exp2/script/agent-spec.ts`（5ef202a）【代码已确认】 |
| MessageBus、AgentSession 回合边界、每回合新 Kernel | `Experiments/exp2/script/communication.ts`（5ef202a）【代码已确认】 |
| 离线多 agent demo 断言 | `Experiments/exp2/script/multi-agent-demo.ts`（5ef202a）【代码已确认】 |
| 6 场景入口、EXP2_OUT_DIR、clearRaw、console 断言 | `Experiments/exp2/script/main.ts`（5ef202a）【代码已确认】 |
| trace seq 重置、append 同文件 | `Experiments/exp2/script/trace.ts`（5ef202a）；`Experiments/exp2/traces/happy.jsonl` 既有数据【代码已确认】 |
| DSH 平台/个人/团队概念、turn/step/round、preset/session、上下文/工具、事件、DSH 未提供项 | `docs/research/agent-framework/dsh-harness-concepts.md` §0–§8【文档转述】 |
| DSH 插件扩展点 C1–C10、model-visible means logged、agent loop 可替换 | `docs/refs/dsh-capability-notes.md`【文档转述】 |
| DSH 无正式个人工作流 FSM、harness 作为 P0、双 FSM 隔离、CI/TCRR/ERR 与队列项分流 | `docs/research/agent-framework/harness-state-machine-mapping.md`；`docs/research/agent-framework/living-shell-layer-model.md`；`docs/research/agent-framework/editable-mvp-spec.md` §2.6【文档转述】 |
| 单 agent 五类单元、generation、定义/运行态/历史/apply | `docs/research/agent-framework/agent-framework-mvp-design.md`【文档转述】 |
| Chorus 个人框架缺口 G1–G14 | `docs/research/agent-framework/chorus-framework-gap.md`【文档转述】 |
| Chorus DshRuntime 薄适配、sessionId resume、只读环境 | `src/runtime/session/dsh-runtime.ts`；`src/runtime/session/lead-session.ts`【代码已确认】 |
| 共享 HTML 既有对照与缺口 | 共享盘 `.../exp2-dsh-audit/v3.1/harness状态机MVP.html`【文档转述/输入】 |

### 8.2 未复核项与限制

- **未运行 exp2**：没有密钥文件，且运行会改写 `.raw/`、`traces/`、`runs.jsonl`；本报告不宣称复跑通过，只做静态代码分析 + 既有数据只读查看。
- **未复核 DSH 源码/运行**：工作区没有 `.refs/dsh`；DSH 事实全部来自仓库文档转述（外部 checkout `9fb030ad35` / `39163dd`），版本可能落后或领先用户当前运行环境。
- **当前 checkout 与 5ef202a 不一致**：本报告按用户指定以 `trae/agent-148b5606424185cd` 的 `5ef202a` 为准；当前工作树（`trae/agent-f609fd80724a3ca7`）的 exp2 没有 `AgentSpec`/`MessageBus`/`AgentSession` 文件，且 `main.ts`/`tools.ts` 不同。若后续要在当前分支继续开发，需先明确是否 cherry-pick/移植 5ef202a 增量。
- **文档未覆盖的 DSH 维度**：错误分类/重试/取消细节、sandbox policy、测试方法、compaction 摘要是否落 session event 等，仓库文档没有逐字覆盖；本报告标为不可判定/推测，不写成 DSH 事实。
- **共享 HTML 的 DSH 六层图**：是整理者按文档章节重组的分析框架，不是 DSH 官方统一框架图；本报告只把它当输入，不把它当 DSH 事实。
- **未修改范围确认**：本报告只新增 `Experiments/exp2/analysis/life-shell-vs-dsh.md`；未改 `src/`、`tests/`、`dist/`、exp2 源码与历史实验数据；未新增第二份 HTML。
