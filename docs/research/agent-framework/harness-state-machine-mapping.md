# Harness 状态机映射与正式化顺序（D-288）：turn-level harness ↔ Workflow FSM ↔ Event/Queue

> **用途**：把用户《最小 Harness MVP v2》稿（五状态、CI/TCRR/ERR、节律器、状态探针、watcher）映射到 v0.4 规格、D-284 Workflow FSM、D-287 的 TaskItem/ApplyRequestItem/CommunicationItem 与 Event/Queue 分层；判断“从单 agent harness 往上堆”是否应成为正式化顺序的底层；给出 v0.5 修订章节与风险。
> **目标读者**：用户（确认方向/术语）、Lead（排期与正式化）、product-architect / team-architect（建模）、dev-implementer（后续实现者）。
> **关联文档**：[`editable-mvp-spec.md`](editable-mvp-spec.md)（v0.4）、[`agent-framework-mvp-design.md`](agent-framework-mvp-design.md)（v0.2）、[`domain-model-draft-analysis.md`](domain-model-draft-analysis.md)（T-0088）、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/harness-state-machine-mvp-user-draft.html`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/harness-state-machine-mvp-user-draft.html)（sha256 已核对：`70856AA1…F711F51`）、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/harness-mvp-user-direction-d288.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/harness-mvp-user-direction-d288.md)、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/queue-item-explanation-d287.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/queue-item-explanation-d287.md)、[`../../../todo/decisions.md`](../../../todo/decisions.md) D-215 / D-221 / D-278–D-288。
> **状态**：映射分析 v1（2026-12-01，agent-framework-mentor，T-0089）；只分析、不实现、不正式化；未改产品代码/测试/todo/decisions/任务状态/索引。control 通信仍 **BLOCKED**，本文不定义其语义。

## 0. 一句话结论

**应把“单 agent harness”作为正式化顺序的运行时底层，但不能只堆 harness。** 正确顺序是：

```text
L0 Harness（turn-level 执行底座）
L0.5 Domain Event / Queue Taxonomy（跨层事实与队列项分类）
L1 单 agent 框架（RoleSpec / PersonalFramework / Agent / Workflow FSM）
L2 Protocol / Channel（先 message；control BLOCKED）
L3 Team（members/roles/channels/tasks/protocols；架构图投影）
L4 UI 视图（只读）
```

v0.4 目前从“团队架构图/个人视图/editagent”写起，是**自上而下**的；v0.5 应补上 L0/L0.5，并把现有内容重新挂到“harness → agent → protocol/channel → team → UI”的依赖链上。

两个 FSM 必须分开：

- **Harness FSM（turn-level）**：PENDING/REQUEST/WAIT/CALL/PROCESS；管一次模型请求/响应/工具循环。
- **Workflow FSM（task-level，D-284）**：idle/context_loading/executing/awaiting_result/acceptance/completed；管“一项工作怎么完成”。

两者是**嵌套/协作**，不是同一个状态机；合并会同时破坏执行语义和业务验收。

## 1. 是否应把 harness 作为正式化顺序的底层？

### 1.1 判断：是（作为运行时底座），但不是唯一底座

**理由**：

1. **实际行为发生在 turn loop**：模型请求、工具调用、上下文注入、异常/超时都在 harness 循环里发生；上层 Agent/Workflow/Team/UI 若没有 harness 语义，就只能画概念图。
2. **它能统一当前最混乱的三组关系**：
   - 通信事件 vs harness 队列事件 vs apply 队列事件；
   - Workflow FSM vs turn-level 状态；
   - scheduler/observer/watchdog 的职责。
3. **用户自己的判断是对的**：从“万物起源/单 agent”往上堆，比先堆团队/UI 更不容易造出无法执行的抽象；v0.4 的架构图/个人视图需要底层运行态才能自证。
4. **它给出可验证的最小闭环**：一个事件进入 harness → 五状态循环 → 模型/工具/上下文 → 输出；上层对象都必须能映射到这条闭环。

**但必须同时保留 L0.5 Domain Event/Queue Taxonomy**：harness 只定义“执行层怎么跑”，不定义 Task/Apply/Communication 的领域对象区别；否则会把“turn 事件”误当“agent 队列项”，重演 D-287 的混淆。

### 1.2 对 v0.4 正式化顺序的影响

v0.4 的隐含顺序是“团队架构图 + 个人视图 + editagent + Workflow FSM”，**缺少 turn-level 执行底座**。v0.5 应改为：

```text
P0  harness contract + Event/Queue taxonomy
P1  单 agent 框架（RoleSpec/PersonalFramework/Agent/Generation + Workflow FSM 嵌套契约）
P2  Protocol/Channel（message 先行；control BLOCKED）
P3  Team（成员/角色/通道/任务/协议 + 架构图投影）
P4  UI 视图（agent 页/架构图/工作流页只读）
```

> 这不是把 v0.4 作废，而是把它从“起点”改为“上层投影”：v0.4 的架构图/个人视图/FSM 仍是有效语义，只是必须在 v0.5 中明确它们建立在 harness 与 agent 框架之上。

## 2. 两个 FSM：turn-level harness vs Workflow FSM

### 2.1 定义与边界

| 维度 | Harness FSM（用户稿） | Workflow FSM（D-284） |
|---|---|---|
| 时间尺度 | 一次 turn / 一次模型请求-响应-工具循环 | 一项 Task/工作项的完整生命周期（可跨多个 turn） |
| 状态 | PENDING, REQUEST, WAIT, CALL, PROCESS | idle, context_loading, executing, awaiting_result, acceptance, completed, blocked, failed, cancelled |
| 驱动者 | Harness scheduler/event loop | Workflow engine（按 WorkflowDefinition） |
| 输入 | CI / TCRR / ERR（harness 事件队列） | Task/Workflow triggers（task.assigned、tool.result、agent.claims_done、acceptance.pass/fail 等） |
| 输出 | 模型请求、工具调用、上下文写回、trace | 状态转换、验收、返工、完成/失败 |
| 持久化 | 会话级 turn 状态/队列 | WorkflowRun（runId/revision/history） |
| 所有权 | 单 agent runtime/session | agent 个人框架生成的定义 + workflow engine |

### 2.2 嵌套关系

```text
WorkflowRun（一项工作）
  └── executing / awaiting_result 阶段
        └── Harness turn cycle #1：PENDING→REQUEST→WAIT→CALL→PROCESS→PENDING
        └── Harness turn cycle #2：PENDING→REQUEST→WAIT→...→PENDING
        └── ...
  └── acceptance（工作验收）
        └── 可能再触发一个 harness turn 来补证据/解释
  └── completed
