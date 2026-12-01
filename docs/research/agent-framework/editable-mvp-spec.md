# 自迭代 MVP 可执行规格：Harness Contract + 架构图 + editagent + Workflow FSM + Protocol/Channel + 治理/通知

> **用途**：把 D-277–D-301 的拍板收敛为可执行规格：Harness Contract、架构图/团队框架视图语义、个人框架视图、可执行 Workflow FSM、`editagent` 工具契约、apply 队列/idle/generation 记忆连续性、审批/审计/回滚、ProtocolDefinition/Channel（message-only，含 meta channel）、治理角色/通知/拍板/comment/热改名，以及与 D-215 的有限 supersede 关系。本文是**规格提案**，不是实现，也不是对用户术语的最终拍板。
> **目标读者**：用户（确认剩余拍板点）、Lead（人-agent 沟通/转达）、team-architect（架构 leader/审批）、product-architect / dev-implementer（schema/实现）、design-lead（通知/拍板/视图）。
> **关联文档**：[`README.md`](README.md)、[`harness-state-machine-mapping.md`](harness-state-machine-mapping.md)、[`living-shell-layer-model.md`](living-shell-layer-model.md)、[`professional-terminology.md`](professional-terminology.md)、[`domain-model-draft-analysis.md`](domain-model-draft-analysis.md)、[`editable-mvp-options.md`](editable-mvp-options.md)、[`agent-framework-mvp-design.md`](agent-framework-mvp-design.md)、[`../../../todo/decisions.md`](../../../todo/decisions.md) D-215 / D-221 / D-223 / D-230 / D-233 / D-238 / D-277–D-300、[`../../design/0026-agent-workflow-tab.md`](../../design/0026-agent-workflow-tab.md)、[`../../design/0029-tool-registry.md`](../../design/0029-tool-registry.md)、[`../../../todo/requests.md`](../../../todo/requests.md)、[`../../../todo/plan.md`](../../../todo/plan.md) §通信边/control、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/)。
> **状态**：规格 v0.8（2026-12-01，agent-framework-mentor，T-0096）；**提议，未实现**；未改 `src/`、`tests/`、`todo/`、`decisions`、任务状态、索引；AGENTS.md 属人写域，未改。v0.1 为 T-0082 学习/选项；v0.2 为 T-0083 D-277 收敛；v0.3 合入 D-279/D-280/D-281；v0.4 合入 D-282/D-283/D-284；v0.5 为 harness-first/术语边界中间输入（未发布正文）；v0.6 合入 D-285–D-291；v0.7 合入 D-292–D-300；v0.8 合入 D-301（R1–R3 闭合，执行 owner=team-architect，AGENTS 未改）。历史章节不删除，变更记录 append-only。

## 0. 依据、范围与假设

### 0.1 已拍板（D-277 / D-279 / D-280 / D-281 / D-282 / D-283 / D-284 / D-285–D-301）

```text
D-277（目标）：
1. 编辑定义并应用到运行态。
2. 团队架构视图 + 个人框架视图，两者都做。
3. MVP 暂不做人工编辑器，只暴露 agent-facing 接口；人通过 agent 间接修改。
4. apply 时机：目标 agent 必须待命才立即生效；说明记忆连续性。
5. 个人框架 MVP 单元：身份画像 + tools + 上下文必读 + 工作循环/验收 + 记忆卡。

D-279 / D-278（工具与 apply）：
1. 非 idle 不直接拒绝：作为事件进入目标 agent 的任务队列。
2. 同一 agent 身份 + 新 generation；回滚采用前向回滚。
3. 高风险字段需要 approvalRef；记忆卡暂不强制（可审计、不阻塞）。
4. agent-facing 工具名 = editagent，属于 architecture 组，替代候选 chorus.framework。

D-280 / D-281（架构语义）：
1. 范围 = Chorus 开发态内部现有 agent；不包含任务团队 agent、retired/历史 generation（默认不进主图）。
2. 节点 = member 实例粒度；一个 agent 圆角框 = 一个节点。
3. 边 = agent 间通信；可永久、可临时；架构界面必须实时正确显示。
4. 已知通信类型 = 消息通信、控制通信；行为尚未设计完，必须可扩展。
5. 架构不是人工画图，不是可选视图，而是 Chorus 高度封装框架下按设计自动推导出的可交互界面；agent 在后端按程序设定调用接口编辑/创建 agent，图随设计行为自动更新。

D-282（通信/实时）：
1. 临时通信边按真实状态显示：行为注册通信即出现，关闭即消失；不做“关闭边保留 5 分钟”的人工语义；MVP 预计不出现临时通信，不为假想行为造语义。
2. 实时 = 事件驱动 + 断线重同步；不承诺固定毫秒。
3. control 通信语义仍 BLOCKED；本文不定义。

D-283（单 agent 设计确认）：
1. D1 确认：同一身份 + 新 generation 是 agent 变化单位。
2. D2 确认：五类单元按定义/运行态/历史/apply 分层。
3. D4 确认：元数据原地、组成变更新 generation、记忆卡下一次 generation 生效。
4. D5 确认/修正：架构图成员节点下钻到 agent 页，并在 agent 页显示个人框架视图。

D-284（D3 最终选择）：
个人框架的工作循环/验收不是声明式 SOP，而是由系统真正执行的 Workflow FSM：
状态集合、转换规则、守卫、异常、权限、审计、回滚进入 MVP 语义。
该决策仅 supersede D-215 中“工作循环/验收只读投影 / 不定义状态集合与转换 / 不冒充 FSM”的语义边界；
D-215 对“工作流页 UI 只读”的约束仍需单独决定保留或改写，本文不自行扩大 supersede。

D-285 / D-286 / D-287（范围与领域）：
1. D-285：v0.4 的 R1–R3 用户接受默认；D-215 UI 继续只读，Workflow FSM 在后端执行。
2. D-286：用户领域模型草案（tools / 事件任务队列 / 角色规范 / agent / protocol / channel / team）。
3. D-287：正式化顺序 Q3 同意（Event/Queue → Protocol/Channel → RoleSpec/Team）；Q1/Q2 待继续澄清。

D-288 / D-289 / D-290（harness 与术语）：
1. D-288：单 agent harness（PENDING/REQUEST/WAIT/CALL/PROCESS、CI/TCRR/ERR、节律器、状态探针、watcher）作为 P0 运行时底座；与 Workflow FSM 分层，不合并。
2. D-289：Q1 harness-first 同意；Q2 追问命名；Q3 提出“生命躯壳/框架封装/智能表现”层级。
3. D-290：接受 `TurnState` / `WorkflowRunState` 内部命名；明确“State 不可直接编辑，Definition 可编辑”；Harness Contract 在 MVP 程序固定。

D-291（本版核心修正）：
1. `WorkflowDefinition` **可以定义**工作流状态/转换/守卫/异常/权限/验收；不可手改的是 `TurnState` / `WorkflowRunState` 等**运行态实例**。
2. Harness 五状态内核 MVP **程序固定、但不声称完备**；若架构 agent 发现需要新状态，走 **ADR + 代码**，不走 `editagent`。
3. MVP **不开放** Harness Contract / Turn scheduling rules 编辑；开放 `WorkflowDefinition` / `PersonalFrameworkDefinition`。
4. **ProtocolDefinition / Channel 进入 MVP 必做层**（否则 Chorus 无法通信与自迭代）；Protocol MVP **只做 message**；control 通信仍 **BLOCKED**。

D-292（Protocol/meta channel 用户原文）：
1. ProtocolDefinition 由开发态/团队 owner 注册；Channel 看情况注册。
2. MVP 使用 **meta channel**：所有 agent 可自由注册；发起者不需先发建立 channel 请求，可直接向允许该协议的 agent 注入 CI（ContentInput）事件；channel 只传文本。
3. 可选文本前缀含协议 id/名称/规范；协议设计事件 MVP 先点到点，群组/协议 agent 后续。
4. 区分“自然语言规范”（只能靠 agent 记忆遵守）与“底层/框架规范”；发现底层不支持时提事件完善协议层。
5. R2：meta channel 发起者自行决定是否接收确认/失败；确认影响上下文可按需；失败可能需要重传。

D-293–D-298（治理/通知/comment/热改名）：
1. D-293：Lead 只做人-agent 沟通；架构设计审批交架构团队 leader；架构 leader 须规范通知用户。
2. D-294：通知/拍板同一父类对象的不同子类，UI 各自设计但复用；MVP 文本通知；用户可 comment、拖拽选字 comment。
3. D-297：一个通知/拍板内 comments 聚合注册成**一个事件**，分发给对应 owner；MVP 只做通知/拍板。
4. D-298：agent name = display name，可热改；稳定 `agentId` 不变；历史按 id 追溯。

D-299–D-300（治理最终裁决）：
1. 当前开发 Lead 也只做人-agent 沟通；**执行 owner 另设**（D-301 已裁决 team-architect 兼任，见下）。
2. 架构 leader = team-architect；当前宿主 `spawn_teammate` 仅 Team Lead 可调，故“team-architect 提需求、Lead 代 spawn”是**宿主限制下的过渡**，不代表 Lead 恢复派发/审批/收口职责。
3. Chorus 产品 MVP 目标：agent 可自由招募，不必经过 Lead。
4. agent `displayName` 热改、`agentId` 稳定、历史按 id。

D-301（R1–R3 闭合）：
1. 执行 owner = **team-architect 兼任**，负责派发、门禁、收口、审计；Lead 只做人-agent 沟通。
2. 架构 leader 的规范通知落在 **Chorus 通知/拍板模块**。
3. 通知/拍板 comment：`ownerAgentId` 必填、缺失标 `UNROUTED_ATTENTION`；拖拽锚点 `start/end/quote`。
4. 产品规格无阻塞，可进入设计/实现拆分；AGENTS.md 属人的写域，Agent/Lead 不自行改。
```

### 0.2 现行约束（不可绕过）

- **D-215（部分）**：工作流页仍默认只读（查看/筛选/缩放 + 悬浮详情）、不写回、不派发；其**语义**“不定义状态集合/转换、不冒充 FSM”仅在 **agent 个人框架工作循环/验收** 范围被 D-284 supersede（逐条见 §6）。
- **D-216**：有真实源前不画 Agent 详情入边/出边；本架构图通信边有独立真实源，不复用 detail-edges（§6.3）。
- **D-221**：tools 是独立能力砖块；角色只引用 tool ID / 能力集合；区分 primitive 与 chorus-wrapped。
- **D-223**：wrapped tool 粗细分级（粗组 + 细操作）。
- **D-230**：高风险工具在**绑定**时提审，调用时按已批准绑定放行；D-279 将具体变更审批限定为**高风险字段**，记忆卡不强制。
- **D-233 / D-238**：per-agent 绑定权威在 `team/agent-bindings.json`；必须通过封装 writer 接口写入/审计/回滚，**不得直接改文档对象**。
- **D-282**：临时边按真实状态（不加人工保留窗口）；实时事件驱动 + 断线重同步；control 仍 BLOCKED。
- **D-288 / D-291（harness）**：单 agent harness 是 P0 运行时底座；五状态内核 MVP 程序固定，但**不声称完备**；升级走 ADR + 代码。
- **D-291（Protocol/Channel）**：ProtocolDefinition/Channel 是 MVP 必做层；Protocol 只做 **message**；control 仍 BLOCKED。
- **D-292（meta channel）**：ProtocolDefinition 由开发态/团队 owner 注册；Channel 看情况注册；meta channel 所有 agent 可自由注册；发起者可直接注入 CI，不需建立请求事件；channel 只传文本；control 不注册/不启用。
- **D-293–D-300（治理）**：Lead 只做人-agent 沟通；架构审批交 team-architect；执行 owner 另设（待裁决）；当前宿主 spawn 仅 Team Lead 可调，代 spawn 是过渡；通知/拍板父类对象+子类；comment 聚合为一个事件分发；displayName 热改、agentId 稳定、历史按 id。
- **L13**：禁止补丁式设计/双语义；语义变更革命式替换，历史只在证据/ADR 保留。

### 0.3 本规格的假设（需用户确认，见 §F）

- **A1**：范围按 D-281 落为 **Chorus 开发态内部现有 agent**；`architecture.scope = "development"`，不把 `chorus-dev` 任务团队并入主图。
- **A2**：视图是**只读**的；本 MVP 不提供任何人类编辑 UI，编辑只通过 agent 调用 `editagent`。
- **A3**：apply 的调用者可以是任意被授权 agent；**目标为调用者自身时只能排队**（等它下次 idle 由 apply worker 处理），不能立即生效。
- **A4**：定义存储是实现细节；**`editagent` 是唯一写入路径**，视图从「定义存储 + 运行时投影 + 事件流」派生；不允许直接改 JSON/Markdown 定义文档。
- **A5**：记忆连续性 = **同一 agent 身份 + 新 generation + 前向回滚**（D-279 已确认，§D.8）。
- **A6**：架构图是**语义投影**，不是可选显示模式、不是人工画布；节点/边由定义与通信事件自动推导；UI 交互限定为选择/缩放/筛选/详情（不写回）。
- **A7**：非 idle 的 apply 进入**目标 agent 的任务队列**；队列由架构 apply worker 在目标 idle 时处理（§D.4）。
- **A8**：临时通信边只按真实状态显示与关闭，不设人工保留窗口（D-282）；本文旧 v0.3 的“最近 5 分钟”默认已作废。
- **A9**：个人框架视图在 **agent 页**内展示；入口 = 团队架构图成员节点下钻（D-283 D5）。
- **A10**：工作循环/验收是**可执行 Workflow FSM**（D-284）：系统按定义推进状态，不是只要 agent 看的说明书；本文 §5.11 定义最小 schema。
- **A11**：D-215 UI 只读条款默认保留；只有用户另行决定改写时才动 UI（§6）。
- **A12**：`WorkflowDefinition` **可以定义**工作流状态/转换/守卫/异常/权限/验收；不可手改的是 `TurnState` / `WorkflowRunState` 等**运行态实例**（§3.5）。
- **A13**：Harness 五状态内核 MVP **程序固定、但不声称完备**；新增/修改状态走 **ADR + 代码**，不通过 `editagent`，也不开放 Harness Contract 编辑（§2.6）。
- **A14**：ProtocolDefinition / Channel 是 **MVP 必做层**；Protocol 只做 **message**，control 仍 BLOCKED；Channel/CommunicationEvent 投影到 Architecture Edge（§2.7）。
- **A15**：MVP 可编辑范围 = `WorkflowDefinition` / `PersonalFrameworkDefinition`（+ RoleSpec/TeamDefinition 后续 ADR；Harness Contract 不开放）。
- **A16**：meta channel 是 MVP 的 message-only 通信简化：所有 agent 可自由注册；发起者直接向允许该协议的 agent 注入 CI；不先发建立请求事件；channel 只传文本；可选文本前缀含协议 id/名称/规范（§2.8）。
- **A17**：协议设计事件 MVP 先点到点；“协议 agent / meta group”不进入 MVP，后续按需 ADR（§2.8）。
- **A18**：Lead 只做人-agent 沟通；架构设计审批归 team-architect（架构 leader），且须规范通知用户；执行 owner 另设（待裁决，§9）。
- **A19**：通知/拍板是同一父类对象的不同子类；MVP 文本通知；comment 聚合为一个事件分发给对应 owner；拖拽选字 comment 进入 MVP（§9.2）。
- **A20**：agent `displayName` 可热改，稳定 `agentId` 不变，历史/路由按 id 追溯（§9.3）。
- **A21**：当前宿主 `spawn_teammate` 仅 Team Lead 可调；team-architect 提需求、Lead 代 spawn 是过渡，不代表 Lead 恢复派发/审批/收口（§9.1）。

