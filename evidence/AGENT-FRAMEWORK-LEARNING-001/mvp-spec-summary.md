# MVP 规格摘要 v0.8（5 分钟版）：R1–R3 闭合，可进入设计/实现拆分

> **用途**：把 D-301 的 R1–R3 裁决写入规格 v0.8：执行 owner、架构通知落点、comment 路由；明确产品规格无阻塞、可进入设计/实现拆分；说明 AGENTS.md 未改的边界。
> **目标读者**：用户（主要）、Lead（转达）、team-architect（执行 owner/架构 leader）。
> **关联文档**：[`../../docs/research/agent-framework/editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md)（完整规格 v0.8）、[`v07-rulings-d301.md`](v07-rulings-d301.md)、[`governance-final-d299-d300.md`](governance-final-d299-d300.md)、[`protocol-meta-channel-user-original-d292.md`](protocol-meta-channel-user-original-d292.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-215 / D-221 / D-278–D-301。
> **状态**：摘要 v0.8（2026-12-01，agent-framework-mentor，T-0096）；未实现，不改代码/决策/任务状态；AGENTS.md 属人写域，未改。control 通信仍 **BLOCKED**。

## 一、v0.8 核心：R1–R3 已闭合

| # | 裁决 |
|---|---|
| R1 | **执行 owner = team-architect 兼任**：派发、门禁、收口、审计；Lead 只做人-agent 沟通 |
| R2 | 架构 leader 的规范通知落在 **Chorus 通知/拍板模块** |
| R3 | 通知/拍板 comment：`ownerAgentId` 必填；缺失标 `UNROUTED_ATTENTION`；拖拽锚点 `start/end/quote` |

**产品规格层面无剩余用户问题，无阻塞，可进入设计/实现拆分。**

## 二、AGENTS.md 边界（必须保留）

- `AGENTS.md` 是**人的写域**；Agent/Lead **不自行改**角色契约、门禁、派发规则。
- 规格 v0.8 记录“当前开发契约**应为** team-architect 执行 owner”，但**不等于 AGENTS 已改**。
- 在用户确认变更文本并写入前，现行 AGENTS 仍是操作约束；任何 Agent 不得宣称契约已切换。
- 需要用户确认的契约变更文本由用户写入或明确授权；在此之前不改 AGENTS、不改角色表。

## 三、治理角色（v0.8 口径）

| 角色 | 职责 | 不负责 |
|---|---|---|
| **Lead** | 人-agent 沟通（转达、澄清、用户交互） | 派发、门禁、收口、审计、架构审批 |
| **team-architect** | **执行 owner**（派发/门禁/收口/审计）+ 架构 leader（架构审批+规范通知用户）+ 可提招募需求 | 当前宿主不能自行 spawn；不替 Lead 做人-agent 沟通 |
| **执行 owner** | = team-architect 兼任 | — |

**宿主限制过渡**：当前只有 Team Lead 能调 `spawn_teammate`；team-architect 提需求、Lead 代 spawn 是**宿主限制下的过渡**，不代表 Lead 恢复职责。Chorus 产品 MVP 目标：agent 可自由招募，不必经过 Lead。

## 四、其余 v0.7/v0.6 关键口径（继续有效）

- **Harness Contract**：五状态 PENDING/REQUEST/WAIT/CALL/PROCESS；MVP 程序固定、不声称完备；新状态走 ADR+代码，不走 `editagent`；Harness Contract 不开放编辑。
- **Definition vs State**：WorkflowDefinition 可定义状态/转换/守卫/异常/权限/验收；TurnState/WorkflowRunState 运行态实例不可手改；可编辑范围 = WorkflowDefinition/PersonalFrameworkDefinition。
- **Workflow FSM**：系统真执行；验收由系统 criteria+reviewer；agent 不能跳步/越权/自批；旧 run 钉旧版本。
- **Protocol/Channel**：ProtocolDefinition（开发态/团队 owner 注册）→ Channel → CommunicationEvent → Architecture Edge；message-only。
- **meta channel**：所有 agent 可自由注册；发起者直接向允许该协议的 agent 注入 CI，不需建立请求事件；只传文本；可选协议前缀；ack/failure 发起者决定；协议设计事件点到点；自然语言规范≠底层/框架规范。
- **通知/拍板**：AttentionItem 父类 + Notice/DecisionRequest 子类；MVP 文本通知 + comment + 拖拽选字；comments 聚合成 1 个 CommentBatchEvent 分发 owner；MVP 只做通知/拍板。
- **displayName 热改**：displayName 可热改；agentId 稳定；路由/权限/历史按 id。
- **D-215**：仅个人工作循环/验收语义有限 supersede；工作流页 UI 只读条款默认保留。

## 五、control 通信

仍 **BLOCKED**。meta channel 只 message/文本；control 是保留字但**不注册、不启用**；未定义其动作/字段/生命周期/边语义。

## 六、实现前仍需 Lead/架构决定（不是用户问题）

1. 定义存储位置与权威迁移（L13；未迁移字段禁止 apply）；
2. `editagent`/`architecture` 组属 **0029 schema 变更**，按 R1 门禁（由执行 owner team-architect 落实）；
3. schema/视图 owner；
4. `approvalRef` 载体；
5. apply worker / FSM worker / Protocol registry / 通知模块部署与故障恢复；
6. AGENTS.md 契约变更文本由用户确认后写入（Agent/Lead 不自行改）。

## 七、建议阅读顺序

1. 本摘要；
2. 完整规格 §9.1/§9.4（治理角色、AGENTS 边界）；
3. 完整规格 §2.6/§2.8/§3.5/§5.11（Harness/meta/Definition/Workflow）；
4. 完整规格 §7.2（R1–R3 闭合与实现前决定）。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-12-01 | v0.7：D-292–D-300；meta channel、治理角色、通知/拍板/comment、displayName 热改 | agent-framework-mentor（T-0095） |
| 2026-12-01 | v0.8：D-301；R1–R3 闭合（执行 owner=team-architect、通知落 Chorus、comment 路由/锚点）；明确无阻塞、AGENTS 未改、实现前决定 | agent-framework-mentor（T-0096） |