```

- **一个 WorkflowRun 可包含多个 harness turn cycle**；一个 harness turn cycle **不能**包含多个 WorkflowRun。
- Workflow engine 在 `context_loading` 阶段准备上下文，交给 harness；harness 的 REQUEST 发送模型请求，WAIT 收响应，CALL 调工具，PROCESS 写回；turn 结束后 workflow engine 根据结果决定下一步。
- Workflow 的 `awaiting_result` **不等于** harness 的 WAIT：WAIT 是“等模型响应”；`awaiting_result` 是“等工作结果/工具结果/外部结果”，可能横跨多个 harness 状态。
- Workflow 的 `acceptance` 由 workflow engine/reviewer 判定；harness 的 PROCESS 只处理模型返回，**不判断业务验收**。
- Harness 的 ERR/超时可以作为 Workflow 异常输入（由 workflow definition 决定 retry/blocked），但 harness 不直接改 Workflow 状态。

### 2.3 命名冲突（必须解决）

- Harness 的 `PENDING` 是 **turn 终止/待命**（无活动请求，等新事件重启），不是 Workflow 的 `idle`（无活动工作）。它虽然是 UML 终态，但只是**本轮 turn 的终态**，可被新事件重启；不是进程终止。
- 建议 v0.5 显示/代码命名分离：
  - Harness：`HarnessState.PENDING` 或 `TURN_PENDING`；
  - Workflow：`WorkflowState.idle`。
- 禁止把两者都叫“待命”而不加层名前缀；UI 上若同时显示，必须标 `harness` / `workflow`。

### 2.4 协作接口（最小）

Workflow engine ↔ harness 的最小事件接口（分析建议，不实现）：

```text
workflow.engine → harness:
  turn.request { taskId, runId, contextRef, allowedTools, approvalRefs }
  turn.cancel  { turnId, reason }

