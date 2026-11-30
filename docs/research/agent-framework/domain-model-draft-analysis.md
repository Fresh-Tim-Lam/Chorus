# 用户 MVP 领域模型草案分析（D-286）：对照 v0.4、层级与事件/队列边界

> **用途**：对照 `editable-mvp-spec.md` v0.4 与单 agent 设计 v0.2，逐项校验 D-286 用户草案（tools / 事件与任务队列 / 角色规范 / agent / 通信协议与管道 / team / 通信事件），给出对象层级关系、Event 与三类队列的区分、需正式化对象清单，以及用户可读的结论与下一步 ADR/schema 建议。**不定义 control 通信语义**（D-282 仍 BLOCKED）。
> **目标读者**：用户（校正领域模型）、Lead（排期与正式化）、product-architect / team-architect（建模）、dev-implementer（后续实现者）。
> **关联文档**：[`editable-mvp-spec.md`](editable-mvp-spec.md)（v0.4）、[`agent-framework-mvp-design.md`](agent-framework-mvp-design.md)（v0.2）、[`chorus-framework-gap.md`](chorus-framework-gap.md)、[`dsh-harness-concepts.md`](dsh-harness-concepts.md)、[`../../../todo/decisions.md`](../../../todo/decisions.md) D-215 / D-221 / D-230 / D-278 / D-279 / D-280 / D-281 / D-282 / D-283 / D-284 / D-285 / D-286、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/domain-model-draft-d286.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/domain-model-draft-d286.md)。
> **状态**：分析 v1（2026-11-30，agent-framework-mentor，T-0088）；**只分析、不实现、不正式化**；未改产品代码/测试/todo/decisions/任务状态/索引。control 通信仍 **BLOCKED**，本文不定义其动作/生命周期/字段。

## 0. 一句话结论

你的草案**大方向正确**：tools 是能力砖块；agent 由定义构成；通信对 agent 是事件；通信有类型；协议规定通信的建立/进行/结束；协议有实现和文档；team 的通信结构由协议注册出来。

需要收紧的是**对象层级与“事件”的用法**：

1. **RoleSpec 不是 agent**：RoleSpec 是模板，PersonalFramework 是实例定义，Agent 是“身份 + generation + session”的运行实例。
2. **Event 不是 Task / ApplyChange / Communication 本身**：Event 是事实信封；Task、ApplyChange、Communication 是不同领域对象；agent 队列是**带类型的队列项**（task / apply / communication），不是“所有东西都是 Event”。
3. **Team 不只是 agent + channel**：Team = 成员 + 角色 + 通道 + 任务（+ 协议）；架构图是这些语义的**投影**，不是另一个 team 对象。
4. **Channel 是对象，Edge 是投影**：Protocol（规则）→ Channel（注册实例）→ CommunicationEvent（一次通信）→ Architecture Edge（投影）。
5. **control 通信仍 BLOCKED**：它将来会落在 Protocol/Channel/Event 这三层，但动作、字段、生命周期均未定义；本文不补。

下一步建议先写 **「Domain Event 信封 + Agent Queue 类型」ADR/schema**，再写 Protocol/Channel（只做 message，control 保持 BLOCKED），最后收 RoleSpec/Team schema。

## 1. 草案原话拆解

| # | 用户原话（摘要） | 命题 |
|---|---|---|
| P1 | 首先有 tools | tools 是基础能力砖块 |
| P2 | 事件/任务在 agent 队列排队等待处理 | agent 有一个队列，装“事件/任务” |
| P3 | agent 自身“角色规范” | 每个 agent 有角色规范 |
| P4 | 构成 agent 后 | agent 由若干部件构成 |
| P5 | 通过通信协议注册的通信管道组织成 team 架构 | protocol → channel → team |
| P6 | 通信对 agent 来说是事件 | 通信表现为事件 |
| P7 | 通信有不同类型；协议规定建立/进行/结束 | 通信类型化，协议管生命周期 |
| P8 | 封装好的程序 + 对应协议文档 | 协议有实现 + 文档 |