## 1. 结论摘要

1. **范围（D-281）**：只看 Chorus 开发态内部现有 agent；节点 = member 实例；不把任务团队 agent、retired/历史 generation 画进主图。架构不是可选视图，而是按设计自动推导的语义投影。
2. **两个视图、两套 schema、一个共同信封**：团队架构图（节点/边）+ 个人框架视图；共享 `schema/viewKind/generatedAt/status/target/sources` 信封和 `agentId` 关联。个人视图挂在 agent 页，由架构图成员节点下钻（D-283 D5）。
3. **团队架构图**：节点来自开发态 member 实例；边来自 agent 间通信（永久 + 临时），已知类型 `message` / `control`，可扩展；边按真实状态 open/close，不设人工保留窗口（D-282）；图带 `graphRevision`，事件驱动实时更新 + 断线重同步。
4. **个人视图**按 D-277 的五类单元组织：身份画像、tools、上下文必读、工作循环/验收、记忆卡；每项带来源、层（declared/runtime/history）、状态（present/explicit-none/unknown/failed）。
5. **工作循环/验收 = 可执行 Workflow FSM（D-284）**：定义状态、转换、守卫、异常、权限、审计、回滚；系统按状态机推进真实任务，不再只是声明式 SOP。最小 schema 见 §5.11。
6. **接口是 `editagent`**：属于 `architecture` 工具组，是 D-221 意义上的 chorus-wrapped tool；承担 inspect/propose/apply/rollback/create/cancel；替代候选 `chorus.framework`。
7. **非 idle 不拒绝**：apply 作为事件进入目标 agent 的任务队列，由 apply worker 在目标 idle 时处理；目标为调用者自身时只能排队。
8. **记忆连续性（D-279）**：同一 agent 身份 + 新 generation；团队分配类 in-place 同 generation；个人组成类新 generation（记忆卡 + 有界摘要续接）；回滚 = 前向回滚。
9. **审批**：工具绑定审批（D-230）+ **高风险字段**变更审批（approvalRef）；高风险字段包括工作循环/验收 FSM 定义；记忆卡（P2）可审计但不强制 approvalRef。
10. **D-215 有限 supersede（D-284）**：仅“agent 个人框架工作循环/验收”的只读投影 / 不定义状态集合与转换 / 不冒充 FSM 三类语义条款被 supersede；工作流页 UI 只读、页签名、不写回/不派发等条款默认保留，需用户另行决定才改（§6）。
11. **Harness Contract（D-288/D-291）**：单 agent turn-level harness 是 P0 运行时底座；MVP 五状态内核/调度规则程序固定、**不声称完备**；升级走 ADR+代码，不开放给 `editagent`（§2.6）。
12. **Definition ≠ State（D-291）**：`WorkflowDefinition` 可定义状态/转换/守卫/异常/权限/验收；`TurnState`/`WorkflowRunState` 等运行态实例不可直接编辑；可编辑范围 = WorkflowDefinition/PersonalFrameworkDefinition（§3.5）。
13. **Protocol/Channel 入 MVP（D-291）**：ProtocolDefinition（message-only）+ Channel + CommunicationEvent → Architecture Edge 是 MVP 必做层；control 仍 BLOCKED（§2.7）。
14. **Meta Channel（D-292）**：所有 agent 可自由注册；发起者直接向允许该协议的 agent 注入 CI，不需建立请求事件；只传文本；可选协议前缀；ack/failure 由发起者按需；control 不注册/不启用（§2.8）。
15. **治理（D-293–D-300）**：Lead 只做人-agent 沟通；架构审批归 team-architect；执行 owner 另设（待裁决）；当前宿主 spawn 仅 Lead 可调，代 spawn 是过渡；产品目标是 agent 自由招募（§9.1）。
16. **通知/拍板/热改名（D-294–D-300）**：通知/拍板同父类不同子类；MVP 文本通知+comment/拖拽选字；comments 聚合为一个事件分发 owner；displayName 热改、agentId 稳定、历史按 id（§9.2/§9.3）。
17. **D-301 闭合 R1–R3**：执行 owner = team-architect 兼任（派发/门禁/收口/审计）；Lead 只沟通；架构通知落 Chorus 通知/拍板模块；comment ownerAgentId 必填、缺失标 UNROUTED、锚点 start/end/quote。**产品规格无阻塞，可进入设计/实现拆分**；AGENTS.md 属人写域，未改。

## 2. A. 团队架构图 / 团队框架视图 schema（development architecture）

> D-281：这不是「可选视图」，而是开发态 agent 语义结构的投影。节点=member 实例；边=agent 间通信（永久/临时）；图随 `editagent` 与通信事件实时增量更新。

### 2.1 共同信封

```jsonc
{
  "schema": "chorus/framework-view/v1",
  "viewKind": "team",
  "generatedAt": "RFC3339",
  "status": "present | explicit-none | unknown | failed",
  "target": {
    "teamScope": "development",
    "teamId": "development",
    "definitionRevision": 12,
    "graphRevision": 87,
    "lastEventSeq": 4521
  },
  "sources": [
    { "kind": "definition | runtime | history", "path": "workspace-relative-or-api", "observedAt": "RFC3339", "sha256": "optional" }
  ],
  "warnings": ["roster-drift", "source-conflict", "..."],
  "sections": {
    "identity": {}, "roles": [], "members": [], "groups": [], "topology": {},
    "protocols": {}, "tasks": {}, "dispatch": {}, "integrity": {}, "apply": {},
    "architecture": { "nodes": [], "edges": [], "queue": [] }
  }
}
```

> 规则：每个 section/字段都带 `state`、`layer`（declared/runtime/history）、`source`。字段缺失写 `unknown`，不推断；`explicit-none` 与 `unknown` 必须分开（沿用 0029 honest states）。
>
> `teamScope` 在 v0.3 收敛为 `development`（D-281）；预留 `task` 字段但主图不并入任务团队 agent。`teamId = development` 是**视图层稳定 id（候选）**，因为现有 developmentTeam 是数组、没有团队实体 id；若宿主能给出 root session id，用它作 `runtimeSessionId`。
>
> `graphRevision` 是架构投影版本（每次节点/边/队列变化 +1）；`lastEventSeq` 是当前投影已消费的最后事件序号，用于断线重连与增量同步（§2.5.4）。

### 2.2 字段表（现行可证 / 规划）

| 路径 | 含义 | 类型 | 现行来源（可证） | 层 | MVP 状态 |
|---|---|---|---|---|---|
| `identity.id` / `name` / `status` | 团队标识、名称、状态 | string | `.chorus/workspace.json`（workspace / taskTeam） | declared | present |
| `identity.source` | 该团队事实从哪来 | string | workspace.json `source` 字段 | declared | present |
| `roles[]` | 角色模板集合 | array | `team/roles/manifest.json` | declared | present |
| `roles[].roleId/specPath/memoryCardPath/writeScopes/requiredReads` | 角色规范与写域 | object | manifest | declared | present |
| `members[]` | 成员行 | array | workspace.json + `list_agents`/`team_snapshot` + manifest | declared + runtime | present（合并来源，需 provenance） |
| `members[].agentId/name/roleId/domain/phase` | 成员身份与阶段 | string | workspace.json；运行时 phase 来自 Team 投影 | declared/runtime | present |
| `members[].runtimeStatus` | running / inactive / provisioning / failed | string | `list_agents` | runtime | present（若宿主可读） |
| `members[].model/modelSource/mode` | 模型与 spawn 档位 | string | Team roster 投影 / dispatch-log（mode） | runtime/history | partial（mode 仅日志） |
| `members[].writeScopes` | 该成员写域（来自角色模板） | string[] | manifest；运行时任务另有 advisory writeScopes | declared | present（注明非锁） |
| `members[].generation` | 个人框架 generation | integer | 规划：定义存储 + generation 表 | declared | planned |
| `members[].toolsSummary` | 绑定工具数/最高风险 | object | `team/agent-bindings.json` + tools.json | declared | present（只读摘要） |
| `groups[]` | 工作组 | array | 规划；AGENTS §2 只有「研讨小组」概念 | declared | planned |
| `groups[].groupId/quota/seminar/members/leaderId` | 组字段 | object | 规划；参考 DSH TEAM-SPEC | declared | planned |
| `topology.permanentEdges[]` | 设计态永久通信关系（谁可向谁发消息/控制；允许通道） | array | 规划：定义存储的 communication settings | declared | planned |
| `architecture.nodes[]` | 架构节点（= member 实例） | array | member 行 + runtime 投影 | declared/runtime | present |
| `architecture.nodes[].nodeId/agentId/name/roleId/domain/group/runtimeStatus/generation` | 节点字段 | object | workspace/manifest/list_agents/generation 表 | declared/runtime | present（generation planned） |
| `architecture.edges[]` | 架构边（通信） | array | 永久边：定义存储；临时边：通信事件流 | declared/runtime | present（message/control 首版） |
| `architecture.edges[].edgeId/type/from/to/lifetime/state/correlationId/openedAt/closedAt/sourceEvent` | 边字段 | object | 见 §2.5 | runtime/declared | present（可扩展） |
| `architecture.queue[]` | apply 队列事件（目标非 idle 时） | array | 规划：apply 队列 | runtime | planned |
| `architecture.lastEventSeq/graphRevision` | 投影版本与事件位点 | integer | 事件流/投影 | runtime | present（实现时） |
| `protocols.contractVersion/contractPath` | 插件契约版本与路径 | string | `team/plugin-contract.json` | declared | present |
| `protocols.registryStatus` | configured / missing / invalid | string | `team/protocols.json` 是否存在/可解析 | declared | present |
| `protocols.entries[]` | 协议条目（id/version/enforcement/owner/scope/checks） | array | `team/protocols.json`（当前缺失） | declared | explicit-none/unknown |
| `tasks.source` | 任务板来源 | string | DSH 宿主任务板 / `.chorus/tasks/board.jsonl` | declared | present（双模型需标注） |
| `tasks.total/byStatus/byOwner/lastUpdated` | 任务计数与最近更新 | object | 任务板 API / 文件 | runtime | present（只读摘要，不嵌任务正文） |
| `dispatch.path/lastTs` | 派发日志入口与最近一行 | string | `team/dispatch-log.jsonl` | history | present |
| `integrity.rosterDrift[]` | 四源不一致告警 | array | 对照 workspace.json / manifest / list_agents / AGENTS | derived | present（只报警，不自动修） |
| `integrity.missingSources[]` | 缺失来源 | array | 读取失败/文件缺失 | derived | present |
| `apply.definitionRevision/lastChange/pendingChange` | 定义版本与变更状态 | object | 规划：定义存储 + 变更台账 | declared | planned |

> **状态列读法**：`present` = 现有来源可直接算出；`partial` = 有部分来源/需派生；`planned` = 当前没有机器源，字段先由 MVP 定义存储首次承载（**不等于 MVP 视图必须实现**；团队视图的组/配额是否进 MVP 由实现范围决定，未实现时显示 `unknown/未配置`，不画假数据）。
>
> v0.3 修订：`topology.edges` 的旧「规划关系边」拆成 **`topology.permanentEdges`（设计态通信设定）** 与 **`architecture.edges`（实时通信边）**；架构边不是「拓扑示意」，而是 D-281 要求的语义结构投影。

### 2.3 视图示例（illustrative，不是真实数据）

```jsonc
{
  "schema": "chorus/framework-view/v1",
  "viewKind": "team",
  "generatedAt": "2026-11-30T06:10:00Z",
  "status": "present",
  "target": { "teamScope": "development", "teamId": "development", "definitionRevision": 12, "graphRevision": 87, "lastEventSeq": 4521 },
  "sections": {
    "identity": { "id": "development", "name": "Chorus 开发态团队", "status": "active", "state": "present", "layer": "declared", "source": ".chorus/workspace.json" },
    "members": [
      { "agentId": "lead", "name": "lead", "roleId": "lead", "domain": "coordination", "phase": "active", "runtimeStatus": "inactive", "state": "present", "sources": [".chorus/workspace.json", "team/roles/manifest.json"] },
      { "agentId": "dev-implementer", "name": "dev-implementer", "roleId": "dev-implementer", "domain": "core", "phase": "active", "runtimeStatus": "running", "state": "present", "sources": [".chorus/workspace.json", "team/roles/manifest.json"] }
    ],
    "groups": { "items": [], "state": "unknown", "note": "运行时组对象未实现；unknown ≠ explicit-none" },
    "topology": { "permanentEdges": [], "state": "unknown", "note": "设计态通信设定尚未建模；不是 explicit-none" },
    "protocols": { "contractVersion": 10, "registryStatus": "missing", "entries": [], "state": "unknown", "note": "注册表缺失；不是 explicit-none" },
    "integrity": { "rosterDrift": ["workspace.json 8 vs manifest 12"], "state": "present" },
    "architecture": {
      "nodes": [
        { "nodeId": "agent:lead", "agentId": "lead", "name": "lead", "domain": "coordination", "runtimeStatus": "inactive", "generation": 3, "state": "present" },
        { "nodeId": "agent:dev-implementer", "agentId": "dev-implementer", "name": "dev-implementer", "domain": "core", "runtimeStatus": "running", "generation": 2, "state": "present" }
      ],
      "edges": [
        { "edgeId": "msg:ann-1", "type": "message", "lifetime": "ephemeral", "state": "open", "from": "lead", "to": "dev-implementer", "correlationId": "message-123", "openedAt": "2026-11-30T06:09:58Z", "closedAt": null, "sourceEvent": "communication/message.sent" },
        { "edgeId": "ctrl:req-7", "type": "control", "lifetime": "until-closed", "state": "open", "from": "lead", "to": "dev-implementer", "correlationId": "control-7", "openedAt": "2026-11-30T06:10:00Z", "closedAt": null, "sourceEvent": "communication/control.requested" }
      ],
      "queue": [
        { "queueEventId": "apply-9", "changeId": "chg-9", "target": "dev-implementer", "state": "queued", "requestedAt": "2026-11-30T06:09:57Z" }
      ]
    }
  }
}
```