harness → workflow.engine (events):
  turn.started
  turn.model.response { finishReason }
  turn.tool.requested { toolCallId }
  turn.tool.result { toolCallId, resultRef }
  turn.completed { outputRef }
  turn.failed / turn.interrupted
```

- 这些是**进程内/会话级接口事件**，不是 control 通信；control 仍 BLOCKED。
- Workflow engine 只能通过这些事件观察 harness，**不能直接改 harness 内部五状态**（保持单一驱动者）。

## 3. CI/TCRR/ERR 与 D-287 / v0.4 的分流

### 3.1 结论：底层 harness 事件 ≠ agent 队列项

| 概念 | 层级 | 是什么 | 不是 |
|---|---|---|---|
| **CI** | harness | 正文输入事件（来源不限用户：前端/程序注入/外部系统/定时任务） | 不是 TaskItem；不是通信事件 |
| **TCRR** | harness | 工具调用结果事件（按 `toolcall_id` 幂等） | 不是 TaskItem；不是 apply |
| **ERR** | harness | 模型/传输异常事件（HTTP/超时/断网/length） | 不是 TaskItem；不是通信 |
| **TaskItem** | agent queue | 团队任务工作项 | 不是 CI；不是 harness 内部事件 |
| **ApplyRequestItem** | agent queue | editagent 变更申请 | 不是 CI；不经过 harness turn |
| **CommunicationItem** | agent queue | 通信事件/控制请求投递给 agent 的队列项 | 不是 harness 内部事件；control 未定义 |

### 3.2 映射表

| 用户稿 | v0.5 归类 | 与 D-287 | 与 v0.4 | 分流规则 |
|---|---|---|---|---|
| CI | `harness.input` 事件 + harness 队列（FIFO 分区） | 不是 TaskItem/Apply/Communication | 不属于 architecture 通信边 | 由 adapter 从 TaskItem/CommunicationItem/外部输入生成；`source` 记录来源，`category=harness` |
| TCRR | `harness.tool_result` 事件 + 高优分区 | 不是 TaskItem | 可关联 `editagent`/工具结果；不是通信边 | 只进 harness 队列；`toolCallId` 幂等；可派发 `workflow.tool.result` 领域事件（causationId 关联） |
| ERR | `harness.error` 事件 + 高优分区 | 不是 TaskItem | 不是 architecture 通信边 | 只进 harness 队列；触发 harness retry/terminate；workflow 可在上层映射异常 |
| TaskItem | agent queue item（`itemKind=task`） | D-287 已定义 | Task 领域对象 | 被调度器选中后由 adapter 转成 CI（reference taskId）；Task 状态仍由任务板管 |
| ApplyRequestItem | agent queue item（`itemKind=apply`） | D-287 已定义 | apply queue（D-279） | 走 apply worker，**不进 harness turn**；不能当 CI |
| CommunicationItem | agent queue item（`itemKind=communication`） | D-287 已定义 | communication event/边缘投影 | 消息可由 adapter 转成 CI（作为模型输入）；control 未定义 |
| 模型/工具/上下文/前端/Obs | harness 外部能力 | 都不是 queue item | 对应 Tool/Context/Frontend/Obs | 只被 harness 调用；失败产生 ERR，不直接改状态 |

### 3.3 Event 分类与 stream

建议 v0.5 在 v0.4 Event/Queue 基础上增加 `category=harness`：

```jsonc
{
  "category": "harness",
  "type": "harness.input.enqueued | harness.tool_result.enqueued | harness.error.enqueued |
           harness.state.transition | harness.turn.completed | harness.tool.requested",
  "source": "harness | adapter | scheduler",
  "scope": { "agentId": "...", "sessionId": "...", "turnId": "...", "taskId": "...", "runId": "..." },
  "stream": "agent:<agentId>:harness"
}
```

- **harness stream**：turn 状态/事件；不进 agent 工作队列。
- **agent queue stream**（work/change/communication）：队列项；由 adapter 转成 harness CI。
- **workflow stream**：WorkflowRun 状态转换；消费 harness 事件，但不复用 harness 状态。
- 三个 stream 之间用 `correlationId`/`causationId` 关联，**不能合并成一个队列**。

### 3.4 反混流规则

1. TCRR/ERR 绝不进 agent 工作队列；它们只影响 harness 当前 turn。
2. TaskItem/ApplyRequestItem 绝不直接进 harness 队列；必须经 adapter 变成 CI（apply 连 CI 都不进）。
3. CommunicationItem 转 CI 时保留 `communicationEventId`；control 不得提前定义转换。
4. 同一 `toolcall_id` 的 TCRR 幂等；迟到 TCRR 必须由 watcher/队列状态隔离，不能重复处理。
5. UI 可以合并显示“待办”，但底层 `itemKind` 与 stream 必须分开。

## 4. 节律器 / 状态探针 / watcher：Chorus 的 observer/scheduler/event loop 缺口与风险

| 用户稿组件 | 职责 | Chorus 现状（可复用/缺口） | 风险 | v0.5 需要定义 |
|---|---|---|---|---|
| **节律器** | 驱动“发送下一个事件”；空闲轮询；挂起/重启 | 有运行时事件/队列，但没有显式 turn 节律器契约 | 忙等/空转、事件顺序不确定、无背压 | scheduler contract：single-writer、从高优到 CI 的顺序、空闲唤醒、公平/饥饿保护 |
| **状态探针** | 从内核回探队列，任意运行态可打断 | 缺少统一 probe API；现有 cancel/interrupt 语义分散 | 重入/竞态、丢事件、打断后状态不一致、回放断层 | probe 作为显式命令（非后门）；可中断点、幂等、审计；禁止直接改状态 |
| **watcher bark** | 工具超时快通道直回 REQUEST，不产 TCRR | 超时分散在工具/模型调用；缺统一 watcher registry | 迟到 TCRR 重复、重试风暴、trace 缺口 | watcher registry（toolCallId、默认超时、上限、retry budget、late-result quarantine） |
| **观测/trace** | 订阅状态跳转与异常，落盘回放 | 有 dispatch/event 日志，但 turn-level 状态/快路径不一定全记录 | 回放不完整、无法证明“真实执行” | 所有 transition/probe/bark/err 必写 trace；trace 与 event 分离但可关联 |
| **模型/工具/上下文/前端** | 外部能力 | 有对应模块/端点，但未按“核心外”契约统一 | 外围失败被当成状态跳转；上下文双写 | adapter 契约：只被调用、失败→ERR、无状态/幂等、写回顺序 |

**关键缺口**：

- Chorus 当前更多是“运行态展示 + 任务/事件记录”，还没有“turn-level FSM + 单写者事件循环 + 统一 probe/watchdog”的契约。
- 如果直接在上面堆 Workflow/Team/UI，会出现“状态是展示出来的，不是执行出来的”风险。
- 建议 v0.5 先补 **Harness Contract**（不是实现）：状态集合、队列分区、调度顺序、probe 命令、watcher 注册、trace 必记、错误/重试预算。

## 5. 新的分层堆叠顺序与 v0.5 修订建议

### 5.1 分层

```text
L0  Harness substrate
    session / turnId / five-state FSM / CI·TCRR·ERR queue / scheduler / probe / watcher / adapters