## 2. 对照 v0.4：一致 / 缺口 / 冲突 / 需正式化

| # | 草案命题 | v0.4 对应 | 判定 | 说明 / 需要行动 |
|---|---|---|---|---|
| P1 | tools | `ToolDefinition` + per-agent `toolIds` + 审批/风险（§4） | **一致 + 缺口** | tools 本身对；但“tools 属于 agent/role”不准确：ToolDefinition 独立注册，Agent 通过 ToolBinding 引用；需把 **ToolBinding** 从 Tool 中拆出并正式化 |
| P2 | 事件/任务在 agent 队列排队 | Task（团队任务板）、ApplyChange 队列（D-279）、WorkflowRun（§5.11）、通信事件 | **冲突 + 需正式化** | “事件/任务”不是同一对象；agent 队列应建模为**带类型队列项**：TaskItem / ApplyRequestItem / CommunicationItem；Event 是事实，不是队列项本身 |
| P3 | agent 自身角色规范 | RoleSpec/角色规范 + 个人框架五类单元 | **缺口** | RoleSpec 是**模板**；PersonalFrameworkDefinition 是**实例定义**；Agent 是**运行实例**。三者不能合成一个“角色规范” |
| P4 | 构成 agent | Agent = 稳定身份 + generation + 定义 + session + 历史（v0.2） | **一致 + 缺口** | 草案有“构成”但缺 generation/session/历史；需明确“同一身份、新 generation” |
| P5 | protocol → channel → team | architecture graph 节点/边 + 永久通信设定 + optional protocol registry | **缺口 + 需正式化** | v0.4 有“边”与“通信设定”，但没有一等对象 `Protocol` / `Channel`；且 team ≠ agent+channel（还有成员/角色/任务） |
| P6 | 通信对 agent 是事件 | architecture communication events + edge projection | **一致 + 需正式化** | 通信是事件；但 event 是事实，edge 是投影；Channel 是对象，不能只有 edge |
| P7 | 通信有类型；协议规定建立/进行/结束 | message/control 两类 edge，open/close 事件；protocol registry 可选 | **部分一致 + 缺口** | 类型/生命周期方向对；缺 `Protocol` 对象与“建立/进行/结束”的显式契约；**control 语义仍 BLOCKED**，只能定义其所属层，不定义行为 |
| P8 | 封装程序 + 协议文档 | DSH protocol registry（`team-protocols/v1`）；Chorus `team/protocols.json` 缺失 | **缺口** | 需正式化：protocol id/version/owner/enforcement/source doc/implementation ref；文档与实现必须绑定，不能只有口头“封装好了” |
| P9 | （草案未提）WorkflowRun | v0.4 §5.11 可执行 Workflow FSM | **缺口** | 草案缺“工作执行实例”；Task 是“要做什么”，WorkflowRun 是“正在怎么执行” |
| P10 | （草案未提）ApplyChange | v0.4 apply/propose/approve/rollback | **缺口** | 草案缺“改定义”的变更对象；ApplyChange ≠ Task ≠ Event |

> 结论：草案在“能力/通信/team”的直觉上是对的；主要问题不是方向，而是**把对象类型压扁了**（role=agent、event=task=queue item、team=agents+channels、channel=edge）。

## 3. 对象层级与关系

### 3.1 分层

```text
L0 事实层：   Event（不可变事实信封，所有对象生命周期都写事件）
L1 能力层：   ToolDefinition ── ToolBinding ──> Agent
L2 定义/模板： RoleSpec、Protocol、WorkflowDefinition、PersonalFrameworkDefinition
L3 实例层：   Agent（identity + generation）、Team（组织/scope）、Channel（协议绑定实例）
L4 工作/变更： Task（工作项） → WorkflowRun（执行实例）；ApplyChange（定义变更）
L5 投影层：   Agent Queue（带类型队列项）、Architecture Graph（节点/边）、个人视图、任务板
```

