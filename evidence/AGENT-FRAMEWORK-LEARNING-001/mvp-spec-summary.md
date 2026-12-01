# MVP 规格摘要 v0.6（5 分钟版）：Harness Contract + Workflow FSM + Protocol/Channel

> **用途**：把 D-277–D-291 与 v0.6 规格压缩成 5 分钟摘要：你最终定了什么、Harness Contract 与 State/Definition 的边界、Workflow FSM 与 Protocol/Channel 如何进 MVP、`editagent`/apply/generation 怎么工作、D-215 哪些条款被 supersede、还剩什么需要你确认。
> **目标读者**：用户（主要）、Lead（转达）。
> **关联文档**：[`../../docs/research/agent-framework/editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md)（完整规格 v0.6）、[`harness-mapping-summary.md`](harness-mapping-summary.md)、[`living-shell-layer-summary.md`](living-shell-layer-summary.md)、[`professional-terminology-summary.md`](professional-terminology-summary.md)、[`mvp-scope-protocol-d291.md`](mvp-scope-protocol-d291.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-215 / D-221 / D-278–D-291。
> **状态**：摘要 v0.6（2026-12-01，agent-framework-mentor，T-0092）；未实现，不改代码/决策/任务状态。control 通信仍 **BLOCKED**。

## 一、v0.6 新增的三条主线

1. **Harness Contract 进入规格**：单 agent turn-level harness（五状态、CI/TCRR/ERR 队列、节律器、状态探针、watcher、外部 adapter）是 P0 运行时底座；MVP 程序固定，但**不声称完备**。
2. **Definition vs State 澄清**：`WorkflowDefinition` **可以定义**工作流状态/转换/守卫/异常/权限/验收；不可手改的是 `TurnState` / `WorkflowRunState` 等**运行态实例**。
3. **Protocol/Channel 进入 MVP 必做层**：否则 Chorus 无法通信/自迭代；Protocol 只做 **message**，control 仍 **BLOCKED**。

## 二、Harness Contract（D-288/D-291）

```text
PENDING（本轮终态/待命）→ REQUEST（发送）→ WAIT（等待）
  → CALL（工具）| PROCESS（处理返回）→ PENDING
```

- **固定**：五状态、CI/TCRR/ERR 分区、调度顺序、probe/watcher 规则；`editagent` 不能改。
- **不完备**：不声称覆盖所有未来场景；架构 agent 发现需要新状态 → **ADR + 代码**，不走 `editagent`。
- **不开放**：Harness Contract / Turn scheduling rules 编辑；MVP 只开放 WorkflowDefinition / PersonalFrameworkDefinition。
- Probe/watcher 是 harness 内部机制，不是 agent 间 control 通信。

## 三、Definition vs State（D-291）

| 类别 | 对象 | 可编辑性 |
|---|---|---|
| Runtime observation | `TurnState`、`WorkflowRunState`、Session、QueueItem 当前状态、Edge 当前状态 | **不可直接编辑**；只能由执行/命令/事件变化 |
| Definition | `WorkflowDefinition`（可定义状态/转换/守卫/异常/权限/验收）、`PersonalFrameworkDefinition`、`RoleSpec`、`ProtocolDefinition`、Channel 设定 | **可编辑（按 MVP 范围）** |
| Behavior / projection | 智能表现、Trace、UI 投影/架构图 | **不可直接编辑** |

- 直接改 State 会跳过 guard/审计/回放；正确路径：改定义 → apply → 新 generation/run/channel；或显式命令触发合法 transition。
- **“State 不可编辑” ≠ “不能定义状态机”**：WorkflowDefinition 的 states/transitions 是可编辑定义，WorkflowRunState 是运行实例。
- Harness Contract 在 MVP 固定但不完备；升级走 ADR+代码。

## 四、Protocol/Channel（D-291，MVP 必做）

```text
ProtocolDefinition（规则/文档/实现/版本）
  → Channel（协议注册实例）
  → CommunicationEvent（一次 message）
  → Architecture Edge（图投影）
```

**ProtocolDefinition 最小字段**：`protocolId/version/name/supportedTypes=["message"]/owner/status/docsRef/implementationRef/enforcement/lifecycle`。
**Channel 最小字段**：`channelId/protocolRef/participants/state(establishing|open|closing|closed)/config/openedAt/closedAt/closeReason`。
**CommunicationEvent**：`eventId/category=communication/type(message.sent|delivered|processed|failed)/channelId/correlationId/from/to/payloadRef/ts`。

- message 生命周期：register Protocol → establish Channel → open → sent → delivered/processed/failed → close。
- 文档/实现绑定必填（`docsRef` + `implementationRef`）；缺失拒绝 active；协议版本固定，不静默改已打开 Channel。
- Channel 关闭/通信结束按真实状态投影，无 5 分钟人工保留。
- **control**：只保留类型名，MVP 不注册/不启用；不定义动作/字段/生命周期/边语义。

## 五、Workflow FSM（D-284，v0.4 已定，v0.6 补嵌套）

```text
idle → context_loading → executing → awaiting_result → acceptance → completed
异常：blocked / failed / cancelled；验收失败 → 返工（有上限）
```

- WorkflowDefinition 可定义 states/transitions/guards/exceptions/permissions/acceptance；agent 不能跳步/越权/自批验收。
- 与 Harness FSM **嵌套不合并**：一个 WorkflowRun 可跨多个 harness turn；harness PROCESS 不判业务验收。
- 旧 WorkflowRun 钉旧定义版本；新定义走新 generation；active run 未结束 apply 排队。
- 编辑 WorkflowDefinition 属高风险字段，需要 approvalRef。

## 六、editagent / apply / generation（D-278/D-279）

- `editagent`（architecture 组）actions：inspect/propose/create/apply/rollback/cancel。
- 非 idle apply 入目标 agent 任务队列，由 apply worker 在 idle 时处理；self-target 只能排队。
- 同一身份 + 新 generation + 前向回滚；记忆卡内容下一次 generation 生效；高风险字段 approvalRef、记忆卡不强制。
- 定义存储权威迁移、0029 schema R1、schema/view owner、approvalRef 载体、apply/FSM/Protocol registry 部署仍需 Lead/架构定。

## 七、D-215：有限 supersede

- 被 supersede（仅个人框架工作循环/验收）：只读投影 / 不定义状态集合 / 不定义转换 / 不冒充 FSM。
- 仍保留：工作流页 UI 只读、页签「工作流」、不写回/不派发、不把占位当真实状态、D-216 边约束。
- FSM 真执行 ≠ 工作流页可编辑；UI 默认保留（D-285 已确认）。

## 八、剩余 3 个待确认（默认不阻塞）

| # | 问题 | 默认 |
|---|---|---|
| R1 | ProtocolDefinition / Channel 的注册权威：谁注册/激活 Protocol、谁建 Channel、registry 放哪？ | 开发态/团队 owner（Lead 审批）；agent 不能自批 active；MVP 只 message |
| R2 | message 生命周期确认语义：是否要求 ack？失败是否自动重试？参与者离开怎么关？ | `sent` 真实发出、`delivered/processed` 由真实事件确认；不伪造 ack；失败不自动重试；参与者离开关闭 |
| R3 | Harness Contract 升级流程 owner/评审：谁提 ADR、谁批、如何验收？ | 架构 agent/architect 提 ADR，Lead 跑 R1 门禁，产品/架构 owner 批；MVP 不热改 |

> **无阻塞问题，可进入设计/实现拆分**（若 R1–R3 接受默认）。仍需 Lead/架构定：定义存储权威迁移、0029 R1、schema/view owner、approvalRef 载体、apply/FSM/Protocol registry 部署与故障恢复。**control 通信仍 BLOCKED**，不在 R1–R3 内。

## 九、MVP 不做

人工编辑器/图上拖拽、团队级/跨 agent FSM、control FSM/control 通信、Harness Contract 编辑、并行分支/子 workflow/任意代码 guard、self-target 立即 apply、同 target 并发 apply、skills/model/mode 编辑、任务板/派发日志编辑、跨团队编辑、自由文本生成定义、删除历史、直接改 JSON 定义文档、watch 自动 apply、双权威/双写、临时通信边人工编辑/隐藏、Protocol 的 control 类型。

## 十、建议阅读顺序

1. 本摘要；
2. 完整规格 §2.6（Harness Contract）、§2.7（Protocol/Channel）、§3.5（Definition vs State）；
3. 完整规格 §5.11（Workflow FSM）与 §5.11.9（双 FSM 嵌套）；
4. 完整规格 §6（D-215 有限 supersede）与 §7（剩余问题）。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-11-30 | v0.4：合入 D-282/D-283/D-284；临时边真实状态、D5 下钻、可执行 Workflow FSM；D-215 有限 supersede；剩余 R1–R3 | agent-framework-mentor（T-0087） |
| 2026-12-01 | v0.6：合入 D-285–D-291：Harness Contract（固定但不完备）、Definition vs State、Protocol/Channel 入 MVP（message-only；control BLOCKED）、Protocol→Channel→CommunicationEvent→Edge、R1–R3 更新 | agent-framework-mentor（T-0092） |
