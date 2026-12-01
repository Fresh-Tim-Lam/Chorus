# MVP 规格摘要 v0.7（5 分钟版）：Harness + Workflow + Protocol/meta channel + 治理/通知

> **用途**：把 D-277–D-300 与 v0.7 规格压缩成 5 分钟摘要：你最终定了什么、Harness Contract 与 State/Definition 的边界、Workflow FSM、Protocol/meta channel、治理角色、通知/拍板/comment、热改名，还剩什么需要你确认。
> **目标读者**：用户（主要）、Lead（转达）、team-architect（架构 leader）。
> **关联文档**：[`../../docs/research/agent-framework/editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md)（完整规格 v0.7）、[`protocol-meta-channel-user-original-d292.md`](protocol-meta-channel-user-original-d292.md)、[`governance-final-d299-d300.md`](governance-final-d299-d300.md)、[`notification-comment-user-original-d294.md`](notification-comment-user-original-d294.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-215 / D-221 / D-278–D-300。
> **状态**：摘要 v0.7（2026-12-01，agent-framework-mentor，T-0095）；未实现，不改代码/决策/任务状态。control 通信仍 **BLOCKED**。

## 一、v0.7 新增四条主线

1. **meta channel（D-292）**：MVP 的 message-only 通信简化；所有 agent 可自由注册；发起者直接向允许该协议的 agent 注入 CI；只传文本；ack/failure 由发起者决定。
2. **治理（D-293–D-300）**：Lead 只做人-agent 沟通；架构审批交 team-architect；执行 owner 另设（待裁决）；当前宿主 spawn 仅 Lead 可调，代 spawn 是过渡；产品目标 agent 自由招募。
3. **通知/拍板/comment（D-294/D-297）**：同一父类对象的不同子类；MVP 文本通知+comment+拖拽选字；一个通知/拍板内 comments 聚合成一个事件分发给 owner。
4. **displayName 热改（D-298/D-300）**：displayName 可热改；agentId 稳定；路由/历史/审计按 id。

## 二、Harness Contract / Definition vs State（D-288–D-291，v0.6 已定）

- Harness 五状态 PENDING/REQUEST/WAIT/CALL/PROCESS 是 P0 运行时底座；MVP 程序固定、**不声称完备**；新状态走 **ADR+代码**，不走 `editagent`。
- **WorkflowDefinition 可以定义**状态/转换/守卫/异常/权限/验收；不可手改的是 `TurnState`/`WorkflowRunState` 等运行态实例。
- 可编辑范围：WorkflowDefinition / PersonalFrameworkDefinition；Harness Contract 不开放编辑。
- 两个 FSM 嵌套不合并：WorkflowRun 可跨多个 harness turn；harness 不判业务验收。

## 三、Protocol / Channel / meta channel（D-291–D-292）

```text
ProtocolDefinition（开发态/团队 owner 注册；message-only）
  → Channel（看情况注册；meta channel 所有 agent 可自由注册）
  → CommunicationEvent（文本消息）
  → Architecture Edge（图投影）
```

**meta channel 规则**：

- 发起者**不需要**先发“建立 channel 请求”给目标；直接向允许该协议的 agent 注入 **CI（ContentInput）** 事件。
- channel **只传文本**；可选文本前缀：`协议id 协议名称 协议规范：无。`（实现优先用结构化 `protocolRef`，前缀只作兼容/展示）。
- agent 可**自行禁用**某协议；禁用后不接收注入。
- **协议设计事件**：MVP 先点到点（proposal/comment/accept/reject）；不做群组/协议 agent。
- **自然语言规范**（靠 agent 记忆遵守）≠ **底层/框架规范**（代码/FSM/registry 强制）；底层不支持时提事件完善协议层，不假装已支持。
- **R2**：发起者自行决定是否接收 ack/失败；确认会进入上下文，按需；失败可能需重传，不自动无限重试；不伪造 delivered。
- **control**：meta channel 只 message/文本；control 保留字但**不注册、不启用**。

## 四、Workflow FSM（D-284，继续有效）

```text
idle → context_loading → executing → awaiting_result → acceptance → completed
异常：blocked / failed / cancelled；验收失败 → 返工（有上限）
```

- WorkflowDefinition 可编辑（高风险 approvalRef）；系统真执行；agent 不能跳步/越权/自批验收。
- 旧 run 钉旧定义版本；新定义走新 generation；active run 未结束 apply 排队。
- 与 Harness FSM 嵌套不合并；旧 run 不中途换状态机。

## 五、editagent / apply / generation（D-278/D-279）

- `editagent`（architecture 组）actions：inspect/propose/create/apply/rollback/cancel。
- 非 idle apply 入目标 agent 任务队列，apply worker 在 idle 时处理；self-target 只能排队。
- 同一身份 + 新 generation + 前向回滚；记忆卡内容下一次 generation 生效；高风险字段 approvalRef、记忆卡不强制。
- 定义存储权威迁移、0029 R1、schema/view owner、approvalRef 载体、apply/FSM/Protocol registry/通知模块部署仍需 Lead/架构定。

## 六、治理角色（D-293–D-300，方向已定、契约待改）

| 角色 | 方向 | 不负责 |
|---|---|---|
| **Lead** | 只做人-agent 沟通 | 派发、门禁、收口、架构审批 |
| **team-architect（架构 leader）** | 架构设计审批；规范通知用户；提招募需求 | 当前宿主不能自行 spawn |
| **执行 owner（待设）** | 派发/门禁/收口/审计落盘 | 尚未指定；不得自行指派 |

- 当前宿主 `spawn_teammate` 仅 Team Lead 可调 → **team-architect 提需求、Lead 代 spawn 是过渡**，不代表 Lead 恢复职责。
- Chorus 产品 MVP 目标：**agent 可自由招募，不必经过 Lead**（后续实现/权限设计）。
- 当前 `AGENTS.md` 仍写 Lead 派发/门禁/审批，与实际方向冲突；本规格不自改契约，需后续同步。

## 七、通知/拍板/comment（D-294/D-297）

```text
AttentionItem（父类）
  ├── Notice（通知子类）
  └── DecisionRequest（拍板子类）
```

- 父类字段：`itemId/itemType/title/bodyText/createdAt/createdBy/audience/ownerAgentId/status/comments/linkedRefs`。
- MVP 文本通知；用户可 comment、拖拽选字 comment；锚点 `start/end/quote`（纯文本）。
- **一个通知/拍板内 comments 聚合为 1 个 `CommentBatchEvent`**，分发给 `ownerAgentId`；未填 owner → 不猜，标 `UNROUTED_ATTENTION`。
- MVP 只做通知/拍板；全 Chorus 批注/comment 后续另立规格。
- `DecisionRequest` 是产品内拍板对象，不等于 `todo/decisions.md` 决策索引。

## 八、displayName 热改（D-298/D-300）

- `agentId` 稳定 canonical id；`displayName` 可热改；不换 generation/session。
- 路由/权限/绑定按 `agentId`；displayName 不要求唯一；历史按 id，可带 displayName 快照。
- 改名不改写历史归属。

## 九、D-215：有限 supersede（不变）

- 被 supersede（仅个人框架工作循环/验收）：只读投影 / 不定义状态集合 / 不定义转换 / 不冒充 FSM。
- 仍保留：工作流页 UI 只读、页签「工作流」、不写回/不派发、不把占位当真实状态、D-216 边约束。
- FSM 真执行 ≠ 工作流页可编辑。

## 十、剩余 3 个待确认（含执行 owner）

| # | 问题 | 默认 |
|---|---|---|
| R1 | **执行 owner 是谁？**（派发/门禁/收口/审计从 Lead 移出后） | 本文不指定；需用户裁决。未指定前不改当前开发契约/派发/门禁 |
| R2 | **架构 leader “规范通知用户”落在哪里？**（AGENTS / 架构文档 / Chorus 通知模块 / 全部） | 先落 Chorus 通知/拍板模块；AGENTS/架构文档同步为后续契约修订 |
| R3 | **通知/拍板 comment 的 owner 路由与拖拽锚点**：ownerAgentId 必填、未填标未路由；锚点 start/end/quote 是否接受？ | ownerAgentId 必填，缺失不猜；锚点纯文本 start/end/quote |

> **无阻塞问题，可进入设计/实现拆分**（R1 影响当前开发契约，不影响产品规格拆分；R2/R3 有默认）。仍需 Lead/架构定：定义存储权威迁移、0029 R1 门禁、schema/view owner、approvalRef 载体、apply/FSM/Protocol registry/通知模块部署与故障恢复。**control 通信仍 BLOCKED**，不在 R1–R3 内。

## 十一、建议阅读顺序

1. 本摘要；
2. 完整规格 §2.8（meta channel）、§9（治理/通知/热改名）；
3. 完整规格 §2.6/§3.5/§5.11（Harness/Definition/Workflow FSM）；
4. 完整规格 §7（剩余问题）。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-12-01 | v0.6：D-285–D-291；Harness Contract、Definition vs State、Protocol/Channel 入 MVP（message-only） | agent-framework-mentor（T-0092） |
| 2026-12-01 | v0.7：D-292–D-300；meta channel、治理角色、通知/拍板/comment、displayName 热改；R1–R3 更新（含执行 owner） | agent-framework-mentor（T-0095） |