> 不是“Event 在最上面统管一切”，而是 Event 在底部记录事实；L1–L4 是对象，L5 是投影。这个顺序能避免“所有东西都是事件”的混流。

### 3.2 对象表

| 对象 | 层 | 身份 | 生命周期 | 关系 |
|---|---|---|---|---|
| **ToolDefinition** | 能力 | `toolId` + version | 注册 → active → deprecated | 被 ToolBinding 引用；不隶属于角色 |
| **ToolBinding** | 能力关联 | `agentId + toolId` | active / revoked / unknown | Agent ↔ ToolDefinition；含审批与风险 |
| **Event** | 事实 | `eventId` + `seq` | append-only | 所有对象生命周期都产生；不是队列项 |
| **Task** | 工作 | `taskId` + revision | created → ready → claimed → in_progress → completed / failed / cancelled | 属于 Team；owner=Agent；一次执行对应一个 WorkflowRun |
| **RoleSpec** | 模板 | `roleId` + version | draft → active → deprecated | 被 Agent 引用；不是实例；可提供默认 tools/必读/验收模板 |
| **Agent** | 实例 | `agentId` + `generation` | provisioning → active / failed → retired | 属于 Team；组合 PersonalFrameworkDefinition；拥有多个 WorkflowRun；接收队列项 |
| **Protocol** | 定义 | `protocolId` + version | draft → active → deprecated | 定义通信类型/建立进行结束规则/文档/实现；被 Channel 引用 |
| **Channel** | 实例 | `channelId` | establishing → open → closed | 引用 Protocol；绑定 participants；承载 CommunicationEvent |
| **Team** | 组织/scope | `teamId` | active → archived | 包含 members/roles/channels/tasks；架构图是投影 |
| **WorkflowRun** | 工作执行 | `runId` + revision | running → completed / failed / blocked / cancelled | 属于 Agent generation + Task；按 WorkflowDefinition 状态机推进 |
| **ApplyChange** | 定义变更 | `changeId` + revision | proposed → approved → queued → applied / failed / rolled_back | target=Agent/Team；可由 ApplyRequestItem 进入 agent 队列 |
| **AgentQueueItem** | 投影/队列项 | `itemId` | queued → ready → processing → done / failed / cancelled | 引用 Task / ApplyChange / CommunicationEvent 之一；不是 Event |
| **ArchitectureGraph** | 投影 | `graphRevision` | 随事件增量更新 | 由 Team/Agent/Channel/CommunicationEvent 投影出节点/边 |

### 3.3 关系图

```text
RoleSpec ──(template)──> Agent ──(composition)──> PersonalFrameworkDefinition
                          │  │
             ToolBinding ─┘  └─> WorkflowRun ──(executes)──> Task
                          │
                          ├─> ApplyChange（改定义）
                          │
Team ──(membership)──> Agent
  │
  ├─(roles)──> RoleSpec
  ├─(channels)──> Channel ──(protocol)──> Protocol
  │                    │
  │                    └─(communication events)──> CommunicationEvent
  └─(tasks)──> Task

Event: 所有对象的状态变化都追加 Event；队列/图/视图都是 Event 的投影
```

## 4. 关键问题：通信事件 vs 任务队列事件 vs apply 队列事件

### 4.1 结论

**不是同一个概念，但可以共用一个 Event 信封。**

- **Event**：不可变事实（发生了什么）。统一信封，分类/分流。
- **Task**：工作项对象（要做什么），有 owner/status/evidence；它的生命周期变化产生 work 事件。
- **ApplyChange**：定义变更对象（改什么），有 propose/approve/apply/rollback；它的生命周期变化产生 change 事件。
- **CommunicationEvent**：一次通信的事实（message/control），有 channel/correlation；产生 communication 事件。

所以：**“通信对 agent 是事件”正确；但“任务/apply 也是事件”不准确**——它们是对象，事件是它们的事实记录。Agent 队列里放的是**带类型的队列项**，不是裸 Event。