### 2.4 团队视图的读法

- **两层来源不能静默合并**：`members[]` 的 declared 字段来自 workspace/manifest，runtime 字段来自 Team 投影；同一字段两个来源冲突时，标 `source-conflict` 警告，取 runtime 为运行事实、declared 为定义事实，不二选一藏起来。
- **视图只读**：任何 section 不提供 `edit`/`apply` 字段；编辑通过 `editagent`（§C）；架构图 UI 只做选择/缩放/筛选/详情。
- **`status` 是视图整体状态**：`failed` 时仍返回可读部分 + `warnings`，不白屏、不伪造。
- **架构不是可选视图**：`architecture` 是语义结构投影；UI 可以有不同布局/缩放，但不能把节点/边当作“手工画出来的示意图”。

### 2.5 架构图语义（D-281）

#### 2.5.1 节点 = member 实例

```jsonc
{
  "nodeId": "agent:<agentId>",      // 以 member 实例为粒度，不以 role 模板为节点
  "agentId": "dev-implementer",
  "name": "dev-implementer",
  "roleId": "dev-implementer",       // 展示用，不是节点主粒度
  "domain": "core",
  "group": null,
  "runtimeStatus": "running | inactive | provisioning | failed",
  "generation": 2,
  "toolsSummary": { "count": 8, "riskMax": "high" },
  "state": "present | unknown | failed",
  "sources": ["..."]
}
```

规则：

- 只画 **Chorus 开发态内部现有 agent**；retired 成员、历史 generation、`chorus-dev` 任务团队 agent 默认不进主图（可在未来“历史/任务团队”视图另开，不影响主图）。
- 一个 agent 圆角框 = 一个节点；role 模板不是节点。一个 agent 的多个 generation 不拆成多个节点；节点显示当前 active generation。
- 节点必须能区分 `runtimeStatus`（running/inactive 等）；`inactive` ≠ retired。
- 节点新增/删除由 `editagent` 的 create/retire 或运行时 roster 变化驱动，不手工拖入。

#### 2.5.2 边 = agent 间通信

```jsonc
{
  "edgeId": "message:<messageId> | control:<controlId> | perm:<relationId>",
  "type": "message | control | <future-type>",
  "lifetime": "permanent | ephemeral | until-closed",
  "state": "open | closed",
  "from": "<agentId>",
  "to": "<agentId>",
  "correlationId": "<messageId/controlId/relationId>",
  "summary": "≤N 字、无正文/无密钥",
  "openedAt": "RFC3339",
  "closedAt": "RFC3339|null",
  "closeReason": "delivered | processed | responded | timeout | revoked | design-removed",
  "sourceEvent": "<event-type>@<seq>",
  "stateConfidence": "observed | derived | unknown"
}
```

边的三类生命周期：

| lifetime | 来源 | 建立 | 消失 | 用途 |
|---|---|---|---|---|
| **permanent** | 定义存储的通信设定 / 协议（谁可向谁发消息/控制、允许通道） | `editagent` 写入或定义加载 | 设计删除/撤销（`design-removed`） | 表达长期协作关系 |
| **ephemeral** | 单次通信事件（消息） | `communication/message.sent` | 真实关闭事件（`delivered`/`processed`/`revoked`） | 表达“正在发生的消息” |
| **until-closed** | 有请求-响应的控制通信 | `communication/control.requested` | `responded/cancelled/timeout/revoked` | 表达“正在进行的控制” |

- 已知类型只有 `message`、`control`；**类型可扩展**：新增类型需注册 `edgeType`（type id、lifetime 策略、必需字段、open/close 事件、审计口径）；未注册类型不得静默丢弃，渲染为 `unknown-type` 并告警。
- 边不承载消息正文/密钥；“摘要”只允许声明式短文本，详情走只读回链。
- 同一条消息/控制只生成一条边（按 `correlationId` 幂等）；重复投递/重试不重复建边。
- **D-282 口径**：边按真实状态显示；通信关闭即从主图消失，**不设“关闭后保留 5 分钟”的人工保留窗口**。关闭事件仍进历史/事件日志；若协议没有明确关闭事件，边保持 open/`stateConfidence=unknown`，不伪造关闭，也不人工 TTL 关闭。

#### 2.5.3 临时通信边生命周期（建立/存续/消失/审计）

```text
message:
  sent（opened） → delivered（真实关闭） → processed（真实关闭） → closeReason=delivered/processed
  若消息撤销/发送失败 → closeReason=revoked
  若没有观察到真实关闭事件 → 保持 open / stateConfidence=unknown，不伪造关闭（D-282）

control:
  requested（opened） → responded / cancelled / timeout / revoked（closed）
  未响应 → timeout（由控制协议定义）
  连接断开/目标退役 → closeReason=revoked

permanent:
  declared（opened） → design-removed / revoked（closed）
```

审计：每条边的 open/close 都写 `sourceEvent`（事件类型 + seq）；关闭必须带 `closeReason`；禁止“静默消失”。若投影错过关闭事件，重连时用快照重算，不保留幽灵边。

#### 2.5.4 实时更新事件链

```text
① 事实产生
   editagent apply / create / retire / 通信收发 / 控制请求响应 / roster 状态变化
② 事件追加
   architecture event log（append-only，单调 seq）：
     architecture/node.added|updated|removed
     architecture/edge.opened|updated|closed
     architecture/queue.enqueued|started|applied|failed
     communication/message.sent|delivered|processed
     communication/control.requested|responded|timeout|cancelled
③ 投影折叠
   architecture projector：按 seq 折叠 → graphRevision+1 → 生成 delta
④ 推送
   SSE/WebSocket 推送 architecture/graph-delta { graphRevision, seq, delta }
⑤ 客户端
   初次 snapshot；按 seq 顺序应用 delta；发现 gap/乱序 → 请求全量 snapshot 重同步
   重连携带 lastEventSeq；服务端从 seq+1 补发或直接给 snapshot
⑥ 验收
   “实时正确”= 已提交事件在下一帧/下一次推送内反映；无幽灵 open 边；无漏节点；
   关闭边必须出现 closed 状态（或从主图按窗口移除），不得显示为仍 open
```

- 事件是唯一事实源；UI 不做本地推断建边。
- 未知事件类型：记录 warning，不崩溃；仍可重同步。
- 延迟不做硬性毫秒承诺，验收以“事件驱动、无轮询漂移、断线可重同步”为准。

#### 2.5.5 图交互（可交互 ≠ 可编辑）

- 允许：选择节点/边、缩放/平移、按 type/status/time 筛选、点开只读详情（来源事件、时间、相关 agent、queue 状态）、回链到个人视图/任务/证据。
- 禁止：拖拽创建/删除节点、手动画边、编辑通信、写回任何状态、把图当权限源/事实源。
- 与 D-215 的关系：架构图是独立只读投影；不是「工作流」页，也不要求修改 D-215（§E）。

### 2.6 Harness Contract（MVP 程序固定，但不完备）

> D-288/D-291：单 agent turn-level harness 是运行时底座。本节只定义 **MVP 契约边界**，不是实现；五状态与调度规则**程序固定、不开放给 `editagent`**，但**不声称永远完备**。

#### 2.6.1 五状态（turn-level）

```text
PENDING（本轮终态/待命，可被新事件重启）
  → REQUEST（发送相 1）
  → WAIT（等待相 2）
  → CALL（执行工具） | PROCESS（处理返回）
  → 回 PENDING
```

- 这是 **TurnState**，不是 Workflow 的 `idle`；两者分属快/慢两个时钟（§5.11.9）。
- `REQUEST` 可展开为“发送/等待”两相；迟到 tool result 按 `toolCallId` 幂等；watcher 超时走快通道，不伪造 tool result。

#### 2.6.2 事件队列分区

| 分区 | 内容 | 入队规则 |
|---|---|---|
| 高优分区 | TCRR（工具结果）、ERR（模型/传输异常） | push 队首 |
| CI 分区 | 正文输入（来源不限用户：前端/程序注入/外部系统/定时任务） | push 队尾，FIFO 保序 |

- 调度先清高优，再按序取 CI；CI 队列可同时暴露给前端展示输入顺序。
- 事件分类属于 **harness stream**，不是 agent 工作队列项（§3.5 / §2.7）。

#### 2.6.3 调度/探针/watcher/外部适配

| 组件 | MVP 契约 | 固定/不开放 |
|---|---|---|
| Scheduler（节律器） | 驱动“发送下一个事件”；空闲轮询；挂起/重启 | 程序固定 |
| State Probe（状态探针） | 显式命令，可从运行态回探队列/打断；必须审计 | 命令，不是编辑 state |
| Watcher | 工具超时快通道；默认超时；按 `toolCallId` 识别迟到结果 | 程序固定（agent 可设时长） |
| Adapter | 模型/工具/上下文/前端/观测只被调用，不进内核 | 程序固定 |
| Trace | 每次 transition/probe/bark/err 必写 | append-only |

#### 2.6.4 固定但不完备：升级路径

- MVP 的 Harness Contract **不开放编辑**；`editagent` 不能改五状态/调度规则。
- 若架构 agent 发现需要**新增/修改状态**（例如新的失败/等待语义）：
  1. 写 **ADR**（说明动机、状态/转换/不变量、兼容/迁移）；
  2. 走**代码变更**与验收；
  3. 更新本规格/实现，不通过 `editagent` 运行时热改。
- 本文**不声称**五状态已经覆盖所有未来场景；只声称 MVP 固定这一版。

### 2.7 ProtocolDefinition / Channel（MVP 必做，message-only）

> D-291：Protocol/Channel 是 MVP 必做层；否则 Chorus 无法通信与自迭代。**Protocol 只做 message；control 仍 BLOCKED**（不定义动作/字段/生命周期/边语义）。

#### 2.7.1 四层链路

```text
ProtocolDefinition（规则/契约）
  → Channel（协议注册实例/管道）
  → CommunicationEvent（一次 message 通信）
  → Architecture Edge（图投影）
```

- ProtocolDefinition 是定义层；Channel 是运行实例（可配置）；CommunicationEvent 是事实；Edge 是投影。
- Channel 不直接等于 Edge；Edge 由 Channel 状态与通信事件投影出来（open channel ≈ permanent edge；message event ≈ ephemeral edge）。
- CommunicationItem（agent 队列项）可以引用 CommunicationEvent；adapter 可把 message 转成 harness CI（§3.5）。

#### 2.7.2 最小字段

```jsonc
// ProtocolDefinition（message-only）
{
  "protocolId": "msg.basic",
  "version": 1,
  "name": "Basic message protocol",
  "supportedTypes": ["message"],          // control 预留但 MVP 不启用
  "owner": "development-team",
  "status": "draft | active | deprecated",
  "docsRef": "team/protocols/msg.basic.md",
  "implementationRef": "team/protocols/msg.basic.mjs",
  "enforcement": "registry-validated | advisory",
  "lifecycle": {
    "establish": "agent-registers | team-provisions",
    "close": "explicit | participant-left | error"
  }
}

// Channel（实例）
{
  "channelId": "chan-...",
  "protocolRef": { "protocolId": "msg.basic", "version": 1 },
  "participants": ["lead", "dev-implementer"],
  "state": "establishing | open | closing | closed",
  "config": {},
  "openedAt": "RFC3339",
  "closedAt": "RFC3339|null",
  "closeReason": "explicit | participant-left | error | revoked"
}

// CommunicationEvent（一次 message）
{
  "eventId": "comm-...",
  "category": "communication",
  "type": "communication.message.sent | delivered | processed | failed",
  "channelId": "chan-...",
  "correlationId": "msg-...",
  "from": "lead",
  "to": "dev-implementer",
  "payloadRef": "bounded-ref",
  "ts": "RFC3339"
}
```

#### 2.7.3 message 生命周期（MVP）

```text
register ProtocolDefinition（active）
  → establish Channel（participants 校验）
  → open
  → message.sent
  → message.delivered | message.processed | message.failed
  → close Channel（显式/参与者离开/错误）
```

- 不设“关闭边保留窗口”；Channel 关闭/通信结束即按真实状态投影（D-282）。
- 版本：`protocolRef.version` 固定；升级用新 version，不静默改已打开 Channel。
- 文档/实现绑定：`docsRef` + `implementationRef` 必填；缺失则 registry 拒绝 active。
- enforcement：`registry-validated` 才允许正式通信；`advisory` 仅研究/过渡。

#### 2.7.4 control 边界（BLOCKED）

- `supportedTypes` MVP 只允许 `message`；`control` 是**保留字**，但**不得注册/启用**，也不定义任何 control 动作、字段、生命周期、边语义。
- control 将来仍在 ProtocolDefinition/Channel/CommunicationEvent 层，但解阻需用户明确裁决 + 新决策；本文不补。

#### 2.7.5 与 D-286/D-287/harness 的一致性

- D-286：Protocol → Channel → team 通信结构；本节的 ProtocolDefinition/Channel 是其正式对象。
- D-287：CommunicationItem 是 agent 队列项；CommunicationEvent 是事实；Channel 是实例；三者不混。
- Harness：message 可被 adapter 转成 CI 进入 turn loop；通信事件本身不是 TurnState/TCRR/ERR。

### 2.8 Meta Channel（MVP message-only 简化，D-292）

> D-292 用户原文已保存于 evidence；本节是**规格化解释**，不是改写原文。meta channel 是 MVP 的 message-only 简化，**不是**群组协议/协议 agent。

#### 2.8.1 注册与参与

