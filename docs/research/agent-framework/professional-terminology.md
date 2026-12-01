# 专业术语与可编辑性矩阵（D-290）：State 不可编辑，定义可编辑

> **用途**：回答用户“TurnState 不可编辑、Workflow 可编辑？”：给出运行态观察 / 定义 / 行为投影三层可编辑性矩阵；给出“生命躯壳 / 框架封装 / 智能表现”对应的内部专业术语（中英对照 + 简名）；解释为什么 State 不能直接编辑；明确 control 仍 BLOCKED。
> **目标读者**：用户（理解术语与边界）、Lead（转达/正式化）、product-architect / team-architect（schema）、dev-implementer（实现边界）。
> **关联文档**：[`living-shell-layer-model.md`](living-shell-layer-model.md)（T-0090）、[`harness-state-machine-mapping.md`](harness-state-machine-mapping.md)（T-0089）、[`editable-mvp-spec.md`](editable-mvp-spec.md)（v0.4）、[`agent-framework-mvp-design.md`](agent-framework-mvp-design.md)（v0.2）、[`domain-model-draft-analysis.md`](domain-model-draft-analysis.md)（T-0088）、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/terminology-editability-d290.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/terminology-editability-d290.md)、[`../../../todo/decisions.md`](../../../todo/decisions.md) D-215 / D-278 / D-279 / D-284 / D-285 / D-288 / D-289 / D-290。
> **状态**：术语/边界 v1（2026-12-01，agent-framework-mentor，T-0091）；只分析、不实现；未改产品代码/测试/todo/decisions/任务状态/索引。control 仍 **BLOCKED**。

## 0. 先回答 Q2

**不是“TurnState 不可编辑、Workflow 可编辑”。**

准确说法：

1. **`TurnState` 和 `WorkflowRunState` 都是运行态状态**，只观察、不可直接编辑；它们随真实执行/合法命令变化。
2. **可编辑的是“定义层”对象**：`WorkflowDefinition`、`PersonalFrameworkDefinition`、`RoleSpec`、`ProtocolDefinition`、`Channel` 设定等。
3. `TurnState` 看起来“没有可编辑的东西”，是因为 **harness 的调度规则/Harness Contract 在 MVP 里多为程序固定**，不随个人框架编辑；而 `WorkflowRunState` 背后有可编辑的 `WorkflowDefinition`，所以看起来“Workflow 可编辑”。
4. 本质区别不是“state 可不可编辑”，而是：**这个运行态背后有没有一个开放的定义对象**。State 永远不可直接编辑；定义可编辑；投影不可编辑。

> 一句话：**State 是仪表盘读数，Definition 是仪表盘背后的规则；你改规则，不直接改读数。**

## 1. 可编辑性矩阵（核心）

### 1.1 Runtime observation（不可直接编辑）

| 对象 | 层 | 为什么不可编辑 | 如何变化（合法路径） |
|---|---|---|---|
| **TurnState** | harness runtime | 是“当前 turn 走到哪”的观察；直接改会跳过 turn 守卫/调度 | 由 harness 执行产生：PENDING→REQUEST→WAIT→CALL→PROCESS；或显式 probe/cancel 命令触发合法转移 |
| **WorkflowRunState** | workflow runtime | 是“当前 run 走到哪”的观察；直接改会跳过 transition guard/验收 | 由 workflow engine 按 WorkflowDefinition 推进；或显式 `cancel/reopen` 等命令（需权限/审计） |
| **Session** | runtime | 会话是运行时上下文；不是定义 | 由 generation 创建/退役；不直接编辑 |
| **QueueItem 当前状态** | runtime | 队列项状态是调度结果；直接改会跳过优先级/幂等/审计 | enqueue/dequeue/claim/cancel/complete 等命令；apply 由 worker 处理 |
| **Edge 当前状态** | projection/runtime | 边是通信事件/通道的投影；直接改会伪造通信 | 由真实 open/close 事件驱动（D-282：关闭即消失） |
| **Agent runtimeStatus** | runtime | 是运行时状态 | 由 runtime/roster 投影；不直接编辑 |