### 4.2 统一 Event 信封 + 分类分流

```jsonc
{
  "eventId": "evt-...",
  "ts": "RFC3339",
  "seq": 12345,
  "category": "communication | work | workflow | change | lifecycle",
  "type": "communication.message.sent | task.assigned | workflow.transition | apply.queued | agent.generation.started",
  "source": "agent | system | apply-worker | fsm-engine | protocol",
  "actorRef": { "kind": "agent|system|worker", "id": "..." },
  "scope": {
    "teamId": "development|null",
    "agentId": "dev-implementer|null",
    "channelId": "chan-7|null",
    "taskId": "task-9|null",
    "runId": "run-3|null",
    "changeId": "chg-5|null"
  },
  "stream": { "name": "agent:dev-implementer:change", "seq": 88 },
  "correlationId": "...",
  "causationId": "...",
  "payloadRef": "bounded-payload-or-ref"
}
```

**分层字段的职责**：

| 字段 | 回答 | 不要拿它做 |
|---|---|---|
| `category` | 事实属于哪个领域 | 不要只靠 `type` 前缀当分流依据 |
| `type` | 具体动作（namespace.action） | 不要用它表示对象类型（Task/Apply 是对象） |
| `source` | 谁产生事件（agent/system/worker） | 不要把它当 domain category |
| `scope` | 事件属于谁/哪个 team/channel/task/run/change | 不要用全局 seq 替代 scope stream |
| `stream` | 同一 scope+category 的有序流 | 不要把 communication 事件混进 work 流 |

> **为什么只靠 `source`/`type` 不够**：`source=agent` 的 agent 可能同时发 task、communication、workflow 事件；`type` 前缀也可能随命名漂移。必须把 **`category`（领域）+ `stream`（scope 有序流）+ `scope`** 与 `type` 一起用；`source` 只表示“谁产生事实”，不是分流主键。这样 communication / work / change / workflow 才不会混成一条流。

### 4.3 三类“队列”要分开

| 队列 | 队列项 | 来源 | 消费者 | 不要混入 |
|---|---|---|---|---|
| **Agent 工作队列** | `TaskItem` | Task 状态变化 | Agent/调度器 | communication、apply |
| **Agent 收件箱** | `CommunicationItem` | communication 事件 | Agent 运行时/会话 | task、apply |
| **Agent apply 队列** | `ApplyRequestItem` | ApplyChange 入队（D-279） | apply worker | task、communication |

> 可以在 UI 上合并成“这个 agent 的待办”，但**底层必须带 `itemKind` 并各自有状态机**；否则 apply 会被当成任务执行、消息会被当成任务完成，语义就烂了。

### 4.4 防混流规则

1. 事件总线的订阅必须带 `category + type/scope` 过滤，禁止“订阅所有事件再猜类型”。
2. 一个 stream 只允许一个 category；跨 category 用 correlationId 关联，不合并 stream。
3. 队列项必须有 `itemKind`，且引用领域对象 id（taskId/changeId/eventId）；**队列项 id ≠ event id**。
4. 视图（architecture graph / personal view / task board）只消费自己需要的 category，不把“收到事件”当“对象已存在”。
5. 拒绝“用 Event 表存一切”：Event 是事实，Task/ApplyChange/Communication 需要各自的读模型/状态机。

## 5. 通信：Protocol / Channel / CommunicationEvent / Edge

### 5.1 四层

```text
Protocol（定义/契约）
  规定：通信类型、参与方、建立/进行/结束规则、版本、文档、实现引用、enforcement
  ↓ 注册
Channel（实例/管道）
  一个协议绑定实例：channelId、protocolRef、participants、state（establishing/open/closed）、config
  ↓ 承载
CommunicationEvent（一次通信）
  message/control 等类型的事件；有 channelId/correlationId/时间
  ↓ 投影
Architecture Edge（图上的边）
  permanent 边 ≈ open Channel；ephemeral 边 ≈ message 事件；until-closed 边 ≈ control 事件
```