| 对象 | MVP 规则 |
|---|---|
| ProtocolDefinition | 由**开发态或团队 owner** 注册；`supportedTypes=["message"]`；版本/文档/实现绑定（§2.7） |
| Channel | **看情况注册**：普通 Channel 可按需建立；meta channel 不要求目标先接受“建立请求” |
| meta channel | 所有 agent 可自由注册；agent 可**自行禁用**某协议（禁用后不接收注入） |
| 群组/协议 agent | **不进 MVP**；后续按需 ADR |

- meta channel 不要求发起者先发 `channel.establish.request` 给目标；目标只需“允许该协议且未禁用”。
- 不建立“双方接受的通道”语义；MVP 用共享协议 + 注入 CI 简化。

#### 2.8.2 直接注入 CI

```text
发起者 → ProtocolDefinition（message/meta）
        → meta channel 消息（只文本）
        → adapter 将文本注入目标 agent 的 CI（ContentInput）
        → 目标 harness 在下一次 turn 处理
```

- **不先建立 channel 请求事件**；直接注入 CI。
- channel **只传文本**；不传工具调用、二进制、结构化控制指令。
- 可选文本前缀（用户原始设想）：

```text
协议id 协议名称 协议规范：无。
<正文>
```

- 前缀是**可选**，用于让目标 agent 识别协议；实现应优先用结构化字段（`protocolRef`/`channelId`），文本前缀仅作兼容/可读展示。
- 仍记录 `CommunicationEvent`（`communication.message.sent`）用于 trace/审计；它是通信事实，不是 harness TCRR/ERR。

#### 2.8.3 协议设计事件（MVP 点到点）

```text
agent A ↔ agent B 点到点协商协议定义
  → 产生“协议设计事件”（proposal/comment/accept/reject）
  → 需要时提事件给开发态/团队 owner 注册/完善 ProtocolDefinition
```

- MVP 不做“协议 agent 参与的群组协议设计”，也不做 meta group 看板；后续按需。
- 协议设计事件是**message 类**（文本），不是 control；control 不注册/不启用。

#### 2.8.4 自然语言规范 vs 底层/框架规范

| 类型 | 含义 | MVP 处理 |
|---|---|---|
| **自然语言规范** | 只能靠 agent 记忆/理解遵守的规范（如“收到后要回复确认”） | 记录为协议文档；不声称框架强制执行；agent 可违反 |
| **底层/框架规范** | 由 Chorus 代码/FSM/registry 强制执行的规范 | 可验证/可审计；发现不支持时提事件完善协议层 |

- 当 agent 发现 Chorus 底层**不支持**某种协议操作（例如需要框架级确认/重传，但只有自然语言规范）：
  - 提**协议层完善事件**（给 owner），走 ADR/代码，不假装已支持。
- 不允许把自然语言规范冒充“已实现的框架规范”。

#### 2.8.5 R2：确认/失败由发起者决定

- meta channel 发起者**自行决定**是否接收确认（ack）或失败通知；
- 确认会进入发起者上下文，**按需**启用；不默认强制 ack；
- 失败可能需要**重传**；重传由发起者/调用方决定，不自动无限重试；
- 不伪造 `delivered/processed`；没有真实确认事件就保持 `sent` 或 `unknown`。

#### 2.8.6 control 边界（BLOCKED）

- meta channel 只支持 **message/文本**；`control` 是保留字，**不注册、不启用**。
- 不定义 control 的动作/字段/生命周期/边语义；不把 meta channel 注入当 control。

## 3. B. 个人框架视图 schema（personal framework view）

> D-283 D5：个人框架视图挂在 **agent 页**内，入口 = 团队架构图 member 节点下钻；不是独立的一级页面，也不另建事实源。

### 3.1 共同信封（个人）

```jsonc
{
  "schema": "chorus/framework-view/v1",
  "viewKind": "personal",
  "generatedAt": "RFC3339",
  "status": "present | explicit-none | unknown | failed",
  "target": {
    "teamScope": "development",
    "teamId": "development",
    "agentId": "dev-implementer",
    "definitionRevision": 12,
    "generation": 3
  },
  "sources": [ { "kind": "definition | runtime | history", "path": "...", "observedAt": "..." } ],
  "sections": {
    "identity": {}, "tools": {}, "context": {}, "workLoop": {},
    "acceptance": {}, "memory": {}, "runtime": {}, "apply": {}
  }
}
```

### 3.2 五类单元字段表（D-277 Q5）

| 单元 | 路径 | 含义 | 现行来源 | 层 | MVP 状态 |
|---|---|---|---|---|---|
| **身份画像** | `identity.agentId/name` | 稳定身份与显示名 | workspace.json / bindings 键 | declared | present |
| | `identity.roleId/roleSpecPath` | 角色模板与规范文件 | manifest / `team/roles/*.md` | declared | present |
| | `identity.personaRef` | 画像/人格定义（当前是角色规范文字；未来可独立 persona） | 角色规范文件；规划独立字段 | declared | partial |
| | `identity.domain/group/phase` | 域、组、阶段 | workspace / Team 投影 | declared/runtime | partial（group 规划） |
| | `identity.generation` | 个人框架代次 | 规划：generation 表 | declared | planned |
| | `identity.description` | 一句话职责 | workspace / role spec | declared | partial |
| **tools** | `tools.bindingSource` | `agent` / `role-template` / `absent` | `team/agent-bindings.json`；manifest 模板 | declared | present |
| | `tools.toolIds[]` | 权威绑定 ID | agent-bindings.json | declared | present |
| | `tools.resolvedLeaves[]` | 粗组展开后的细项（去重） | tools.json 的 `expandsTo/parent` | declared | present |
| | `tools.approvals` | 高风险细项审批状态 | agent-bindings approvals | declared | present |
| | `tools.riskLevelMax` | 最高风险等级 | tools.json riskModel | declared | present |
| | `tools.registryRevision` | 注册表版本/修订 | tools.json schema/revision | declared | present |
| **上下文必读** | `context.requiredReads[]` | 角色必读事实源 | manifest | declared | present |
| | `context.commonReads[]` | 团队共同必读 | manifest.common + AGENTS | declared | present |
| | `context.memoryCards[]` | 注入的记忆卡引用 | `team/memory/*.md`；规划注入快照 | declared/history | present（引用）/planned（注入快照） |
| | `context.missing[]` | 路径不存在/不可读 | 校验派生 | derived | present |
| **工作循环/验收** | `workLoop.definition` | 可执行 Workflow FSM 定义（状态/转换/守卫/异常/权限，§5.11） | 规划：定义存储；D-284 后为正式 FSM | declared | planned（MVP 新定义） |
| | `workLoop.pinnedVersion` | 当前 generation 的 workflow 定义版本 | 规划：generation 绑定 | declared | planned |
| | `workLoop.run` | 当前 WorkflowRun：状态/阶段/revision/attempts | 规划：FSM 引擎 | runtime | planned |
| | `workLoop.history[]` | 状态转换历史（from/to/trigger/guards/actor） | 规划：FSM 审计事件 | history | planned |
| | `acceptance.criteria[]` | 验收标准（机器可判 + 评审可判） | 角色规范、任务卡 acceptance；FSM 定义 | declared | planned（MVP 新定义） |
| | `acceptance.evidencePolicy` | 证据要求 | AGENTS §4、L3；FSM 定义 | declared | partial |
| | `acceptance.reviewer` | 验收评审角色/agent | AGENTS §7.6 / 角色规范；FSM 定义 | declared | partial |
| | `acceptance.lastDecision` | 最近一次 pass/fail/rework 及证据 | 规划：FSM 事件 | runtime/history | planned |
| **记忆卡** | `memory.path` | 记忆卡路径 | `team/memory/<member>.md` | history | present |
| | `memory.summary` | 有界摘要（事实/失败/坑/推翻假设） | 记忆卡文件 | history | present（读取受限） |
| | `memory.authoritySections` | lead/human/self 权威段 | DSH 记忆卡段模型；Chorus Markdown 需映射 | history | planned（结构映射） |
| | `memory.injectedAtGeneration` | 该卡注入到哪个 generation | 规划：generation 表 | declared | planned |
| | `memory.status` | active/archived | 文件状态/归档命名 | history | present（归档可判） |
| **运行时** | `runtime.sessionId` | 当前generation 的会话 | DSH child session | runtime | present（若宿主可读） |
| | `runtime.status` | running / inactive | `list_agents` | runtime | present |
| | `runtime.currentTask` | 当前任务 | 任务板 owner + in_progress | runtime | present |
| | `runtime.lastActivity` | 最近活动时间 | 会话/事件 | runtime | present |
| **apply 状态** | `apply.baseRevision` | 本次编辑基于的定义版本 | 规划：定义存储 | declared | planned |
| | `apply.lastChange` | 最近一次 apply | 规划：变更台账 | history | planned |
| | `apply.pendingChange` | 待审批/待生效变更 | 规划：变更台账 | declared | planned |

> **五类单元均纳入 MVP 视图**。其中「工作循环/验收」在 v0.4 由 D-284 升级为**可执行 Workflow FSM**：定义字段（states/transitions/guards/exceptions/permissions）和运行态（WorkflowRun 状态/历史）都必须展示；当前没有来源，由 MVP 定义存储与 FSM 引擎首次建立（`planned` 指“当前无来源”，不是“MVP 排除”）。未建立时视图显示 `unknown` + 角色规范文字引用，不伪造结构化步骤或执行状态。

### 3.3 视图示例（illustrative）

```jsonc
{
  "schema": "chorus/framework-view/v1",
  "viewKind": "personal",
  "generatedAt": "2026-11-30T05:40:00Z",
  "status": "present",
  "target": { "teamScope": "development", "teamId": "development", "agentId": "dev-implementer", "definitionRevision": 12, "generation": 3 },
  "sections": {
    "identity": { "agentId": "dev-implementer", "name": "dev-implementer", "roleId": "dev-implementer", "roleSpecPath": "team/roles/dev-implementer.md", "domain": "core", "phase": "active", "generation": 3, "state": "present" },
    "tools": { "bindingSource": "agent", "toolIds": ["primitive.read", "primitive.write", "primitive.edit", "primitive.grep", "chorus.evidence.read", "chorus.evidence.append", "chorus.task.create", "chorus.task.claim"], "resolvedLeaves": ["..."], "approvals": { "chorus.task.create": "approved", "chorus.task.claim": "approved" }, "riskLevelMax": "high", "registryRevision": 2, "state": "present" },
    "context": { "requiredReads": ["AGENTS.md L12", "docs/guides/operations.md", "team/roles/dev-implementer.md"], "commonReads": ["AGENTS.md", "AGENT.md", "todo/plan.md", "team/dispatch-log.jsonl", "team/README.md"], "memoryCards": ["team/memory/dev-implementer.md"], "state": "present" },
    "workLoop": { "definition": { "workflowId": "dev-implementer-flow", "version": 1 }, "pinnedVersion": 1, "run": { "runId": "run-...", "state": "executing", "revision": 4 }, "history": [], "state": "present" },
    "acceptance": { "criteria": [], "evidencePolicy": "workspace-relative path + optional sha256", "reviewer": "dev-reviewer", "lastDecision": null, "state": "partial" },
    "memory": { "path": "team/memory/dev-implementer.md", "summary": ["确认事实", "失败路径", "坑", "被推翻假设"], "status": "active", "state": "present" },
    "runtime": { "sessionId": "session-...", "status": "inactive", "currentTask": null, "state": "present" },
    "apply": { "baseRevision": 12, "lastChange": null, "pendingChange": null, "state": "explicit-none" }
  }
}
```

### 3.4 两个视图的一致性规则

1. `personal.target.agentId` 必须能在 `team.sections.members[]` 与 `team.sections.architecture.nodes[]` 中找到；找不到 → `personal.status=unknown` + `warning=member-not-in-team-view`。
2. 两视图的 `definitionRevision` 必须同源（定义存储版本）；同一 agent 的 `toolsSummary` 与 `personal.tools` 必须由同一 `agent-bindings` 计算；不一致 → `source-conflict`。
3. 团队视图的 `members[].generation`、`architecture.nodes[].generation` 与个人视图 `identity.generation` 必须一致。
4. 架构图的节点/边必须来自定义、运行时与通信事件；个人视图不得私自“补一个节点”。
5. 两视图都**只读**；不提供内联编辑、不提供“点击改字段”。

### 3.5 Definition vs Runtime State（D-291 澄清）

> 用户问：“Definition 是否可以定义工作流状态？State 不可编辑是不是不能定义状态？”——不是。**定义层可以定义状态/转换/守卫/异常/权限/验收；不可手改的是运行态实例。**

#### 3.5.1 三层可编辑性

| 类别 | 对象 | 可编辑性 | 说明 |
|---|---|---|---|
| **Runtime observation** | `TurnState`、`WorkflowRunState`、Session、QueueItem 当前状态、Edge 当前状态、Agent runtimeStatus | **不可直接编辑** | 是“当前走到哪”的观察；只能通过执行/命令/事件变化 |
| **Definition** | `WorkflowDefinition`（可定义状态/转换/守卫/异常/权限/验收）、`PersonalFrameworkDefinition`、`RoleSpec`、`ProtocolDefinition`、Channel 设定 | **可编辑（按 MVP 范围）** | `WorkflowDefinition` 的 states/transitions 是定义，不是运行态实例 |
| **Behavior / projection** | 智能表现、Trace、UI 投影/架构图 | **不可直接编辑** | 行为/历史/派生显示；不能把手改投影当改事实 |

- `Harness Contract` / Turn 调度规则属于定义层，但 **MVP 程序固定、不开放编辑**；升级走 ADR+代码（§2.6.4）。
- `RoleSpec` / `TeamDefinition` 的编辑范围后续 ADR；`ProtocolDefinition`/Channel 按 §2.7 进入 MVP。

#### 3.5.2 为什么 State 不可直接编辑

直接改运行态 state 会：跳过 guard/transition、绕过审计（actor/evidence/approvalRef）、破坏回放、制造非法状态（例如未验收直接 completed）。正确方式：

```text
A. 改定义 → apply → 新 generation / 新 WorkflowRun / 新 Channel
B. 显式命令触发合法 transition（cancel/pause/resume/reopen/retry/probe/close channel）
   带权限 + 审计 + 幂等
```

- 不要直接改 JSON/数据库里的 state 字段（L13/D-238）。
- 状态卡住用恢复命令，不是手改 state。

#### 3.5.3 与 WorkflowDefinition 的关系