L0.5 Domain Event + Queue Taxonomy
    Event envelope; TaskItem / ApplyRequestItem / CommunicationItem; category/stream/scope
L1  单 agent 框架
    RoleSpec / PersonalFramework / Agent+Generation / Workflow FSM（业务）
L2  Protocol / Channel
    Protocol 规则；Channel 实例；message 先行；control BLOCKED
L3  Team
    members / roles / channels / tasks / protocols；architecture graph 投影
L4  UI 视图
    架构图 / agent 页个人视图 / 工作流页（只读）/ trace/queue 展示
```

### 5.2 v0.4 → v0.5 需要修订的章节

| v0.4 位置 | 修订建议 |
|---|---|
| 标题/用途/状态 | 升 v0.5；明确“harness → agent → protocol/channel → team → UI”的依赖顺序 |
| §0.1 已拍板 | 增加 D-287（Queue Taxonomy 部分结果）、D-288（harness 方向） |
| §0.2/0.3 约束与假设 | 增加 harness 假设：turn-level FSM 是运行时底座；D-284 Workflow FSM 与其嵌套、不合并 |
| **新增 §2.0（或 Part 0）** | **Harness 层**：五状态、CI/TCRR/ERR、节律器、状态探针、watcher、外部 adapter、Harness Contract |
| **新增 §2.6/§5.12** | **Domain Event + Queue Taxonomy**：Event envelope、三类 queue item、`category=harness/work/change/communication/workflow`、stream 分流 |
| §2 架构图 | 节点增加 `harnessState`/`turnId` 可选运行态字段；明确架构图是 team/channel 投影，不替代 harness |
| §3 个人视图 | 增加 harness runtime tab（turn 状态/队列分区/watcher）；WorkflowRun 与 harness turn 分开展示 |
| §5.11 Workflow FSM | 增加“与 Harness FSM 的嵌套契约”（本文 §2.2/§2.4）；明确 WorkflowRun 可跨多个 turn；不合并状态 |
| §6 D-215 | harness 是后端执行，不自动改工作流页 UI；D-215 UI 只读条款仍按 v0.4/D-285 保留 |
| §7 剩余问题 | 更新为 harness/FSM 嵌套/queue taxonomy 相关问题（≤3） |
| §8 冲突核对 | 增加 D-287/D-288 行 |
| 变更记录 | 追加 v0.5（D-288 harness 映射、顺序重排） |

> 注意：v0.5 是“补底层 + 重排 + 加嵌套契约”，不是推翻 v0.4 的架构图/editagent/Workflow FSM 语义。

## 6. 与 D-215 / control 的边界

- **D-215**：harness 是后端 turn-level 执行，不改变工作流页 UI 只读；D-284 的 Workflow FSM 仍按 v0.4 的有限 supersede 处理；harness 不给工作流页新增写入口。
- **control 通信**：仍 **BLOCKED**。用户稿的“状态探针打断”是 **harness 内部 turn 抢占**，不是 agent 间 control 通信；不得把 probe/watchdog 当 control 语义。control 将来仍落在 Protocol/Channel/Event 层，但本文不定义。

## 7. 最多 3 个待用户问题

| # | 问题 | 建议默认 |
|---|---|---|
| Q1 | 是否同意把“单 agent harness”作为正式化顺序的 **P0 运行时底座**，v0.4 升 v0.5 重排为 harness → 单 agent → protocol/channel → team → UI（Event/Queue taxonomy 作为 P0 并行/紧随）？ | 同意；先写 Harness Contract + Event/Queue taxonomy |
| Q2 | 是否接受两个 FSM **嵌套但不合并**：Harness FSM 管 turn-level 五状态，Workflow FSM 管 task-level；命名上用 `HarnessState.PENDING` vs `WorkflowState.idle` 隔离？ | 接受；WorkflowRun 可跨多个 harness turn |
| Q3 | 是否接受 CI/TCRR/ERR 为 **harness-only** 事件，Task/Apply/Communication 为 agent 队列项，由 adapter 将 Task/Communication 转成 CI（apply 不进 harness）？ | 接受；TCRR/ERR 不进 agent 工作队列；control 仍 BLOCKED |

> 若 Q1–Q3 接受默认，可进入 v0.5 规格修订与 Harness Contract 的正式化；仍不实现。

## 8. 不声称与边界

- 本文不是正式 ADR/schema；v0.5 修订与 Harness Contract 需另派任务。
- 不定义 control 通信语义；probe 只是 harness 内部机制，不是 control。
- 不声称用户稿已被实现或已验证；只做映射与缺口分析。
- 不改产品代码/测试/todo/decisions/任务状态/索引。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-12-01 | 首版：harness 方向判断、双 FSM 嵌套、CI/TCRR/ERR 映射、scheduler/probe/watcher 缺口、新分层顺序与 v0.5 修订建议、Q1–Q3 | agent-framework-mentor（T-0089） |