### 5.2 与 v0.4 的差异

- v0.4 已有 `architecture.edges`（message/control、permanent/ephemeral/until-closed），但**没有一等对象 Protocol/Channel**；目前“永久通信设定”只是定义存储里的通信配置。
- 草案的“协议注册通信管道”是对的，但需要补齐：
  1. `Protocol` 对象（id/version/owner/enforcement/source doc/implementation ref）；
  2. `Channel` 对象（注册实例、参与方、状态、生命周期）；
  3. CommunicationEvent → Edge 的投影规则（v0.4 §2.5 已有事件链，可复用）。
- **control**：作为通信类型，它将来会落在 **Protocol（规则）/ Channel（实例）/ Event（观测）** 三层；但 D-282 仍 BLOCKED，本文不定义其动作、字段、生命周期、边语义。

### 5.3 正式化时需要先回答的最小问题（不含 control）

- Protocol 的“建立/进行/结束”对 message 的最小规则是什么？（谁发起、谁接受、超时/拒绝）
- Channel 在什么条件下创建/关闭？由 agent 注册还是 team 配置？
- Channel 关闭后，architecture graph 的边如何关闭/移除？（D-282：真实状态，关闭即消失）
- Protocol 文档与实现如何绑定（source doc + impl ref + version）？

## 6. Team：不只是 agent + channel

草案“agent 通过通信管道组织成 team 架构”抓住了**通信拓扑**，但 Team 作为组织还需要：

```text
Team = members（agent 实例）
     + roles（RoleSpec 引用）
     + channels（Protocol 注册实例）
     + tasks（工作项）
     + protocols（团队采用/允许的协议）
```

- 架构图 = Team/Agent/Channel/CommunicationEvent 的**投影**，不是 Team 本体；不能把“图”当团队对象。
- 通信拓扑只是 team 的一个维度；没有成员/角色/任务，team 无法派工与验收。
- 这也能解释为什么 v0.4 的 architecture graph 只画节点/边，而个人视图/任务板另有数据源：它们共享 `teamId/agentId`，但不是同一对象。

## 7. RoleSpec / PersonalFramework / Agent 三层

| 层 | 是什么 | 例子 | 变更影响 |
|---|---|---|---|
| **RoleSpec** | 可复用角色模板 | 角色职责、默认 tools、requiredReads、默认验收模板 | 改模板不自动改实例；需显式同步/新 generation |
| **PersonalFrameworkDefinition** | 某个 agent 的实例定义 | 身份画像、tools binding、上下文必读、WorkflowDefinition、记忆卡引用 | 编辑 → 新 generation（B 类） |
| **Agent** | 运行实例 | `agentId` + generation + session + status | 创建/退役/换代；一个 agent 可有多个 generation |

- 草案说“agent 自身角色规范”可以理解成“角色规范是 agent 的一部分”，但更准确：**RoleSpec 是输入模板，PersonalFramework 是实例组合，Agent 是运行实例**。
- 如果只改 RoleSpec，不会自动改变已有 agent（避免“模板一改全部 agent 静默变”）；需要显式 apply 到目标 agent 并生成新 generation。

## 8. 需正式化对象清单（按优先级）

| 优先级 | 对象/主题 | 为什么先做 | 产出建议 |
|---|---|---|---|
| **P0** | **Domain Event 信封 + Agent Queue 类型**（Event/Task/ApplyChange/CommunicationEvent 的边界、category/stream/scope） | 直接解决草案最大混淆；所有后续 schema 依赖它 | ADR + `event-envelope` / `agent-queue-item` schema |
| **P1** | **Protocol / Channel（message 先行；control 占位 BLOCKED）** | team 架构与通信边的根；v0.4 只有边没有对象 | ADR + `protocol` / `channel` schema + registry 字段 |
| **P2** | **RoleSpec vs PersonalFramework vs Agent/Generation** | 防止“角色=agent”；v0.4 已有设计，需正式化 | ADR 或架构 concepts 文档 + schema |
| **P3** | **Team 定义**（members/roles/channels/tasks/protocols） | 防止把 architecture graph 当 team 本体 | schema/ADR（在 P1/P2 之后） |
| **P4** | **WorkflowRun / ApplyChange** | v0.4 已有语义；需把对象身份与事件流正式化 | schema/ADR（可并入 P0 的 change/work 分类） |