- `WorkflowDefinition.states/transitions/guards/exceptions/permissions/acceptance` **全部是可编辑定义**（高风险字段需 approvalRef）。
- `WorkflowRunState` 是该定义在某次 run 上的**运行态实例**；编辑定义不会改已存在 run 的状态（旧 run 钉旧版本），新 run 用新 generation/新版本（§5.11）。
- 因此“不能改 State”与“能定义状态机”不矛盾：改的是**状态机定义**，不是当前运行实例的位置。

## 4. C. agent-facing 编辑接口：`editagent`（architecture 组）

### 4.1 结论（D-279 + D-221）

**工具名已由用户拍板：`editagent`；所属工具组：`architecture`。** 按 D-221 的语义，它是 **chorus-wrapped tool**（Chorus 封装的底层能力砖块），不是 Skill、不是 Capability、不是角色字段；按 D-223，它作为 `architecture` 粗组下的工具项存在，可被 per-agent bindings 绑定（D-233）。

> 对用户口语的回应：平时叫「tool」没问题；正式注册表里它就是一个 tool（`architecture.editagent`），同时承担只读 inspect 与写操作 propose/apply/create/rollback。替代 D-278 的候选 `chorus.framework.*`，不再使用该候选名。

| 概念 | 是否 | 理由 |
|---|---|---|
| **Tool** | **是** | 模型可调用、有 schema/权限/副作用/错误语义；`apply`/`create`/`rollback` 改变 Chorus 定义与运行态 |
| **chorus-wrapped tool** | **是** | 封装 Chorus 自己的架构定义、通信设定与 apply 管线，不是 read/write/grep 这类宿主 primitive |
| **architecture 组下的工具** | **是** | D-223 粗细分级：`architecture` 是粗组，`editagent` 是其中工具；未来可在同组加只读/审计类工具 |
| **Skill** | **否** | Skill 是程序性知识，不执行；本接口执行有副作用的操作 |
| **Capability** | **否** | Capability 是对外可验收承诺，不是原子调用接口 |
| **role 字段** | **否** | D-221：tools 独立于角色；通过 per-agent bindings 引用 |
| **视图/编辑器 UI** | **否** | 架构图/个人视图只读；`editagent` 是后端 agent 调用的接口，不是人造 UI |

### 4.2 动作（action）与副作用

一个工具、多个 action，避免工具数量膨胀；每个 action 都有独立输入/风险/审计：

| action | 作用 | 改变运行态 | 风险 | approvalRef |
|---|---|---|---|---|
| `inspect` | 读架构图/个人框架视图/队列状态（只读） | 否 | low | 不需要 |
| `propose` | 校验 patch（member 字段或通信设定）、计算 diff、暂存 change | 否 | medium | 不需要 |
| `create` | 创建新 member（含初始个人框架定义） | **是** | high | **需要** |
| `apply` | 提交已审批 change；idle → 立即，非 idle → 入队 | **是** | high | 仅高风险字段需要（§4.4） |
| `rollback` | 前向回滚一次已 apply 的 change | **是** | high | **需要** |
| `cancel` | 取消一个 queued/ready 的队列事件（需授权） | 是（仅队列） | medium | 不需要（审计） |

- `editagent` 不能直接编辑临时通信边（那是观察事实）；它编辑的是**通信设定**（永久边：谁可向谁发消息/控制、允许通道），临时边由真实通信事件产生（§2.5）。
- 工具整体 `riskLevel=high`（含 create/apply/rollback）；绑定到 agent 时按 D-230 走高风险绑定审批；`inspect`/`propose` 虽低风险，但同工具绑定仍受工具级审批约束（若要更细，可后续拆只读工具）。

### 4.3 输入/输出契约（提案）

```jsonc
// inspect
{ "action": "inspect", "view": "architecture|personal", "target": { "scope": "development", "agentId": "optional" } }
// → framework view（§A/§B），含 architecture.nodes/edges/queue

// propose
{ "action": "propose", "target": { "scope": "development", "agentId": "dev-implementer" },
  "patch": { "operations": [ { "path": "sections.tools.toolIds", "value": ["..."] } ] },
  "expectedRevision": 12 }
// → { "changeId": "chg-...", "diff": {...}, "validation": {"ok": true}, "risk": "high", "requiresApprovalRef": true, "state": "PROPOSED" }

// create
{ "action": "create", "target": { "scope": "development" }, "member": { "agentId": "...", "name": "...", "roleId": "...", "domain": "..." }, "expectedRevision": 12, "approvalRef": "D-xxx" }
// → { "state": "QUEUED|APPLIED", "changeId": "...", "queueEventId": "..." }

// apply
{ "action": "apply", "changeId": "chg-...", "expectedRevision": 12, "approvalRef": "D-xxx" }
// → { "state": "APPLIED|QUEUED", "queueEventId": "...", "newRevision": 13, "newGeneration": 4, "view": {...} }

// rollback
{ "action": "rollback", "changeId": "chg-...", "expectedRevision": 13, "approvalRef": "D-xxx" }
// → { "state": "APPLIED|QUEUED", "newRevision": 14, "rollbackOf": "chg-...", "view": {...} }

// cancel（仅队列）
{ "action": "cancel", "queueEventId": "apply-9" }
// → { "state": "CANCELLED", "queueEventId": "apply-9" }
```

- `patch` 采用**受限 JSON Merge Patch**：只允许已声明路径；数组整体替换；required 字段不允许 `null` 删除；未知路径拒绝。
- 所有写 action 必须带 `expectedRevision` 做 CAS；不一致 → `REVISION_CONFLICT`。
- 不接受“直接传完整定义覆盖”的路径，避免绕过校验与审计。
- `apply`/`create`/`rollback` 在目标非 idle 时返回 `QUEUED`（D-279），不是错误；调用者用 `inspect` 查队列。
- 响应中不返回模型自由文本 diff；只返回结构化 `diff/validation`。

### 4.4 风险与审批（D-230 + D-279）

- **工具绑定审批（D-230）**：`editagent` 为高风险工具；agent 必须获高风险绑定审批才能持有。绑定粗组 `architecture` 时，按 `groupToChildDerivation` 处理高风险子项。
- **具体变更审批（D-279 + D-284）**：只有**高风险字段**需要 `approvalRef`。首版高风险字段：
  - 身份/角色：`agentId`、`name`、`roleId`、`domain`、`group`、`generation` 切换；
  - 能力与权限：`tools.toolIds`、工具审批、通信设定（谁可向谁发消息/控制、允许通道）；
  - **工作循环/验收（D-284）**：WorkflowDefinition 的 state 集合、transition、guard、exception、permission；acceptance criteria/reviewer/evidencePolicy；
  - 生命周期：`create`、`retire`、`apply` 到运行态、`rollback`。
- **非高风险字段**：`identity.description`、`context.requiredReads`、`memory`（P2）等；可审计但不强制 `approvalRef`。
- **记忆卡（P2）**：D-279 明确暂不强制 approvalRef；写入审计 + 不阻塞；生效于下一个 generation。
- `approvalRef` 必须可复查（现有 decision 记录或新的最小 approval 记录）；**agent 不能自报批准**；approvalRef 不是逐次弹窗，是记录。
- 与 D-230 的关系：D-230 的“调时不逐次弹窗”仍成立；`approvalRef` 是高风险字段的变更前置记录，建议由 Lead 在 0029 体系内确认（见 §F 非用户事项）。

## 5. D. apply 流程（diff / 校验 / 审批 / 审计 / 回滚 / idle / 记忆）

### 5.1 变更分类（决定是否需要新 generation）

| 变更类 | 包含字段 | 生效方式 | 记忆/会话 | idle / 队列 | 审批 |
|---|---|---|---|---|---|
| **T1 团队分配类** | 成员 domain/group、任务/派发归属（**不改 roleId/角色模板**） | in-place 更新定义 + 运行态 roster | 同一 generation、同一 session；记忆不变 | 受影响成员 idle → 立即；否则入队 | 高风险字段需要 approvalRef |
| **T2 团队全局类** | 组/配额、永久通信设定、协议注册表、任务规则 | in-place 更新定义；不改变现存 session | 同一 generation；不影响已有记忆 | 无 affected member 可立即；有则 idle/入队 | 高风险字段需要 approvalRef |
| **T3 成员增删类** | 新增成员、退役成员 | spawn 新 session / retire 旧 session | 新成员 = 新 generation；退役保留历史 | 退役：无 open 任务 + 记忆卡/ruling 满足；新增：无需 idle | 需要 approvalRef + 退役 fail-closed |
| **P1 个人组成类** | 身份画像、roleId/角色模板、persona、tools、上下文必读、WorkflowDefinition（工作循环/验收 FSM） | **新 generation**；旧 generation 退役但保留；旧 WorkflowRun 钉旧定义版本 | 同一 agent 身份；新 session；记忆卡 + 有界摘要续接 | 目标 idle（无 active WorkflowRun）→ 立即；否则入队 | 高风险字段需要 approvalRef |
| **P2 记忆卡类** | 记忆卡内容/结构 | 写卡；**对当前 generation 不生效**，下次 generation 生效 | 当前 session 记忆不变；新 generation 看到新卡 | 不要求 idle / 不入队；仅 CAS + 审计 | 不需要 approvalRef（D-279），可审计 |

> 规则：**同一变更不得混合 T 类与 P 类**。混合时拆成两个 change，分别审批/审计；避免“一半 in-place、一半新 generation”的双语义。

### 5.2 流程（六步，含队列）

```text
1 inspect → 取 view + baseRevision + generation + 队列状态，记录来源
2 propose → 校验 schema/引用/语义/风险 → 计算 diff → 暂存 change（状态 PROPOSED）
3 approve → 高风险字段需要 approvalRef；其他字段可跳过（审计仍记）
4 apply   → CAS 检查 revision + approvalRef 有效
             if 目标 idle 且非 self → 立即事务性写入
             else → 生成 queue event，状态 QUEUED（D-279 不拒绝）
5 process → architecture apply worker 在目标 idle 时消费队列：
             CAS 复核 → 事务性写入 → bump revision/generation → 审计 → 关闭 queue event
6 verify  → 重新 inspect 目标 view；失败则自动回滚事务并追加失败审计
```

### 5.3 diff 与校验

**校验分层**：

1. **结构校验**：patch 路径必须在 schema 中声明；类型/长度/枚举正确。
2. **引用完整性**：toolIds 在 tools.json 可解析；roleId 在 manifest；路径存在；group 成员不重复；domain 在允许列表（若配置）。
3. **语义校验**：不产生双语义（L13）；不保留旧字段作为兼容；不把 `unknown` 当 `explicit-none`；不把 `declared` 当 `runtime-verified`。
4. **策略校验**：写域/owner 权限；高风险字段需要 approvalRef；工具绑定必须走 writer 接口（D-238）。
5. **容量/卫生**：记忆卡 ≤100 行；无密钥/敏感信息；不新增未登记文件。

**diff 输出**：`{ changedPaths[], before, after, removed[], added[], risk, requiresApproval }`；不返回模型自由文本作为 diff。

**定义权威与迁移（L13，必须在实现前定）**：MVP 必须有**唯一 declared 权威**（新的定义存储）。现有 `workspace.json`、`team/roles/manifest.json`、`team/agent-bindings.json`、角色规范/Markdown 不能继续作为可写权威，否则就是双语义。迁移只允许两种形态之一：

1. **定义存储 → 生成/同步现有文件**：现有文件降为派生只读视图（推荐，符合 L13）；
2. **现有文件保持只读事实源，定义存储只存增量字段**：必须证明不会出现同一字段两处写；否则不批准。

迁移完成前，视图对未迁移字段标 `source`，并**禁止 apply 这些字段**（返回 `POLICY_DENIED`），避免双写；迁移方案与首批字段范围是实现决策，但必须先于 apply 落地。

### 5.4 idle 判据（“待命状态”的机器定义）

```text
idle(agent) :=
  rosterPhase(agent) = active
  AND runtimeStatus(agent) = inactive          // list_agents 的 inactive ≠ 任务完成
  AND ownedInProgressTasks(agent) = ∅          // team_task_list owner=agent status=in_progress
  AND activeWorkflowRuns(agent) = ∅            // D-284：有未结束 WorkflowRun 时不 idle
  AND pendingInbox(agent) ∈ {0, not-exposed}   // 见下：0 空闲；not-exposed 是能力缺失；>0/unknown 不空闲
  AND activeApplyLock(agent) = false
```

`pendingInbox` 的三态：

| 值 | 含义 | 对 idle 的影响 |
|---|---|---|
| `0` | 宿主能读出 inbox 且为空 | 通过 |
| `>0` | 有未消费消息/下一步输入 | 不 idle |
| `not-exposed` | 宿主**没有** inbox 读能力（文档化能力缺失，不是读取失败） | 视为通过，但在 `idleEvidence` 记录 `not-exposed`；MVP 验收必须写明该限制 |
| `unknown` | 有该能力但读取失败/超时 | **不 idle**（fail-closed） |

规则：

- **idle 判定只决定“立即 or 入队”**（D-279）：idle → 立即 apply；不 idle → 生成 queue event（`QUEUED`），**不直接拒绝**。
- **fail-closed**：除 `not-exposed` 外，任一条件 `unknown`（例如 runtime 状态缺失、任务板读取失败）→ 视为 **不 idle**，转队列并记录 `UNKNOWN_EVIDENCE`，不允许“猜它空闲”。
- **多目标**：团队变更要求所有 affected members 均 idle 才立即；否则整体入队（不做部分 apply）。
- **全局变更**：无 affected member 时（如协议注册表条目）不做 idle 检查，但要求无 in-progress 任务的 writeScopes 与变更路径相交；相交未知 → 入队。
- **caller / self-target**：目标 = 调用者自身时**只能排队**（调用者正在运行，不可能“自身 idle”）；apply worker 在它下次 idle 时处理。目标 ≠ 调用者时按 idle 判定。
- **`inactive` 不等于“任务完成”**：idle 只表示“现在可安全改”，不表示没有未完成任务。
- **WorkflowRun 未结束时不算 idle**（D-284）：进行中的状态机运行不能在中途换定义/换代；先按 FSM 规则完成/取消/失败，再 apply。
- **P2 例外**：记忆卡写入不改变当前 generation（§D.1），因此不要求 idle、不入队；仅需 `activeApplyLock=false` 与 `expectedRevision` CAS；apply 记录标注 `effectiveAt: next-generation`。

### 5.5 审批边界（D-279：高风险字段才需要）