> 这些对象可以“改变”，但只能通过**执行/命令/事件**，不能通过“编辑字段”改变。

### 1.2 Definition（可编辑，按 MVP 范围）

| 对象 | 层 | MVP 是否开放编辑 | 编辑方式 | 生效方式 |
|---|---|---|---|---|
| **Harness Contract / Turn scheduling rules** | L0 定义 | **MVP 默认不开放**（程序固定；改它=改运行时实现，需代码/ADR） | 代码/配置变更，不走 `editagent` | 新版本运行时 |
| **WorkflowDefinition** | L1 定义 | **开放**（高风险字段） | `editagent` propose/apply；需要 `approvalRef` | 新 generation；旧 WorkflowRun 钉旧版本 |
| **PersonalFrameworkDefinition** | L1 定义 | **开放**（按五类单元） | `editagent` propose/apply | 新 generation；记忆卡内容下一次 generation |
| **RoleSpec** | L1 模板 | **MVP 范围待定**（团队/角色定义层；不在个人 `editagent` 范围） | 角色/团队定义流程 | 改模板不自动改实例；显式同步/新 generation |
| **ProtocolDefinition（message only）** | L2 定义 | **MVP 只做 message；control 仍 BLOCKED** | 协议注册/团队定义流程 | 新 Channel/通信规则；需版本/文档/实现绑定 |
| **Channel 设定（participants/protocolRef/config）** | L2 设定 | **MVP 可注册/配置，但要审计** | 注册/配置命令（非直接改运行态） | 新 Channel 或更新配置；当前 Channel state 仍不可直接编辑 |
| **TeamDefinition（members/roles/tasks/protocols）** | L3 定义 | **MVP 范围待定**（团队定义层） | 团队定义/apply（T 类 in-place 或个人 generation） | 成员/角色/任务规则变化 |
| **UI view config（筛选/布局）** | L4 投影配置 | 可作为**用户偏好**保存 | UI 配置 | 只影响显示，不影响事实 |

> Definition 的可编辑性 = **MVP 范围 + 权限 + apply 规则**，不是一个“能改/不能改”的二元。尤其 Harness Contract 在 MVP 是程序固定，不能因为“定义可编辑”就以为 turn 调度可随便改。

### 1.3 Behavior / projection（不可直接编辑）

| 对象 | 层 | 为什么不可编辑 | 如何观察 |
|---|---|---|---|
| **智能表现（做选择/规划/解释）** | emergent | 是模型在躯壳+框架约束下的行为，不是 schema 对象 | 行为、trace、evidence、UI；可评估不可直接写入 |
| **Trace** | history/observability | append-only 事实记录；改它=伪造历史 | 只读查看/导出；纠错用新事件 + supersede |
| **UI Projection / View** | L4 | 是派生投影；改它=改显示不等于改事实 | 只读视图；配置只影响显示 |
| **Architecture Graph** | L4 投影 | 由 Team/Agent/Channel/事件投影 | 只读；节点/边随事件更新 |

## 2. 为什么 State 不能直接编辑

### 2.1 直接改 State 会破坏四件事

1. **跳过 guard/transition**：Workflow FSM 的 `executing → acceptance` 需要证据/claim；直接写 `acceptance` 会绕过条件。
2. **绕过审计**：真实 transition 有 actor/evidence/approvalRef；手改 state 没有记录。
3. **破坏回放**：trace 由 transition 事件组成；手改 state 后无法从事件重建当前状态。
4. **制造非法状态**：可能进入未声明状态、跳过 acceptance、与 Session/QueueItem 状态矛盾。

### 2.2 正确方式（二选一）

```text
A. 改定义 → apply：
   改 WorkflowDefinition / PersonalFrameworkDefinition / RoleSpec / ProtocolDefinition
   → 审批（高风险字段 approvalRef）
   → apply（idle 立即；忙入队）
   → 新 generation / 新 WorkflowRun / 新 Channel
   → 旧 run/session 保留审计

B. 显式命令触发合法 transition：
   cancel / pause / resume / reopen / retry / probe / close channel
   → 权限 + 审计 + 幂等
   → 状态按定义/规则变化
```

