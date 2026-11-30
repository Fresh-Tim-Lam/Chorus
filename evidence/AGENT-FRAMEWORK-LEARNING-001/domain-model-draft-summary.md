# 领域模型草案分析简报（5 分钟版）：你的理解哪里对、哪里要收紧

> **用途**：用大白话回答 D-286 草案：你对 tools / agent / 通信 / team 的直觉哪些是对的，哪些术语需要收紧，Event 与队列怎么分，下一步先写哪个 ADR/schema。**不定义 control 通信语义**（D-282 仍 BLOCKED）。
> **目标读者**：用户（主要）、Lead（转达）。
> **关联文档**：[`../../docs/research/agent-framework/domain-model-draft-analysis.md`](../../docs/research/agent-framework/domain-model-draft-analysis.md)（完整分析）、[`../../docs/research/agent-framework/editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md)（v0.4）、[`../../docs/research/agent-framework/agent-framework-mvp-design.md`](../../docs/research/agent-framework/agent-framework-mvp-design.md)（v0.2）、[`domain-model-draft-d286.md`](domain-model-draft-d286.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-215 / D-221 / D-278–D-286。
> **状态**：简报 v1（2026-11-30，agent-framework-mentor，T-0088）；只分析、不实现、不正式化；control 仍 BLOCKED。

## 一、一句话

**你的大方向是对的**：tools 是能力砖块；agent 由部件构成；通信对 agent 是事件；通信有类型；协议规定建立/进行/结束；协议有实现和文档；team 的通信结构由协议注册出来。

**要收紧的是对象层级**：RoleSpec ≠ Agent；Event ≠ Task/Apply/Communication；Team ≠ 只有 agents+channels；Channel 是对象、Edge 是投影。

## 二、你说对了什么

1. **tools 是基础能力砖块**：对。但 tool 独立注册，agent 通过“绑定”引用；不是角色自带字段。
2. **agent 先由部件构成，再组织成 team**：对。你漏了 generation/session/历史，以及 team 的成员/角色/任务维度。
3. **通信对 agent 是事件**：对。通信事件 + 通道 + 图上的边，是正确方向。
4. **通信有类型，协议管建立/进行/结束**：方向对。message 可以正式化；**control 仍 BLOCKED**。
5. **协议有封装程序和文档**：对。但要把“实现 + 文档 + 版本 + owner”正式绑定，不能只有口头约定。

## 三、四个术语要收紧

### 1）“角色规范”不要等同 agent

```text
RoleSpec（模板）        = 角色职责/默认 tools/必读/验收模板，可复用
PersonalFramework（实例）= 这个 agent 的身份/画像/tools/必读/WorkflowDefinition/记忆卡引用
Agent（运行实例）       = 稳定 agentId + generation + session + 历史
```

- 改 RoleSpec 不会自动改已有 agent（避免“模板一改全部静默变”）；要显式 apply 到目标 agent，生成新 generation。

### 2）“事件/任务”不要混

- **Event** = 发生了什么（不可变事实）。
- **Task** = 要做什么（工作项，有 owner/status/evidence）。
- **ApplyChange** = 要改什么（定义变更）。
- **CommunicationEvent** = 一次通信（message/control）。

**agent 队列里放的是“带类型的队列项”**（task / apply request / communication），不是裸 Event；三种队列项各有自己的状态机。

### 3）“team = agents + channels”不够

```text
Team = members（agent）
     + roles（RoleSpec）
     + channels（Protocol 注册实例）
     + tasks（工作项）
     + protocols（团队采用/允许的协议）
```

- 架构图只是 Team/Agent/Channel/通信事件的**投影**，不是 Team 本体。

### 4）“channel”不是 edge

```text
Protocol（规则） → Channel（注册实例/管道） → CommunicationEvent（一次通信） → Edge（图上的边）
```

- Protocol 规定规则；Channel 是管道对象；Event 是发生的事实；Edge 是投影。
- 关闭通道/通信 → 边按真实状态消失（D-282，无 5 分钟保留）。

## 四、Event 与三类队列（关键）

| 东西 | 是什么 | 放在哪 | 不是什么 |
|---|---|---|---|
| **Event** | 事实信封（发生了什么） | 事件流（按 category/scope 分流） | 不是队列项本身 |
| **Task** | 工作项 | agent 工作队列 | 不是 Event；不是 apply |
| **ApplyChange** | 定义变更 | agent apply 队列（D-279） | 不是 Task；不是通信 |
| **CommunicationEvent** | 一次消息/控制通信 | agent 收件箱 | 不是 Task；不是 apply |

- 可以共用一个 Event 信封，但必须用 **`category` + `type` + `scope` + `stream`** 分流：communication / work / workflow / change / lifecycle。
- 不要“订阅所有事件再猜类型”，也不要把 communication 事件混进 work 流；队列项必须带 `itemKind` 并引用对象 id。

## 五、对象层级（简化）

```text
L0 事实：Event（所有对象的变化都写事件）
L1 能力：ToolDefinition → ToolBinding → Agent
L2 模板：RoleSpec、Protocol、WorkflowDefinition、PersonalFrameworkDefinition
L3 实例：Agent（identity+generation）、Team、Channel
L4 工作/变更：Task → WorkflowRun；ApplyChange
L5 投影：Agent 队列、架构图、个人视图、任务板
```

关系记住三句话：

1. **Task 是“要做什么”，WorkflowRun 是“正在怎么执行”**；
2. **ApplyChange 是“改定义”，不是工作任务**；
3. **Channel 注册后才有通信结构，架构图只是投影**。

## 六、通信四层与 control 的位置

- **Protocol**：规则/契约（通信类型、参与方、建立/进行/结束、版本、文档、实现引用）。
- **Channel**：协议绑定实例（参与方、状态、配置）。
- **CommunicationEvent**：一次 message/control 事件。
- **Edge**：图上的投影（永久通道 ≈ open channel；消息 ≈ ephemeral；控制 ≈ until-closed）。
- **control**：将来会落在 **Protocol（规则）/ Channel（实例）/ Event（观测）** 三层；但 D-282 仍 BLOCKED，动作、字段、生命周期、边语义都未定义，本简报不补。

## 七、下一步先写哪个 ADR/schema

**先写 P0：Domain Event 信封 + Agent Queue 类型**（Event/Task/ApplyChange/CommunicationEvent 的边界、category/stream/scope）。

理由：这是你草案里最大的混淆点，也是所有后续 schema 的地基；不先定，Protocol/Channel/Team 都会继续混。

之后顺序：

1. **P0** Event/Queue（ADR + schema）；
2. **P1** Protocol/Channel（先 message；control 只占位，保持 BLOCKED）；
3. **P2** RoleSpec vs PersonalFramework vs Agent/Generation；
4. **P3** Team 定义（members/roles/channels/tasks/protocols）；
5. **P4** WorkflowRun / ApplyChange 正式化（v0.4 已有语义）。

## 八、最多 3 个待确认问题

| # | 问题 | 默认 |
|---|---|---|
| Q1 | 是否接受「Event 是事实；agent 队列是带类型队列项（Task/Apply/Communication）；三者不是同一对象」？ | 接受；Event 统一信封但不混流 |
| Q2 | 是否接受「RoleSpec（模板）→ PersonalFramework（实例）→ Agent（identity+generation）」三层，以及 Team = members+roles+channels+tasks（不只是 agents+channels）？ | 接受；模板变更不自动改已有 agent |
| Q3 | 是否同意正式化顺序：先 Event/Queue ADR，再 Protocol/Channel（仅 message，control BLOCKED），最后 RoleSpec/Team？ | 同意；P0 先写 Event/Queue |

> control 通信**不在 Q1–Q3 内**：仍 BLOCKED；将来会落在 Protocol/Channel/Event 三层，但动作/字段/生命周期未定义，本文不补。

## 九、建议阅读顺序

1. 本简报；
2. [`domain-model-draft-analysis.md`](../../docs/research/agent-framework/domain-model-draft-analysis.md) §2（逐项对照）与 §4（Event/队列）；
3. 同文 §3（对象层级）、§5（Protocol/Channel）、§8（正式化优先级）。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-11-30 | 首版：D-286 草案核对、四个术语收紧、Event/队列区分、Protocol/Channel/Team 层级、P0–P4 正式化顺序、Q1–Q3 | agent-framework-mentor（T-0088） |