| 操作 / 变更 | 工具绑定审批（D-230） | 具体变更审批（approvalRef） | 审批时点 |
|---|---|---|---|
| `inspect` | 工具绑定（高风险工具，需绑定时批准） | 不需要 | — |
| `propose` | 同上 | 不需要（不改变运行态，但审计） | — |
| T1/T2/T3（高风险字段） | 同上 | **需要** | propose 后、apply/入队前 |
| P1（高风险字段） | 同上 | **需要** | 同上 |
| P2（记忆卡） | 同上 | **不需要**（D-279；可审计、不阻塞） | — |
| `create` / `rollback` | 同上 | **需要** | 执行前 |
| 非高风险字段（description/requiredReads/声明式 workLoop 等） | 同上 | 不需要 | — |

- “高风险字段”清单见 §4.4；字段清单本身属于 schema 契约，变更需走 0029/R1。
- `approvalRef` 必须是可复查的批准记录（现有 decision 记录或新的最小 approval 记录）；**agent 不能自报批准**，TEAM/task 完成证据不能替代。
- 审批记录与 apply/queue 审计分离：批准是“允许这次变更”，审计是“实际发生了什么”。

### 5.6 审计字段（append-only）

候选落点：`team/framework-audit.jsonl` 或 `.chorus/framework/audit.jsonl`（**候选，不是已定路径**）。每行至少：

```jsonc
{
  "ts": "RFC3339",
  "changeId": "...",
  "queueEventId": "apply-... | null",
  "actor": { "agentId": "...", "sessionId": "...", "tool": "architecture.editagent" },
  "target": { "scope": "development", "agentIds": [] },
  "changeClass": "T1|T2|T3|P1|P2",
  "baseRevision": 12,
  "diffSha256": "...",
  "approvalRef": "D-xxx | null",
  "idleEvidence": { "runtimeStatus": "inactive | running | unknown", "ownedInProgressTasks": 0, "pendingInbox": "0 | not-exposed | >0 | unknown", "observedAt": "..." },
  "execution": "immediate | queued-worker",
  "result": "QUEUED | APPLIED | REJECTED | FAILED | ROLLED_BACK",
  "newRevision": 13,
  "newGeneration": 4,
  "rollbackOf": null,
  "error": null
}
```

规则：追加不改写；纠错用新条目 + supersede；不删除旧记录（L10/L13 精神）。队列的 enqueued/started/applied/failed 也各有审计行（或同一 `changeId` 多行）。

### 5.7 回滚（D-279：前向回滚）

- **自动回滚**：apply 事务失败（写一半、校验失败、新 generation 启动失败）→ 恢复上一 revision/generation，追加 `FAILED` + `ROLLED_BACK` 审计。
- **手动回滚**：需 approvalRef（高风险操作）；统一采用**前向回滚**：
  - T 类：以旧定义创建新的 revision（而不是覆盖当前 revision），审计标 `rollbackOf`；
  - P1 类：以旧定义创建**新 generation g+1**（保留当前记忆卡 + 有界摘要），旧 session 只作历史，不复活旧 session 作为 active 指针。
- **不删除**：旧 generation 的 session、记忆卡、审计全部保留；回滚本身是新的审计记录。
- **回滚不是“撤销历史”**：视图显示当前 active generation + 历史 generation 列表；不把旧代数据擦除。
- **回滚也要排队**：目标非 idle 时，rollback 同样生成 queue event，由 worker 在 idle 时执行。

### 5.8 记忆连续性模型（回答“还是同一个 / 新 generation / 分支”）

**结论（D-279 已确认）：同一 agent 身份 + 新 generation；不是同一个 session 热改，也不是默认 fork；回滚采用前向回滚。**

```text
agentIdentity (stable id/name)
  └── generation g0 → g1 → g2 ...   // 每次 P1 变更 +1
        ├── sessionId
        ├── definitionRevision
        ├── memoryCardSnapshotRef
        ├── seedSummaryRef（有界最终状态摘要）
        ├── status: active | retired | failed
        └── parentGeneration
```

| 问题 | 回答 |
|---|---|
| 记忆还是之前那个吗？ | **身份连续、记忆通过「记忆卡 + 有界摘要」续接**；不是同一段原始会话上下文。 |
| 同一个 session 热改？ | **不做**。DSH 的 preset/model 在 Session 创建时固定；热改会让同一 session 的组成/模型前后不一致，破坏“模型可见即已记录”的诚实性。 |
| 新 generation？ | **是**。P1 类变更创建新 generation；旧 generation 退役但保留 session 与记忆卡，供审计/回滚。 |
| 分支（fork）？ | **MVP 不做**。fork 适合并行探索，不是“改框架后继续干活”的默认语义；作为回滚/实验选项后置。 |
| 团队成员域/组变更呢？ | T1/T2：同一 generation、同一 session，记忆不受影响。 |
| 记忆卡改了，当前 agent 会立刻变吗？ | **不会**。卡片写入对下一次 generation 生效；当前 session 不重写；视图标 `pending`。 |

**新 generation 的 seed 内容**（按优先级，全部有界）：

1. 记忆卡快照（`team/memory/<member>.md`，≤100 行）；
2. 有界最终状态摘要（上一 generation 的完成/未完成/坑/交接；参考 DSH `context: inherit` + final-state summary 的 bounded 原则）；
3. `requiredReads` / `commonReads`（声明必读）；
4. 不注入原始完整对话历史（fresh context 原则，AGENTS §6 / operating-model §4.2）。

**失败处理**：新 generation 启动失败 → 旧 generation 保持 active，apply 标 `FAILED`，不出现“既退役又没起来”的空窗。

### 5.9 状态与错误码（提案）

```text
PROPOSED → VALIDATED → APPROVAL_REQUIRED → APPLIED
                    ↘ REJECTED
PROPOSED/VALIDATED → QUEUED → (worker) APPLIED | FAILED | CANCELLED | STALE
APPLIED → ROLLED_BACK

错误码：VALIDATION_FAILED / REVISION_CONFLICT / APPROVAL_REQUIRED /
        POLICY_DENIED / APPLY_FAILED / UNKNOWN_EVIDENCE /
        ROLLBACK_REQUIRES_APPROVAL / QUEUE_STALE / QUEUE_CANCELLED /
        WORKER_UNAVAILABLE
```

### 5.10 apply 队列（D-279）

#### 5.10.1 队列事件

```jsonc
{
  "queueEventId": "apply-<n>",
  "changeId": "chg-...",
  "targetAgentId": "dev-implementer",
  "requestedBy": { "agentId": "lead", "sessionId": "..." },
  "requestedAt": "RFC3339",
  "state": "queued | ready | applying | applied | failed | cancelled | stale",
  "expectedRevision": 12,
  "approvalRef": "D-xxx | null",
  "notBefore": "RFC3339 | null",
  "expiresAt": "RFC3339 | null",
  "attempts": 0,
  "error": null
}
```

#### 5.10.2 生命周期与 worker

```text
apply（目标非 idle 或 self）→ queue event state=queued
目标进入 idle → worker 将队首事件置 ready
worker 执行：CAS 复核 revision → 事务性 apply → applied / failed
若 baseRevision 已变 → stale（不自动合并；调用者需重新 propose）
若事件过期/取消 → cancelled / expired
```

- **worker**：Chorus 后端的 architecture apply worker；不由目标 agent 自己消费（避免“待命时没有人在跑任务”的死锁）。
- **顺序**：同一 target 的队列按 `requestedAt` FIFO，一次只处理一个；不同 target 可并行。
- **幂等**：`queueEventId` 去重；重复 `apply` 不重复入队。
- **取消**：调用者可用 `editagent(action:"cancel", queueEventId)` 取消 queued/ready 事件（需授权；审计）。
- **过期**：可选 `expiresAt`；默认不过期（MVP 简化），过期策略待实现。
- **可见性**：架构视图的 `architecture.queue[]` 与节点徽标显示 queued/applying 数量；队列变化也推进 `graphRevision`。

#### 5.10.3 self-target

- 目标 = 调用者：只能入队（调用者正在运行）；worker 在它下次 idle 时处理。
- P1 self 变更：worker 创建新 generation、退役当前 session、启动新 session；若启动失败 → 旧 generation 保持 active，queue event=failed。
- 这要求 worker 能安全地在其 target idle 时操作；MVP 必须先证明“idle 窗口内没有在飞 turn”。

## 5.11 个人工作循环/验收：正式 Workflow FSM（D-284）

> D-284：工作循环/验收不是“说明书”，而是系统真正驱动的状态机。本节给**最小可行 schema**，不实现；`control` 通信仍 BLOCKED，不在本节定义。

### 5.11.1 作用域

- 每个 **agent 个人框架** 有一份 `WorkflowDefinition`（属于该 generation 的定义）。
- 每次真实工作（任务/工作项）产生一个 **`WorkflowRun`**（运行态），同一 agent 可以先后有多个 run，但 MVP 同 agent 同时最多 1 个 active run。
- FSM 只驱动“这个 agent 如何完成一项工作”的状态与动作约束；不定义团队编排、不定义 agent 间通信（control/message 另属架构层）。

### 5.11.2 最小定义 schema

```jsonc
{
  "schema": "chorus/workflow-definition/v1",
  "workflowId": "dev-implementer-flow",
  "version": 1,
  "agentId": "dev-implementer",

  "states": [
    {
      "id": "idle",
      "kind": "initial",                 // initial | normal | acceptance | terminal | error
      "entryGuards": [],
      "exitGuards": [],
      "allowedActions": ["accept_task"],
      "timeoutMs": null,
      "permissions": { "trigger": ["system"] }
    }
  ],

  "transitions": [
    {
      "id": "t-idle-context",
      "from": "idle",
      "to": "context_loading",
      "trigger": "task.assigned",       // 可扩展 trigger 枚举
      "guards": [{ "kind": "fieldPresent", "field": "taskRef" }],
      "effects": ["emitEvent", "requestContext"],
      "requiresApprovalRef": false,
      "idempotencyKey": "taskRef"
    }
  ],

  "exceptions": [
    {
      "code": "TOOL_TIMEOUT",
      "from": ["executing", "awaiting_result"],
      "to": "blocked",
      "retry": { "maxAttempts": 2, "backoffMs": 1000 },
      "escalateTo": "lead"
    }
  ],

  "acceptance": {
    "criteria": [
      { "id": "evidence-exists", "check": "evidencePresent", "required": true },
      { "id": "reviewer-ok", "check": "reviewerDecision", "required": true }
    ],
    "evidencePolicy": { "required": true, "pathPrefix": "evidence/", "sha256Optional": true },
    "reviewer": "dev-reviewer",
    "passTransition": "t-acceptance-pass",
    "failTransition": "t-acceptance-fail",
    "maxReworkAttempts": 2
  },

  "permissions": {
    "trigger": {
      "system": true,
      "agent": ["agent.tool.request", "agent.claims_done"],
      "reviewer": ["acceptance.pass", "acceptance.fail"],
      "user": ["cancel", "override"]
    },
    "override": { "lead": true, "user": true }
  },

  "audit": { "level": "every-transition" }
}
```

**State `kind`**：

| kind | 含义 | 约束 |
|---|---|---|
| `initial` | run 起点 | 恰好一个 |
| `normal` | 普通工作态 | 0..n |
| `acceptance` | 验收态 | 0..1；必须绑定 acceptance 配置 |
| `terminal` | 正常结束（如 completed） | 至少一个 |
| `error` | 异常结束（failed/blocked/cancelled） | 至少一个 |

**最小状态集合（MVP 模板，可自定义 id，但语义对应）**：

```text
idle（initial）
  → context_loading
  → executing
  → awaiting_result
  → (回到 executing | → acceptance)
  → completed（terminal）
异常：blocked / failed / cancelled（error/terminal）
```

### 5.11.3 Guard 与 Trigger（白名单，不允许任意代码）

```text
Trigger（可扩展枚举，首版）：
  task.assigned | context.loaded | agent.tool.request | tool.result |
  agent.claims_done | acceptance.pass | acceptance.fail | timeout | cancel | manual

Guard（纯声明，引擎求值，未知/失败 = false，fail-closed）：
  all([...]) | any([...]) | not(guard)
  fieldPresent(field) | fieldEquals(field, value)
  requiredReadsResolved | toolAllowed(toolId)
  evidencePresent(policyRef) | reviewerDecision(required)
  elapsedMs(gt) | attemptCount(lte)
```

- Guard 不允许脚本/表达式注入；新增 guard 类型需注册并审计。
- `effects` 首版白名单：`emitEvent`、`requestContext`、`requestTool`、`requestAcceptance`、`recordEvidence`、`notify`、`noop`。

### 5.11.4 转换规则（最小表）

| from | trigger | to | 守卫（示例） | 说明 |
|---|---|---|---|---|
| `idle` | `task.assigned` | `context_loading` | `fieldPresent(taskRef)` | 任务进入 |
| `context_loading` | `context.loaded` | `executing` | `requiredReadsResolved` | 必读解析完成；不能把 required 当已读 |
| `executing` | `agent.tool.request` | `awaiting_result` | `toolAllowed(toolId)` | 工具必须在当前 state 的 allowedActions 内 |
| `awaiting_result` | `tool.result` | `executing` | `fieldPresent(result)` | 结果回来继续 |
| `executing` | `agent.claims_done` | `acceptance` | `evidencePresent` | 进入验收前至少要有声明要求的证据 |
| `acceptance` | `acceptance.pass` | `completed` | `all(criteria)` | 机器可判项 + 评审项都通过 |
| `acceptance` | `acceptance.fail` | `executing` | `attemptCount(lte, maxReworkAttempts)` | 返工；超过上限 → blocked/failed |
| `any` | `cancel` | `cancelled` | `permission(user|lead)` | 需权限 + 审计 |
| `any` | `timeout` | `blocked` 或 `failed` | `elapsedMs(gt, state.timeoutMs)` | 按 state 的超时策略 |

**硬规则**：

- 只能走已声明 transition；非法转换 → `WORKFLOW_INVALID_TRANSITION`，状态不变，记拒绝事件。
- 不允许跳步（如 `idle` 直接到 `acceptance`）；除非显式声明该 transition。
- `acceptance.pass` 不能被 agent 自己触发；只能由 reviewer/系统按 criteria 判定；用户/Lead override 必须有 approvalRef 且审计。
- Guard 结果 `unknown` 一律视为 false → 不转换、记 `GUARD_UNKNOWN`，不猜测。

### 5.11.5 运行态 schema（WorkflowRun）