- **不要直接改 JSON/数据库里的 state 字段**（L13/D-238：禁止直接改定义文档/绕过封装写入）。
- 若状态卡住：用**恢复命令**（带审计），不是手改。

### 2.3 State 不可编辑 ≠ 无法改变

- TurnState 随 harness 执行变化；
- WorkflowRunState 随 workflow engine 合法 transition 变化；
- 你作为用户/agent 可以“推动”它（发命令、改定义、触发任务），但不能“写死”它。

## 3. 术语表（中英对照 + 简名）

### 3.1 生命躯壳 → Harness Runtime

| 用户语言 | 专业术语（英） | 中文 | 简名 | 说明 | 可编辑性 |
|---|---|---|---|---|---|
| 生命躯壳 | **Harness Runtime** | 运行壳/执行底座 | **harness** | 单 agent 的 turn-level 运行时 | 组件，不是可编辑对象 |
| 躯壳心跳 | **Turn Loop** | 单轮循环 | **turn** | 一次模型请求-响应-工具循环 | 运行态 |
| 躯壳心跳状态 | **TurnState** | 单轮状态 | **turn state** | PENDING/REQUEST/WAIT/CALL/PROCESS | 不可直接编辑 |
| 信号队列 | **Event Queue** | 事件队列 | **queue** | CI/TCRR/ERR 分区 | 运行态 |
| 节律器 | **Scheduler**（或 Rhythm） | 调度器 | **scheduler** | 驱动下一个事件、空闲唤醒 | 定义多为程序固定 |
| 状态探针 | **State Probe**（Probe） | 状态探针 | **probe** | 从内核回探队列/可打断 | 命令，不是状态字段 |
| watcher bark | **Watcher**（Timeout Watcher） | 超时看门狗 | **watcher** | 工具超时快通道 | 命令/策略 |
| 外围适配 | **Adapter** | 适配器 | **adapter** | 模型/工具/上下文/前端/观测 | 组件 |
| 观测 | **Trace** | 轨迹/追踪 | **trace** | 状态/命令/异常记录 | append-only，不可编辑 |

### 3.2 框架封装 → Personal Framework

| 用户语言 | 专业术语（英） | 中文 | 简名 | 说明 | 可编辑性 |
|---|---|---|---|---|---|
| 框架封装 | **PersonalFrameworkDefinition** | 个人框架定义 | **personal framework** | 身份/画像/tools/上下文/记忆引用 | 可编辑（新 generation） |
| 角色规范 | **RoleSpec** | 角色模板 | **role spec** | 可复用角色职责/默认能力 | 模板，可编辑（范围待定） |
| 工作循环/验收 | **WorkflowDefinition** | 工作流定义 | **workflow def** | 状态/转换/守卫/验收规则 | 可编辑（高风险） |
| 工作循环运行 | **WorkflowRun** | 工作流运行实例 | **workflow run** | 一次工作执行 | 运行态 |
| 工作循环状态 | **WorkflowRunState** | 工作流运行状态 | **run state** | idle/executing/acceptance/completed… | 不可直接编辑 |
| agent 身份 | **Agent** + **Generation** | agent 实例 + 代 | **agent** | 稳定身份 + 当前 generation | 定义经 apply，运行态不可直接编辑 |
| 记忆卡 | **MemoryCard** | 记忆卡 | **memory card** | 确认事实/失败/坑/被推翻假设 | 内容可写（下一次 generation） |

### 3.3 领域/队列/变更

| 术语（英） | 中文 | 简名 | 说明 | 可编辑性 |
|---|---|---|---|---|
| **EventEnvelope** | 事件信封 | **event** | 不可变事实记录 | append-only |
| **Task** | 任务 | **task** | 工作项 | 通过任务命令/状态机 |
| **QueueItem**（TaskItem/ApplyRequestItem/CommunicationItem） | 带类型队列项 | **queue item** | agent 待处理项 | 当前状态不可直接编辑 |
| **ApplyChange** | 变更申请 | **change** | 定义变更对象 | propose/apply/rollback |

### 3.4 通信