> **下一步先写哪个**：**P0「Domain Event + Queue Taxonomy」ADR/schema**。它不依赖 Protocol/Channel，却能立即消除“事件/任务/apply/通信混流”的风险；之后再写 Protocol/Channel，最后收 RoleSpec/Team。

## 9. 用户能看懂的摘要

### 你说对了什么

- **tools 是基础能力砖块**：对；但 tool 是独立注册的，agent 通过绑定引用，不是角色自带字段。
- **agent 由部件构成，然后组织成 team**：对；但你漏了 generation/session/历史，以及 team 的成员/角色/任务维度。
- **通信对 agent 是事件**：对；通信事件 + 通道 + 边投影是正确方向。
- **通信有类型、协议管建立/进行/结束**：方向对；message 可以正式化，control 仍 BLOCKED。
- **协议有封装程序和文档**：对；需要把“实现 + 文档 + 版本 + owner”正式绑定，不能只有口头约定。

### 哪些术语要收紧

1. **“角色规范”不要等同 agent**：RoleSpec 是模板；PersonalFramework 是实例定义；Agent 是身份+generation+session。
2. **“事件/任务”不要混**：Event 是事实；Task/ApplyChange/Communication 是对象；agent 队列是带类型队列项。
3. **“team = agents + channels”不够**：team 还有成员/角色/任务/协议；架构图只是投影。
4. **“channel”不是 edge**：Channel 是注册实例；Edge 是通信事件/通道的图投影。
5. **“协议”不是事件**：Protocol 是规则/契约；Event 是发生的事实；Channel 是实例。

### 下一步

先写 **Domain Event + Queue Taxonomy 的 ADR/schema**（P0），把 Event/Task/ApplyChange/CommunicationEvent 的边界定死；再写 Protocol/Channel（message 先行，control 保持 BLOCKED）。这样 team 架构、通信边、个人视图才有共同地基。

## 10. 最多 3 个剩余问题

| # | 问题 | 默认 |
|---|---|---|
| Q1 | 是否接受「Event 是事实；agent 队列是带类型队列项（Task/ApplyRequest/Communication）；三者不是同一对象」？ | 接受；Event 统一信封但不混流，队列项带 itemKind |
| Q2 | 是否接受「RoleSpec（模板）→ PersonalFramework（实例定义）→ Agent（identity+generation）」三层，以及 Team = members+roles+channels+tasks（不只是 agents+channels）？ | 接受；模板变更不自动改已有 agent |
| Q3 | 是否同意正式化顺序：先 Event/Queue ADR，再 Protocol/Channel（仅 message，control BLOCKED），最后 RoleSpec/Team？ | 同意；P0 先写 Event/Queue |

> control 通信**不在 Q1–Q3 内**：它仍 BLOCKED；将来会落在 Protocol/Channel/Event 三层，但动作/字段/生命周期未定义，本文不补。

## 11. 不声称与边界

- 本文不是正式 ADR/schema，只是分析；正式化需 Lead 派任务并由对应 owner 写。
- 不定义 control 通信语义（动作、字段、生命周期、边、优先级）。
- 不声称草案已被采纳为现行契约；草案仍是 D-286 记录，正式化待决策。
- 不改产品代码/测试/todo/decisions/任务状态/索引。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-11-30 | 首版：D-286 草案逐项对照 v0.4、对象分层、Event/Queue 区分、Protocol/Channel/Team/RoleSpec 分析、正式化优先级、Q1–Q3 | agent-framework-mentor（T-0088） |