```jsonc
{
  "schema": "chorus/workflow-run/v1",
  "runId": "run-...",
  "workflowRef": { "workflowId": "dev-implementer-flow", "version": 1, "definitionHash": "sha256:..." },
  "agentId": "dev-implementer",
  "generation": 3,
  "taskRef": "task-...",
  "state": "executing",
  "revision": 7,
  "attempts": { "rework": 0, "toolRetry": 0 },
  "status": "running | completed | failed | blocked | cancelled",
  "history": [
    {
      "seq": 1,
      "from": "idle",
      "to": "context_loading",
      "trigger": "task.assigned",
      "guards": [{ "kind": "fieldPresent", "result": true }],
      "actor": { "kind": "system" },
      "evidenceRefs": [],
      "approvalRef": null,
      "ts": "RFC3339"
    }
  ],
  "evidenceRefs": ["..."],
  "lastError": null
}
```

- `revision` 是 CAS 值；并发触发只允许一个成功，其余 `REVISION_CONFLICT`。
- `workflowRef` **固定**在 run 创建时；run 运行中不允许切换定义版本。
- `history` append-only；重放可重建当前 state。

### 5.11.6 异常与权限

| 异常 | 处理 | 权限/审计 |
|---|---|---|
| 工具失败/超时 | 按 exception 重试；超次数 → `blocked`/`failed` | 系统；审计 retry/attempt |
| Guard 未知/失败 | 不转换，记 `GUARD_UNKNOWN`；阻断 | 系统；审计 |
| 验收失败 | `acceptance → executing` 返工；超 `maxReworkAttempts` → blocked | reviewer；审计 |
| Agent 越权动作 | 拒绝，状态不变，记 `ACTION_NOT_ALLOWED` | 系统；审计 |
| 用户取消 | `cancelled` | user；审计 |
| Lead 强制 override | 仅显式 permission + approvalRef | Lead；审计 + 记 approvalRef |
| 状态超时 | 按 state timeout → blocked/failed | 系统；审计 |

- **不允许 agent 自批验收**、不允许篡改 history、不允许跳过 state。
- 权限矩阵由 `WorkflowDefinition.permissions` 声明；未声明即默认拒绝（fail-closed）。
- 高风险 transition（如 `completed` 前无证据、Lead override）需要 `approvalRef`。

### 5.11.7 审计与回滚

**审计**：每次 transition（成功/拒绝）、guard 求值、retry、acceptance decision、override 都写 `WorkflowRun.history` + 追加审计行：

```jsonc
{
  "ts": "RFC3339",
  "runId": "run-...",
  "workflowRef": { "workflowId": "...", "version": 1, "definitionHash": "..." },
  "from": "acceptance",
  "to": "completed",
  "trigger": "acceptance.pass",
  "guards": [{ "kind": "reviewerDecision", "result": true }],
  "actor": { "kind": "reviewer", "agentId": "dev-reviewer" },
  "evidenceRefs": ["..."],
  "approvalRef": null,
  "result": "applied | rejected"
}
```

**回滚**：

- **状态级**：不删除历史；用补偿 transition 回退（如 `acceptance.fail → executing`、`blocked → executing` 需显式 permission + approvalRef）。
- **run 级**：MVP 不允许“时间旅行”回滚到任意历史 state；只允许显式 `reopen`（由用户/Lead 触发，需 approvalRef）或取消后新建 run。
- **定义变更**：WorkflowDefinition 属个人组成（B 类）→ 新 generation；旧 run 仍钉在旧版本，不允许中途换定义；等 run 结束/取消后再 apply（idle 条件已含 activeWorkflowRuns=∅）。
- 审计/历史永不删除；回滚本身是新的 transition + 审计。

### 5.11.8 MVP 边界

- 支持：单 agent、单 active run、顺序状态、有限返工循环、异常/权限/审计/回滚。
- 不支持：并行分支、子 workflow、跨 agent 编排、动态生成状态、任意代码 guard、control 通信。
- 状态数量上限（建议 ≤12）与 transition 上限（建议 ≤32）由实现约束；schema 校验必须拒绝未知/不可达状态（不可达告警，不静默）。
- 自定义 state id 可以，但 kind/触发/守卫/权限必须按 schema；不能用自定义 id 绕过 acceptance/完成语义。

### 5.11.9 与 Harness FSM 的嵌套契约（D-288/D-291）

**两个 FSM，分属两个时钟，不合并：**

| | Harness FSM（§2.6） | Workflow FSM（§5.11） |
|---|---|---|
| 状态类型 | `TurnState` | `WorkflowRunState` |
| 管什么 | 一次 turn 的模型/工具循环 | 一项工作的生命周期 |
| 时间尺度 | 快时钟（turn） | 慢时钟（可跨多个 turn） |
| 驱动者 | harness scheduler | workflow engine |
| 可编辑性 | 五状态/调度规则 MVP 程序固定 | `WorkflowDefinition` 可编辑（新 generation） |

**嵌套**：

```text
WorkflowRun（一项工作）
  executing / awaiting_result
    → Harness turn #1：PENDING→REQUEST→WAIT→CALL→PROCESS→PENDING
    → Harness turn #2：...
  acceptance → completed
```

- 一个 WorkflowRun 可跨多个 harness turn；一个 harness turn 不包含多个 WorkflowRun。
- Workflow `awaiting_result` ≠ harness `WAIT`：前者等工作/工具结果，后者等模型响应。
- Workflow `acceptance` 由 workflow engine/reviewer 判；harness `PROCESS` 不判验收。
- 协作只通过事件/命令（`turn.request`、`turn.started`、`turn.tool.result`、`turn.completed` 等，带 runId/turnId/toolCallId）；**不能互相写对方状态**。
- 命名隔离：`HarnessState.PENDING`/`TurnState.PENDING` vs `WorkflowState.idle`；用户侧“运行循环状态 / 工作流程状态”。

**与“State 不可编辑”的关系**：这里不可直接编辑的是两个 **运行态实例**；`WorkflowDefinition` 的状态/转换是可编辑定义（§3.5）。Harness 五状态内核固定但不完备，升级走 ADR+代码（§2.6.4）。

## 6. E. 与 D-215 的关系（有限 supersede）

### 6.1 D-215 被 supersede 的条款（仅限 agent 个人框架的工作循环/验收）

> 依据 D-284。**只 supersede 语义边界，不 supersede UI**；范围严格限定在“单个 agent 的个人框架工作循环/验收”，不扩大到团队架构图、工作流页 UI、消息/control 通信或其他页面。

| # | 原 D-215 条款 | 状态 | 限定范围 | 说明 |
|---|---|---|---|---|
| 1 | 工作循环/验收“只做只读投影” | **superseded** | 个人框架工作循环/验收 | 现在由系统按 Workflow FSM 真正执行；运行态是真实状态机，不只是投影 |
| 2 | “不定义状态集合” | **superseded** | 个人框架工作循环/验收 | v0.4 §5.11 定义最小状态集合与 schema |
| 3 | “不定义转换规则” | **superseded** | 个人框架工作循环/验收 | v0.4 §5.11 定义 transitions/guards/exceptions/permissions |
| 4 | “不冒充正式 FSM” | **superseded** | 个人框架工作循环/验收 | 现在是正式 Workflow FSM（有真实执行、审计、回滚）；不是“冒充” |
| 5 | 0026“若用户明确要正式状态机，另立 ADR 定义状态/转换/不变量” | **由 D-284 + v0.4 承接** | 个人框架工作循环/验收 | D-284 是用户决策；是否再补正式 ADR 由 Lead/流程决定，v0.4 不自行声称 ADR 已替代 |

> 注意：第 1–4 条是**语义层** supersede，不代表工作流页 UI 变成可编辑；UI 条款见 §6.2。
>
> **是否需要用户再次确认**：D-284 已由用户明确拍板，因此**语义层 supersede 不需要再次确认**；需要用户确认的是 §6.2 的 UI 只读条款是否继续保留（R1），以及 §5.11 的最小状态集/验收权限（R2）、运行中 run 规则（R3）。

### 6.2 D-215 仍保留、未被 supersede 的条款（默认不改）

| # | 仍保留的条款 | 状态 | 说明 |
|---|---|---|---|
| 1 | 页签名固定「工作流」 | **保留** | v0.4 不改页签名；未要求改名 |
| 2 | 「可操作」= 只读查看 / 筛选 / 缩放 + 点击悬浮详情 | **保留（UI）** | 工作流页 UI 仍只读；FSM 执行发生在后端，不通过 UI 写回 |
| 3 | 不做写回、不派发（UI） | **保留（UI）** | 编辑走 `editagent`，不通过工作流页写回；FSM 状态转换不是 UI 写操作 |
| 4 | 不把占位/声明当真实状态；无数据不画假图 | **保留** | FSM 有真实运行态才显示；没有数据仍显示“未记录/未接入” |
| 5 | D-216：有真实源前隐藏 Agent 详情入边/出边 | **保留** | 与本架构图通信边无关（§6.3 第 6 条） |
| 6 | 工作流页不是正式 FSM 的“展示承诺”（原“不冒充”的 UI 侧） | **保留（UI）** | 后端有 FSM ≠ 工作流页可以假称显示完整 FSM；页面只显示可证数据 |

> **需要用户确认**：第 1–6 条是否继续保留？v0.4 默认**全部保留**；若用户要改 UI（例如让工作流页显示/操作 FSM），必须另开决策并逐条 supersede，不能由本规格自行扩大。

### 6.3 保持 D-215 UI 不动的边界条件

只要满足以下全部，编辑/FSM 与 D-215 UI 不冲突：

1. UI 上没有任何“编辑/保存/写回”按钮；
2. 视图无内联编辑，只展示 + 回链；
3. 编辑只通过 `editagent`，且 tool 结果不被渲染成可编辑图；
4. 工作流页的数据源仍只读；FSM 运行态通过只读投影/事件展示，不通过页面写回；
5. 新的 apply/FSM 语义有独立决策记录，不塞进 0026 的既有条款；
6. 架构图的边来自通信事件/永久通信设定，**不复用 0028 的 detail-edges**（D-216 约束的是 Agent 详情页的声明边，不是本架构图）。

### 6.4 如果未来要改工作流页 UI：需逐条 supersede/amend 的条款

仅当用户明确要求“在工作流页上显示/操作 FSM 或编辑”时，才处理以下条款（**本任务不自行修改**）：

| # | 需 supersede/amend 的现行条款 | 来源 | 原因 |
|---|---|---|---|
| 1 | “「可操作」= 只读查看 / 筛选 / 缩放 + 点击悬浮详情” | D-215 / 0026 | 若 UI 要操作 FSM，会新增写操作 |
| 2 | “不做写回、不派发” | D-215 | UI 操作 FSM 需要写回/派发 |
| 3 | “先 P0 可点击原型 + design-lead/visual-designer 双评审，不先开放” | 0026 §分阶段交付 | 新 UI 需要新的门禁与评审路径 |
| 4 | “有真实数据源前先隐藏入边/出边” | D-216 / 0028 | 若工作流页画边需要权威边源 |
| 5 | 页签名/交互模型 | D-215 / 0026 | 改 UI 需重新确认名称与交互 |

## 7. F. MVP 不做项与剩余待用户拍板问题

### 7.1 MVP 不做（明确排除，防范围膨胀）

1. 不做人类编辑器 / 可视化编辑 / 图上拖拽造节点或边（D-277/D-281）。
2. 不做**团队级/跨 agent** FSM，也不做 **control 通信 FSM**；只做**单 agent 个人框架工作循环/验收**的 Workflow FSM（D-284）。
3. 不做 self-target 的**立即** apply（self 只能入队，由 worker 在 idle 时执行）。
4. 不做同一 target 的并发 apply（队列 FIFO，一次一个）；不同 target 可并行。
5. 不做 skills、model/mode 编辑（D-277 Q5 未列；model 由部署固定）。
6. 不做任务板/派发日志的编辑（它们有各自工具/契约）。
7. 不做跨团队/跨工作区编辑；主图只含开发态现有 agent。
8. 不做自由文本生成定义（只接受结构化 patch）。
9. 不删除历史（generation、session、审计、记忆卡、关闭边的事件只归档）。
10. 不做直接改 JSON/Markdown 定义文档（必须走 `editagent` + 封装写入）。
11. 不做“保存即生效”的 watch/自动 apply。
12. 不做双权威/双写：未完成定义权威迁移的字段不开放 apply（`POLICY_DENIED`）。
13. 不做临时通信边的人工编辑/隐藏（边是观察事实；UI 只筛选，不改写）。
14. MVP 只内建并启用 `message` 边/协议；`control` 仅保留类型名，**不定义/不启用**（D-282/D-291）。
15. 工作循环 FSM 不做并行分支、子 workflow、跨 agent 编排、动态生成状态、任意代码 guard（§5.11.8）。
16. 不做 Harness Contract 的运行时编辑（五状态/调度规则程序固定；升级走 ADR+代码，§2.6.4）。
17. MVP 不做全 Chorus 的批注/comment，只做通知/拍板（D-294/D-297）；后续扩展另立规格。
18. 不做协议 agent / meta group 群组协议设计；MVP 先点到点协议设计事件（§2.8.3）。
19. 当前宿主下不做“agent 自由招募”实现；产品 MVP 目标是自由招募（D-300），但当前以 Lead 代 spawn 过渡（§9.1）。

### 7.2 已闭合问题与实现前决定（无剩余用户问题）

**R1–R3 已由 D-301 裁决闭合：**

| # | 裁决 |
|---|---|
| R1 | 执行 owner = **team-architect 兼任**，负责派发、门禁、收口、审计；Lead 只做人-agent 沟通 |
| R2 | 架构 leader 的规范通知落在 **Chorus 通知/拍板模块** |
| R3 | `ownerAgentId` 必填、缺失标 `UNROUTED_ATTENTION`；拖拽锚点 `start/end/quote` |

> **产品规格无阻塞，可进入设计/实现拆分。** AGENTS.md 属人的写域，Agent/Lead 不自行改；本文记录“当前开发契约应为 team-architect 执行 owner”，但不等于 AGENTS 已改。

**实现前仍需 Lead/架构决定（不是用户问题）：**

1. 定义存储位置与权威迁移（L13，未迁移字段禁止 apply）；
2. `editagent`/`architecture` 组属 0029 schema 变更，按 R1 门禁（由执行 owner team-architect 落实）；
3. schema/视图 owner（建议 product-architect + team-architect 共管，design-lead 负责视图）；
4. `approvalRef` 载体（复用 decision 工具或新增最小 approval 记录）；
5. apply worker / FSM worker / Protocol registry / 通知模块的部署与故障恢复；
6. AGENTS.md 契约变更文本由用户确认后写入（Agent/Lead 不自行改）。