| 术语（英） | 中文 | 简名 | 说明 | 可编辑性 |
|---|---|---|---|---|
| **ProtocolDefinition** | 协议定义 | **protocol** | 通信规则/文档/实现 | MVP 只 message；control BLOCKED |
| **Channel** | 通信通道 | **channel** | 协议绑定实例 | 设定可配置；运行 state 不可直接编辑 |
| **CommunicationEvent** | 通信事件 | **comm event** | 一次消息/控制事件 | append-only |
| **control** | 控制通信 | — | 仍 BLOCKED；不定义动作/字段/生命周期 | 不可编辑（未定义） |

### 3.5 团队 / UI

| 术语（英） | 中文 | 简名 | 说明 | 可编辑性 |
|---|---|---|---|---|
| **TeamDefinition** | 团队定义 | **team def** | 成员/角色/任务/协议 | 范围待定 |
| **Member / Role / Task** | 成员/角色/任务 | member/role/task | team 组成 | 按各自规则 |
| **ArchitectureGraph** | 架构图 | **arch graph** | 架构投影 | 不可直接编辑 |
| **Projection / View / Inspector** | 投影/视图/检查器 | **view** | UI 显示 | 不可直接编辑（配置只影响显示） |

### 3.6 “智能表现”

| 用户语言 | 专业术语 | 说明 |
|---|---|---|
| 做选择/智能表现 | **Model behavior** / **emergent behavior** | 模型在躯壳+框架约束下的行为，不是 schema 对象 |
| 观察方式 | **Trace / Evidence / Projection** | 通过行为、事件、证据、UI 观察；不可直接编辑 |

## 4. 用户隐喻与正式术语的边界

- **“生命躯壳 / 框架封装”**：用于你理解和讲解，非正式 schema 名；正式名是 `Harness Runtime` / `PersonalFrameworkDefinition`。
- **“智能表现”**：用于描述行为，不是对象；不要建 `Intelligence` 表/字段。
- **“躯壳状态”**：用户侧可说“运行循环状态”；正式名 `TurnState`。
- **“工作状态”**：用户侧可说“工作流程状态”；正式名 `WorkflowRunState`，背后定义是 `WorkflowDefinition`。

## 5. control 通信与 probe/watcher 的边界

- **control 通信仍 BLOCKED**：不定义动作、字段、生命周期、边语义、优先级。
- **状态探针 / watcher 不是 control**：它们是 harness 内部 turn 抢占/超时机制；不会变成 agent 间控制通信。
- 将来 control 仍在 **ProtocolDefinition（规则）/ Channel（实例）/ CommunicationEvent（观测）** 层；本文不补。

## 6. 最多 3 个待用户问题

| # | 问题 | 建议默认 |
|---|---|---|
| Q1 | 是否接受“State 永远不可直接编辑；可编辑的是 Definition；Turn 看起来‘不可编辑’是因为 Harness Contract 在 MVP 程序固定，而 Workflow 背后有可编辑的 WorkflowDefinition”？ | 接受；用“读数 vs 规则”解释 |
| Q2 | 是否接受 MVP **不开放** Harness Contract / Turn scheduling rules 的编辑（作为程序固定），只开放 WorkflowDefinition/PersonalFrameworkDefinition（+ RoleSpec/Protocol/Channel 按团队范围逐步）？ | 接受；改 harness 规则走代码/ADR，不走 editagent |
| Q3 | 是否接受“RoleSpec / ProtocolDefinition / TeamDefinition 的编辑范围”留到后续 ADR 明确（MVP 先不做全量团队定义编辑）？ | 接受；MVP 先聚焦 Workflow/PersonalFramework |

> 若 Q1–Q3 接受默认，可进入 v0.5 术语/边界定稿与可编辑性矩阵写入规格；仍不实现。

## 7. 不声称与边界

- 本文不是正式 ADR/schema；术语表供用户理解与后续 ADR 使用。
- 不定义 control 通信语义；不声称 control 已解阻。
- 不实现；不改产品代码/测试/todo/decisions/任务状态/索引。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-12-01 | 首版：可编辑性矩阵（Runtime/Definition/Behavior）、State 不可编辑原因与正确路径、术语中英对照/简名、control/probe 边界、Q1–Q3 | agent-framework-mentor（T-0091） |