### 7.3 交付给下游的验收切片（建议，不是排期）

```text
S0 规格（本文）→ R1–R3 已由 D-301 闭合
S1 Harness Contract：五状态 + CI/TCRR/ERR 分区 + scheduler/probe/watcher + trace（程序固定）
S2 Protocol/Channel（message-only）：ProtocolDefinition registry + Channel + CommunicationEvent + Edge 投影
S3 只读架构图 + agent 页个人视图：节点/边/队列四态 + provenance + graphRevision/增量同步
S4 `editagent` inspect/propose：schema/引用/语义校验 + diff + change 暂存 + 审计（不写运行态）
S5 apply（T1 单字段）：idle 立即 + 非 idle 入队 + CAS + worker 消费 + 审计 + 自动回滚
S6 apply（P1 新 generation）：seed 记忆卡+摘要 + 旧代保留 + 失败回退
S7 Workflow FSM：最小状态机 + guard/exception/permission + run 审计 + 验收 + 失败/返工
S8 临时通信边 instrumentation：message open/close 按真实状态 + 实时 delta + 断线重同步（control 不启用）
S9 rollback（前向回滚 + 补偿 transition）+ 高风险字段 approvalRef
```

## 8. 与 D-221 / D-215 / D-230 / D-279 / D-284 / D-288–D-300 的冲突核对

| 决策 | 本 spec 是否冲突 | 说明 |
|---|---|---|
| D-221（tools 独立砖块） | 不冲突 | `architecture.editagent` 是 chorus-wrapped tool；绑定走 per-agent bindings，不写进角色字段 |
| D-223（粗细分级） | 不冲突 | `architecture` 粗组 + `editagent` 工具；可整体或按工具绑定；未来可在同组加只读/审计工具 |
| D-230（绑定时审批） | **需补充确认** | 工具绑定审批 + 高风险字段变更审批是两关；`approvalRef` 是高风险字段的变更前置记录，需 Lead 在 0029 体系内确认载体 |
| D-233/D-238（绑定权威 + 封装写入） | 不冲突 | `editagent` 是唯一写路径，不直接改 JSON/Markdown；审计/回滚集中 |
| D-215（工作流页只读） | **有限 supersede** | 仅“工作循环/验收”的语义条款（只读投影/不定义状态集合/不定义转换/不冒充 FSM）被 D-284 supersede；UI 只读条款默认保留（§6） |
| D-279（队列/高风险字段/命名） | 不冲突 | 非 idle 入队、同身份+新 generation+前向回滚、高风险字段 approvalRef、工具名 `editagent`/组 `architecture` |
| D-280/D-281（架构语义） | 不冲突 | 主图只含开发态 member 实例；边为通信（永久/临时）；图是自动推导的实时投影 |
| D-282（通信/实时） | 不冲突 | 临时边按真实状态、无 5 分钟保留；实时事件驱动+重同步；control 仍 BLOCKED |
| D-283（D5 下钻） | 不冲突 | 个人框架视图挂在 agent 页，从架构图 member 节点下钻 |
| D-284（可执行工作循环） | 不冲突 | v0.6 将其落为 Workflow FSM，并仅在其范围内有限 supersede D-215 语义 |
| D-285（v0.4 R1–R3） | 不冲突 | 已作为 v0.6 基线；D-215 UI 保留、Workflow FSM 后端执行 |
| D-286/D-287（领域/队列） | 不冲突 | Protocol/Channel/CommunicationEvent 与带类型队列项对齐；v0.6 正式化 Protocol/Channel |
| D-288（harness） | 不冲突 | §2.6 Harness Contract；harness 是 P0 运行时底座 |
| D-289/D-290（层级/术语） | 不冲突 | `TurnState`/`WorkflowRunState`；Definition vs State 边界见 §3.5 |
| D-291（本版修正） | 不冲突 | WorkflowDefinition 可定义状态；运行态不可手改；Harness 固定但不完备；Protocol/Channel 入 MVP；control BLOCKED |
| D-292（meta channel） | 不冲突 | Protocol owner 注册；meta channel 所有 agent 可注册；直接注入 CI；文本-only；可选前缀；ack/failure 发起者决定；control 不注册 |
| D-293–D-298（治理/通知） | **待正式化** | Lead 只沟通、架构审批交 team-architect、通知/拍板父类子类、comment 聚合一个事件、displayName 热改；AGENTS/角色表待同步 |
| D-299–D-300（治理/招募） | 不冲突 | Lead 只沟通；当前宿主 spawn 仅 Lead 可用，代 spawn 是过渡；产品目标是自由招募；displayName 热改/agentId 稳定 |
| D-301（R1–R3 闭合） | 不冲突 | 执行 owner = team-architect 兼任；通知落 Chorus 通知/拍板模块；comment ownerAgentId 必填/UNROUTED/start-end-quote；AGENTS 未改 |
| L13（禁止双语义） | 需遵守 | 定义存储与运行时投影分离；旧字段/旧路径不得留作兼容；变更审计保留历史 |

## 9. G. 治理角色、通知/拍板与热改名（D-293–D-301）

> 本节定义 MVP 语义与边界；**不改 `AGENTS.md`/角色表**。D-301 已裁决执行 owner = team-architect（兼任），但 `AGENTS.md` 属人的写域，Agent/Lead 不自行改；本文记录“当前开发契约应为 team-architect 执行 owner”，不等同于 AGENTS 已改。

### 9.1 治理角色（D-301 已裁决）

| 角色 | MVP 方向 | 不负责 |
|---|---|---|
| **Lead** | 只做**人-agent 沟通**（转达、澄清、用户交互） | 不再做派发、门禁亲跑、任务收口、审计落盘、架构设计审批（D-299/D-301） |
| **team-architect（架构 leader）** | **兼任执行 owner**：派发、门禁、收口、审计落盘；架构设计审批；规范通知用户；可提招募需求 | 当前宿主不能自行 spawn（见下）；不替 Lead 做人-agent 沟通 |
| **执行 owner** | **team-architect 兼任**（D-301 已定） | 不是 Lead；不改变 Lead 的人-agent 沟通职责 |

**宿主限制与过渡**：

- 当前 Agent Teams 宿主**只有 Team Lead 可调 `spawn_teammate`**。
- 因此 MVP 当前阶段：**team-architect 提招募需求 → 当前 Lead 代 spawn**；
- 这是**宿主限制下的过渡**，不代表 Lead 恢复派发/审批/收口职责；
- Chorus 产品 MVP 目标：**agent 可自由招募，不必经过 Lead**（后续实现/权限设计）。

**架构审批与通知**：

- 架构设计审批归 **team-architect**；Lead 不审批架构。
- team-architect 必须“规范适当地通知用户”；**D-301 裁决：通知落在 Chorus 通知/拍板模块**（产品内），不依赖 AGENTS 作为唯一承载。
- 当前 `AGENTS.md` 仍写 Lead 派发/门禁/审批，与实际方向冲突；**AGENTS.md 是人的写域，Agent/Lead 不自行改**；需用户确认变更文本后再改。
- 在 AGENTS 未改前：产品规格按“team-architect 执行 owner”设计；当前开发操作仍受现行 AGENTS 约束，不得由 Agent 自行宣称契约已切换。

### 9.2 通知/拍板/comment（D-294/D-297）

#### 9.2.1 对象模型

```text
AttentionItem（父类，一个通知或拍板）
  ├── Notice（通知子类）
  └── DecisionRequest（拍板子类）

AttentionItem {
  itemId, itemType: "notice" | "decision",
  title, bodyText, createdAt, createdBy,
  audience, ownerAgentId,          // owner 用于 comment 事件路由；MVP 必填
  status: "open" | "acknowledged" | "resolved" | "closed",
  comments: Comment[],
  linkedRefs: []
}

Comment {
  commentId, itemId, author, bodyText, createdAt,
  anchor: null | { start, end, quote }   // 拖拽选字范围；MVP 纯文本
}
```

- 通知/拍板是**同一父类对象的不同子类**；UI 各自设计但复用父类视图/组件（D-297）。
- MVP 通知形式 = **文本**；拍板也以文本为主，可带最小选项（approve/reject/request-changes）与结果。
- 用户可 comment；可**拖拽选择文字**后 comment；锚点存 `start/end/quote`，quote 用于校验/展示，不存富文本。

#### 9.2.2 comment 聚合与事件分发

```text
同一 AttentionItem 内的 comments
  → 聚合为 1 个 CommentBatchEvent
  → 分发给 item.ownerAgentId
  → owner 在自身队列/会话处理
```

- **一个通知/拍板内 comments 聚合成一个事件**，不是每条 comment 一个事件（D-297“暂时这么设计”）。
- 事件字段建议：

```jsonc
{
  "eventId": "attn-comment-batch-...",
  "category": "attention",
  "type": "attention.comment.batch",
  "itemId": "attn-...",
  "itemType": "notice | decision",
  "ownerAgentId": "dev-implementer",
  "commentIds": ["..."],
  "summaryRef": "bounded-comment-digest",
  "occurredAt": "RFC3339"
}
```

- 路由（D-301 已确认）：`ownerAgentId` **必填**；未填 → 不自动猜，标 `UNROUTED_ATTENTION`，通知创建者/Lead 补 owner。
- 拖拽锚点（D-301 已确认）：`anchor: { start, end, quote }`（纯文本），不存富文本。
- MVP 只对“通知/拍板”做 comment 事件化；后续扩展到全 Chorus（与批注版融合）另立规格。
- comment 内容不直接改定义；若 owner 认为要改，走 `editagent` 正常 apply。

#### 9.2.3 与现有 Decisions/批注版

- 与 `todo/decisions.md` 的决策不同：`DecisionRequest` 是**产品内用户拍板对象**，不等于决策索引；是否落决策由后续流程决定。
- 与 AGENT-UI-ANNOTATIONS 批注版的关系：MVP 只做通知/拍板，后续融合另立规格；不把批注系统强行塞进本对象。

### 9.3 displayName 热改（D-298/D-300）

```text
agentId       = 稳定 canonical id（路由/历史/审计都用它）
displayName   = 可热改的展示名（UI/消息/日志可显示）
```

- 热改 `displayName`：**不换 generation、不换 session、不改 agentId**；属元数据更新（A 类），审计记录 old/new。
- 历史/审计：事件记录 `agentId`（canonical）+ 可选 `displayNameSnapshot`；查询历史按 `agentId`，展示可用当前 displayName 或快照。
- 路由/权限/绑定：一律按 `agentId`，**不得用 displayName 当 key**；displayName 不要求唯一。
- 旧记录不因改名而重写；改名不改变历史归属。

### 9.4 AGENTS.md 边界（D-301）

- `AGENTS.md` 是**人的写域**；Agent/Lead **不自行改**角色契约、门禁、派发规则。
- 本文（产品规格）记录：当前开发契约**应为** `team-architect` 兼任执行 owner（派发/门禁/收口/审计），Lead 只做人-agent 沟通。
- **“规格记录” ≠ “AGENTS 已改”**：在用户确认变更文本并写入前，现行 AGENTS 仍是操作约束；任何 Agent 不得宣称契约已切换。
- 需要用户确认的契约变更文本由用户写入或明确授权；在此之前不改 AGENTS、不改角色表。

## 10. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-30 | v0.1 | 首版：D-277 收敛为双视图 schema、tool 定性、apply/审计/回滚/idle/记忆连续性、D-215 保持方案、MVP 不做项与 Q1–Q5 | agent-framework-mentor（T-0083） |
| 2026-11-30 | v0.2 | 合入 D-277 最终答复（编辑定义并应用、双视图、agent-facing 接口、idle、五类单元）；重写 A/B/C/D/E/F 与冲突表 | agent-framework-mentor（T-0083） |
| 2026-11-30 | v0.3 | 合入 D-279/D-280/D-281：架构图语义（member 节点 + 通信边、永久/临时、实时增量事件链）、`editagent`（architecture 组）、非 idle 入队 + apply worker、高风险字段审批、D-215 只读边界与 3 个剩余问题 | agent-framework-mentor（T-0084） |
| 2026-11-30 | v0.4 | 合入 D-282/D-283/D-284：临时边按真实状态（取消 5 分钟人工保留）、实时事件驱动+重同步、D5 架构节点下钻 agent 页；工作循环/验收升级为可执行 Workflow FSM（状态/转换/守卫/异常/权限/审计/回滚 + 最小 schema）；D-215 仅在个人工作循环/验收语义范围有限 supersede，UI 只读条款默认保留；剩余 R1–R3 | agent-framework-mentor（T-0087） |
| 2026-12-01 | v0.5 | 中间输入（未发布正文）：D-288/D-289/D-290 的 harness-first、`TurnState`/`WorkflowRunState`、Definition vs State、专业术语/可编辑性分析；作为 v0.6 的输入，不改变 v0.4 正文 | agent-framework-mentor（T-0089–T-0091） |
| 2026-12-01 | v0.6 | 合入 D-285–D-291：Harness Contract（五状态固定、不声称完备、升级走 ADR+代码）、Definition vs Runtime State 澄清（WorkflowDefinition 可定义状态，运行态实例不可手改）、ProtocolDefinition/Channel 入 MVP（message-only；control BLOCKED）、Protocol→Channel→CommunicationEvent→Edge、可编辑范围与 §3.5/§2.6/§2.7/§5.11.9 修订、R1–R3 更新 | agent-framework-mentor（T-0092） |
| 2026-12-01 | v0.7 | 合入 D-292–D-300：meta channel（所有 agent 可注册、直接注入 CI、文本-only、可选前缀、ack/failure 发起者决定、协议设计事件点到点）；Lead 只沟通/team-architect 架构审批/执行 owner 待设；通知/拍板父类子类+comment 聚合事件+拖拽选字；displayName 热改/agentId 稳定；新增 §2.8/§9，更新 R1–R3 | agent-framework-mentor（T-0095） |
| 2026-12-01 | v0.8 | 合入 D-301：执行 owner = team-architect 兼任（派发/门禁/收口/审计）；Lead 只沟通；架构通知落 Chorus 通知/拍板模块；comment ownerAgentId 必填/UNROUTED/start-end-quote 确认；R1–R3 闭合并标记产品规格无阻塞；§9.4 明确 AGENTS.md 属人写域、未自行改 | agent-framework-mentor（T-0096） |
