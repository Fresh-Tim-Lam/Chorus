# docs/research/agent-framework/ — agent 团队框架与个人框架学习调研 / MVP 规格（T-0082 + T-0083 + T-0084 + T-0086 + T-0087 + T-0088 + T-0089 + T-0090 + T-0091 + T-0092 + T-0095 + T-0096）

> **用途**：为用户「先学 DSH harness / agent framework 知识，再决定命名与可编辑 MVP」提供一份可讨论、可追溯的学习材料，并在 D-277 / D-279 / D-280 / D-281 / D-282 / D-283 / D-284 / D-285 / D-286 / D-287 / D-288 / D-289 拍板后收敛出可执行 MVP 规格、单 agent 框架设计、领域模型、harness 映射与层级/命名分析：把 DSH 的概念、Chorus 的现状与缺口、可编辑 MVP 的选项与待拍板问题摊开，**不替用户拍板术语，不把提议写成现状**。
> **目标读者**：用户（先学概念、再答问题、确认剩余拍板点）、Lead（转达与排期）、product-architect / team-architect（后续建模）、design-lead（编辑面与视图）、dev-implementer（后续实现者）。
> **关联文档**：[`dsh-harness-concepts.md`](dsh-harness-concepts.md)（DSH 概念表）、[`chorus-framework-gap.md`](chorus-framework-gap.md)（Chorus 对照与缺口）、[`editable-mvp-options.md`](editable-mvp-options.md)（可编辑 MVP 选项）、[`editable-mvp-spec.md`](editable-mvp-spec.md)（v0.8 规格，含 R1–R3 闭合/执行 owner/AGENTS 边界）、[`agent-framework-mvp-design.md`](agent-framework-mvp-design.md)（单 agent 框架 MVP 设计 v0.2）、[`domain-model-draft-analysis.md`](domain-model-draft-analysis.md)（D-286 领域模型草案分析）、[`harness-state-machine-mapping.md`](harness-state-machine-mapping.md)（D-288 harness 状态机映射）、[`living-shell-layer-model.md`](living-shell-layer-model.md)（D-289 躯壳/框架/智能表现层级与命名）、[`professional-terminology.md`](professional-terminology.md)（D-290 专业术语与可编辑性矩阵）、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/brief-and-questions.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/brief-and-questions.md)（5 分钟简报 + 问题）、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-spec-summary.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-spec-summary.md)（MVP 摘要 v0.8）、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/agent-framework-mvp-summary.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/agent-framework-mvp-summary.md)（单 agent 设计简报 v0.2）、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/domain-model-draft-summary.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/domain-model-draft-summary.md)（领域模型简报）、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/harness-mapping-summary.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/harness-mapping-summary.md)（harness 映射简报）、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/living-shell-layer-summary.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/living-shell-layer-summary.md)（层级/命名简报）、[`../../design/0026-agent-workflow-tab.md`](../../design/0026-agent-workflow-tab.md)（D-215）、[`../../architecture/team/operating-model.md`](../../architecture/team/operating-model.md)、[`../../../todo/decisions.md`](../../../todo/decisions.md) D-276 / D-277 / D-279 / D-280 / D-281 / D-282 / D-283 / D-284 / D-285 / D-286 / D-287 / D-288 / D-289、[`../../../todo/plan.md`](../../../todo/plan.md) §通信边/control。
> **状态**：学习材料 + 规格 v0.8 + 单 agent 设计 v0.2 + 领域模型分析 v1 + harness 映射 v1 + 层级/命名分析 v1 + 术语/可编辑性矩阵 v1（2026-12-01，agent-framework-mentor，T-0082 + T-0083 + T-0084 + T-0086 + T-0087 + T-0088 + T-0089 + T-0090 + T-0091 + T-0092 + T-0095 + T-0096）；**只读调研、概念整理、规格/设计与分析提案**，未改 `src/`、`tests/`、`todo/`、`decisions`、任务状态、索引；**AGENTS.md 属人写域，未改**。T-0082 学习材料；T-0083 D-277 规格；T-0084 D-279/280/281；T-0086 单 agent 设计；T-0087 D-282/283/284；T-0088 D-286 领域模型分析；T-0089 D-288 harness 映射；T-0090 D-289 层级/命名；T-0091 D-290 术语/可编辑性；T-0092 D-291 规格 v0.6；T-0095 D-292–D-300 规格 v0.7；T-0096 D-301 规格 v0.8（R1–R3 闭合）。control 仍 BLOCKED。

## 一句话结论

「agent 团队框架」和「agent 个人框架」应分别建模；两者都至少分**定义（declare）/ 运行态（runtime）/ 历史（history）**三层。Chorus 现在有大量团队事实、几乎没有个人框架定义对象；DSH 有定义层与运行态层，个人框架（preset/persona/capability）没有可编辑 GUI，团队运行态有实验性 Team 面板可写 roster/task，但没有团队定义 spec 编辑器。D-281 进一步确认：**架构图不是人工画图、不是可选视图，而是按设计自动推导的语义投影**（member 节点 + 通信边，实时增量）。因此「可编辑 MVP」的第一步不是画图，而是先定**编辑哪个定义对象、事件如何驱动投影、如何校验/审计/回滚**；D-215 的只读边界只约束「工作流页」这一表面，与独立的架构图/编辑接口不必然冲突。

## 职责

本目录只承载一件事：**把「agent 团队框架 + agent 个人框架」这两个概念讲清楚，并把它与 Chorus 现状、DSH 实现、可编辑 MVP 决策连接起来**。具体交付七项：

1. DSH 概念表：agent / agent preset / persona / mode / model provider / session / turn-step-round / tool / skill / context / subagent / team / task / event / workflow 的定义、生命周期、证据路径；
2. Chorus 对照：团队框架 vs 个人框架的现行事实、设计层、规划层，以及 G1–G14 缺口；
3. 可编辑 MVP 的 2–3 种建模选项、代价、与 D-215 的关系、需用户拍板的问题；
4. 给用户的 5 分钟学习简报 + 3–5 个精准问题；
5. D-277 拍板后的可执行规格：双视图 schema、agent-facing tool 定性、apply/idle/审批/审计/回滚/记忆连续性、D-215 保持方案、剩余拍板问题；
6. D-279/D-280/D-281 后的 v0.3 规格：架构图语义（member 节点 + 通信边、永久/临时、实时增量事件链）、`editagent`（architecture 组）、非 idle 入队 + apply worker、高风险字段审批、同身份+新 generation+前向回滚；
7. 单 agent 框架 MVP 设计：五类单元、declare/runtime/history/apply 四层、generation 流程、个人视图、与团队/架构/editagent 的关系、5 个决策点；control 通信保持 BLOCKED。

## 边界

**不做实现**：不改 `src/`、`tests/`、产品代码、测试、todo、decisions、任务状态、索引；不 commit；不写产品补丁。
**不替用户拍术语**：命名候选只以「槽位 + 候选词 + 碰撞说明」呈现，不推荐最终名；中文/英文命名由用户拍板。
**不直接 supersede D-215**：只说明「什么会冲突、什么不会」，是否 amend/supersede 由用户拍板并另行登记决策。
**不把 DSH 概念等同于 Chorus 事实**：DSH 是外部本地 checkout 的证据，不是 Chorus 已具备的能力；引用必须带路径与章节。
**不覆盖相邻主题**：不做 UI 视觉设计、不做 schema 实现、不重写 0029 工具注册表、不定义正式 FSM。
**不把「可编辑」写成需求定案**：D-277 已拍板「编辑定义并应用到运行态」；本目录只把该目标收敛为规格与剩余问题，不替用户拍剩余术语、审批粒度、团队范围。

## 依赖

**上游（本次调研的输入）**：

- 用户原话与边界：`evidence/AGENT-FRAMEWORK-LEARNING-001/user-clarifications.md`、`todo/decisions.md` D-211 / D-215 / D-221 / D-276；
- Chorus 现行契约与概念：`AGENTS.md`、`docs/architecture/concepts/skill-tool-agent-capability.md`、`docs/architecture/concepts/task-run-session-workitem.md`、`docs/architecture/concepts/protocol-contract-spec.md`、`docs/architecture/team/operating-model.md`、`docs/architecture/team/contract-owners.md`；
- Chorus 设计层：`docs/design/0023`–`0029`（尤其 0026 工作流页 / D-215、0029 工具注册表）；
- Chorus 机器事实：`team/roles/manifest.json`、`team/tools.json`、`team/agent-bindings.json`、`team/dispatch-log.jsonl`、`.chorus/workspace.json`；
- 外部证据：本地只读 DSH checkout `D:\deepseek-harness`（commit `9fb030ad35`，2026-11-02）的 `docs/` 与 `packages/*/README.md`。

**下游（谁依赖本目录）**：

- 用户：先读简报与概念表，再答 Q1–Q5；
- Lead：把问题转给用户，决定是否开「建模 / schema / 编辑器」后续任务；
- product-architect / team-architect：决定两层框架的字段与事实源；
- design-lead：决定编辑面与只读视图的关系（是否触碰 D-215）；
- dev-implementer：在拍板后才实现。

**横洋依赖（写域限制）**：本目录不写 `docs/research/README.md` 与 `docs/conventions/docs-management.md` 的目录登记；父目录索引补登由 Lead / docs-curator 统一处理（先例：`vscode-layout-dnd/README.md` 同样注明）。

## 设计取舍

- **先分层再命名**：命名混乱的根因是定义/运行/历史三层混用；因此先给三层的判别方法，再给命名槽位，避免「先起名再找语义」。
- **DSH 只作证据，不作 Chorus 蓝图**：DSH 的 preset/TeamSpec/TeamService 是重要参照，但 Chorus 的团队契约与运行时是另一套；文中显式区分「DSH 事实」与「Chorus 现状/建议」。
- **把「可编辑」拆成四问**（对象、层、生效时机、安全证明）：这是本目录认为最容易被跳过、也最贵的一步；不拆就会把「保存按钮」当成 MVP。
- **D-215 冲突分类而非一刀切**：区分「另建编辑面（不冲突）」与「在工作流页内编辑（冲突）」，避免把现行决策当成不可讨论的墙，也避免静默绕过。
- **缺口按阻塞程度排序**：G1–G14 不是平等清单；先解决「没有统一对象」「三层混用」「role vs member」三项，才谈 UI。
- **问题少而准**：只给 5 个问题，每个都附带「为什么问 / 可选方向 / 例子」，因为用户要的是快速讨论，不是 30 页问卷。

## 约束

- 写域仅 `docs/research/agent-framework/` 与 `evidence/AGENT-FRAMEWORK-LEARNING-001/`；
- 遵守 `AGENTS.md` 不变量 L12：文件夹 README 五段语料、引用写「文件夹/文件」不写行号、现状与规划分开写；
- 所有 DSH 证据必须可回到本地 checkout 的文档/README 章节；外部链接若使用必须可解析；
- 不把「未实现/未验证」写成「已实现」；DSH 概念不得被读成 Chorus 能力；
- 不伪造共识：本目录是单一知识角色的产出，未经独立评审，结论级别是「学习材料 + 建议」，不是验收结论；
- 不替用户回答开放问题；Q1–Q5 必须原样交给用户。

## 本目录内容

| 文件 | 说明 |
|---|---|
| [`README.md`](README.md) | 本页：五段语料 + 目录索引 + 一句话结论 |
| [`dsh-harness-concepts.md`](dsh-harness-concepts.md) | DSH 概念表：平台/个人/团队/任务/事件、生命周期、证据路径、DSH 未提供的项 |
| [`chorus-framework-gap.md`](chorus-framework-gap.md) | Chorus team vs personal 对照、现行事实/设计/规划三层、DSH 映射、G1–G14 缺口 |
| [`editable-mvp-options.md`](editable-mvp-options.md) | 可编辑 MVP 的 A/B/C 三选项、D-215 边界、对比表、命名槽位、5 个待拍板问题 |
| [`editable-mvp-spec.md`](editable-mvp-spec.md) | v0.8 规格：**R1–R3 闭合**（执行 owner=team-architect、架构通知落 Chorus、comment ownerAgentId/UNROUTED/start-end-quote）、Harness Contract、Workflow FSM、Protocol/meta channel、治理/通知/拍板/热改名、AGENTS 未改边界、D-215 有限 supersede |
| [`agent-framework-mvp-design.md`](agent-framework-mvp-design.md) | 单 agent 框架 MVP 设计 v0.2：五类单元、四层、generation 流程、agent 页个人视图、与团队/架构/editagent 关系、已确认 D1–D5；control 仍 BLOCKED |
| [`domain-model-draft-analysis.md`](domain-model-draft-analysis.md) | D-286 用户领域模型草案分析：对照 v0.4 的逐项判定、对象层级、Event/Task/Apply/Communication 区分、Protocol/Channel/Team/RoleSpec、P0–P4 正式化顺序；control 仍 BLOCKED |
| [`harness-state-machine-mapping.md`](harness-state-machine-mapping.md) | D-288 harness 状态机映射：harness 作为 P0 运行时底座、双 FSM 嵌套、CI/TCRR/ERR 与 agent 队列项分流、scheduler/probe/watcher 缺口；control 仍 BLOCKED |
| [`living-shell-layer-model.md`](living-shell-layer-model.md) | D-289 层级/命名分析：用“生命躯壳/框架封装/智能表现”重述 L0–L4；`HarnessState`/`WorkflowState` 命名候选 A–D；双 FSM 隔离的权限/时钟解释；control 仍 BLOCKED |
| [`professional-terminology.md`](professional-terminology.md) | D-290 专业术语与可编辑性矩阵：Runtime/Definition/Behavior 三层；State 不可直接编辑的原因与正确路径；中英对照/简名；control 仍 BLOCKED |
| [`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/brief-and-questions.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/brief-and-questions.md) | 给用户的 5 分钟学习简报 + 3–5 个精准问题（T-0082 交付入口） |
| [`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-spec-summary.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-spec-summary.md) | 给用户的 5 分钟 MVP 规格摘要 v0.7（T-0095 交付入口） |
| [`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/agent-framework-mvp-summary.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/agent-framework-mvp-summary.md) | 给用户的单 agent 框架 5 分钟设计简报 v0.2（T-0086/T-0087 交付入口） |
| [`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/domain-model-draft-summary.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/domain-model-draft-summary.md) | 给用户的领域模型草案 5 分钟分析简报（T-0088 交付入口） |
| [`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/harness-mapping-summary.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/harness-mapping-summary.md) | 给用户的 harness 状态机 5 分钟映射简报（T-0089 交付入口） |
| [`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/living-shell-layer-summary.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/living-shell-layer-summary.md) | 给用户的“躯壳/框架/智能表现”5 分钟层级与命名简报（T-0090 交付入口） |
| [`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/professional-terminology-summary.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/professional-terminology-summary.md) | 给用户的专业术语与可编辑性 5 分钟简报（T-0091 交付入口） |
| [`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-decisions-d277.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-decisions-d277.md) | D-277 用户拍板原话（既有输入，非本目录新增） |
| [`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/user-clarifications.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/user-clarifications.md) | D-276 用户原话与 Lead 解释（既有输入，非本目录新增） |

## 事实分级（本目录遵守）

| 标签 | 含义 | 本目录例子 |
|---|---|---|
| **现行事实** | 当前生效、可指到文件/运行时的 | D-215 工作流页只读；`team/agent-bindings.json` 是权威绑定；`team/protocols.json` 缺失 |
| **设计** | 已登记的设计文档，未实现 | 0026 工作流页（D-215 生效但未实现）；0029 工具注册表设计 |
| **规划** | 已提议、未批准/未启动 | `team/skills/`（0013 提议）；6 角色任务团队；Capability 注册表 |
| **外部证据** | 来自 DSH 本地 checkout 的概念与行为 | DSH preset 编辑只影响新 Agent；TeamSpec 是导入导出视图 |
| **建议** | 本目录的判断，未经用户/Lead 拍板 | 「先定定义层再做编辑器」；A→B→C 的依赖关系 |

## 关键结论（16 条）

1. **两层必须分开**：team framework（多 agent 组织）与 personal framework（单 agent 组成）字段、生命周期、事实源都不同，不能共用一套对象。
2. **三层必须分开**：定义/运行态/历史一混，就会出现「把 roster 当契约」「把投影当定义」「把记忆当事实」的旧问题。
3. **Chorus 的团队事实很丰富，个人框架定义几乎为空**：编辑器若先做团队，会相对容易；若先做个人，需要先造定义对象。
4. **DSH 的可编辑性有硬约束**：preset/model 在会话创建时固定，编辑只影响新 Agent；团队运行态有实验性 Team 面板（写 roster/task/message）与 Team API，但没有团队定义 spec 编辑器；TeamSpec 只是视图。Chorus 若要求「保存即生效」，必须自建 apply/回滚。
5. **D-215 只锁「工作流页」这一表面**：独立编辑面不冲突；在图上编辑才冲突。这个区分决定 MVP 的第一步。
6. **D-277 收敛后（T-0083）**：MVP = 两个只读视图 + agent-facing `chorus-wrapped` 工具组 + 两类 apply（团队 in-place / 个人新 generation）+ fail-closed idle 判据 + 审计/回滚；D-215 在 MVP 下不需要修改。
7. **D-279/D-280/D-281 收敛后（T-0084）**：架构图是开发态 agent 语义结构投影（member 节点 + 通信边，永久/临时，实时增量），工具定名 `editagent`（architecture 组），非 idle 入队由 apply worker 处理，高风险字段才需 approvalRef，记忆卡不强制；回滚前向回滚。
8. **单 agent 框架（T-0086）**：一个 agent = 稳定身份 + 当前 generation；五类单元分属定义/运行态/历史；编辑定义 → 新 generation（记忆卡+摘要 seed），改记忆卡 → 下一次 generation；control 通信仍 BLOCKED，本文不定义。
9. **D-282/D-283/D-284 收敛后（T-0087）**：临时边按真实状态（无 5 分钟保留）、实时事件驱动+重同步、D5 架构节点下钻 agent 页；工作循环/验收升级为**可执行 Workflow FSM**，仅在其语义范围有限 supersede D-215（UI 只读条款默认保留，需用户确认）；control 仍 BLOCKED。
10. **D-286 领域模型草案分析（T-0088）**：tools/通信/provider 方向对；但 RoleSpec（模板）/PersonalFramework（实例）/Agent（identity+generation）要分层；Event 是事实，Task/ApplyChange/Communication 是对象；agent 队列是带类型队列项；Team = members+roles+channels+tasks；Channel 是对象、Edge 是投影。正式化先写 Event/Queue ADR，再 Protocol/Channel（control 仍 BLOCKED）。
11. **D-288 harness 映射（T-0089）**：应把单 agent harness 作为正式化 **P0 运行时底座**（v0.5 重排 harness→单 agent→protocol/channel→team→UI）；Harness FSM（PENDING/REQUEST/WAIT/CALL/PROCESS）与 Workflow FSM（D-284）**嵌套但不合并**；CI/TCRR/ERR 是 harness 事件，Task/Apply/Communication 是 agent 队列项，由 adapter 将 Task/Communication 转成 CI（apply 不进 harness）；scheduler/probe/watcher 仍需 Harness Contract；control 仍 BLOCKED。
12. **D-289 层级/命名分析（T-0090）**：“生命躯壳”对应 L0 harness + L0.5 事件分类，“框架封装”对应 L1 单 agent 框架，“智能表现”是模型在两层约束下的行为表现而非可编辑层；`HarnessState`/`WorkflowState` 是技术内部名，建议 `TurnState`/`WorkflowRunState`（用户侧“运行循环状态/工作流程状态”），命名可改但双 FSM 权限/时钟隔离不可合并；control 仍 BLOCKED。
13. **D-290 术语/可编辑性（T-0091）**：`TurnState`/`WorkflowRunState`/Session/QueueItem 当前状态/Edge 当前状态都是运行态观察，不可直接编辑；可编辑的是定义（Harness Contract 默认程序固定、WorkflowDefinition、PersonalFrameworkDefinition、RoleSpec、ProtocolDefinition、Channel 设定）；智能表现/Trace/UI 投影不可直接编辑。正确改变状态的方式是改定义后 apply，或显式命令触发合法 transition；control 仍 BLOCKED。
14. **D-291 规格 v0.6（T-0092）**：`WorkflowDefinition` 可定义工作流状态/转换/守卫/异常/权限/验收，运行态实例不可手改；Harness Contract 五状态 MVP 程序固定但不完备，升级走 ADR+代码；ProtocolDefinition/Channel 入 MVP 必做层（message-only），control 仍 BLOCKED；Protocol→Channel→CommunicationEvent→Edge 串起。
15. **D-292–D-300 规格 v0.7（T-0095）**：meta channel 所有 agent 可自由注册、直接注入 CI、文本-only、ack/failure 发起者决定；Lead 只做人-agent 沟通，架构审批归 team-architect，执行 owner 待设；通知/拍板父类子类、comments 聚合成一个事件分发 owner、displayName 热改/agentId 稳定；control 仍 BLOCKED。
16. **D-301 规格 v0.8（T-0096）**：R1–R3 闭合——执行 owner = team-architect 兼任（派发/门禁/收口/审计），Lead 只沟通；架构通知落 Chorus 通知/拍板模块；comment ownerAgentId 必填/UNROUTED/start-end-quote；产品规格无阻塞可拆分；AGENTS.md 属人写域未改。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-30 | v0.1 | 首版：五段语料 + 四份交付物索引 + 事实分级 + 关键结论 | agent-framework-mentor（T-0082） |
| 2026-11-30 | v0.2 | 增补 `editable-mvp-spec.md` 与 MVP 摘要入口；状态升 v0.2；职责/边界/关键结论同步 D-277 | agent-framework-mentor（T-0083） |
| 2026-11-30 | v0.3 | 规格升 v0.3：合入 D-279/D-280/D-281（架构图语义、临时通信边、实时链、editagent、apply 队列、高风险字段审批）；README 同步 | agent-framework-mentor（T-0084） |
| 2026-11-30 | v0.4 | 增补 `agent-framework-mvp-design.md` 与单 agent 设计简报入口；README 同步 D-282/T-0086；control 仍 BLOCKED | agent-framework-mentor（T-0086） |
| 2026-11-30 | v0.5 | 规格升 v0.4：合入 D-282/D-283/D-284（临时边真实状态、D5 下钻、可执行 Workflow FSM、D-215 有限 supersede、剩余 R1–R3）；README/设计文档/摘要同步 | agent-framework-mentor（T-0087） |
| 2026-11-30 | v0.6 | 增补 `domain-model-draft-analysis.md` 与领域模型简报入口；README 同步 D-286/T-0088；control 仍 BLOCKED | agent-framework-mentor（T-0088） |
| 2026-12-01 | v0.7 | 增补 `harness-state-machine-mapping.md` 与 harness 映射简报入口；README 同步 D-288/T-0089；control 仍 BLOCKED | agent-framework-mentor（T-0089） |
| 2026-12-01 | v0.8 | 增补 `living-shell-layer-model.md` 与层级/命名简报入口；README 同步 D-289/T-0090；control 仍 BLOCKED | agent-framework-mentor（T-0090） |
| 2026-12-01 | v0.9 | 增补 `professional-terminology.md` 与术语/可编辑性简报入口；README 同步 D-290/T-0091；control 仍 BLOCKED | agent-framework-mentor（T-0091） |
| 2026-12-01 | v0.10 | 规格升 v0.6：Harness Contract、Definition vs State、Protocol/Channel（message-only）、D-291；README 索引同步 T-0092；control 仍 BLOCKED | agent-framework-mentor（T-0092） |
| 2026-12-01 | v0.11 | 规格升 v0.7：meta channel、治理角色、通知/拍板/comment、displayName 热改、D-292–D-300；README 索引同步 T-0095；control 仍 BLOCKED | agent-framework-mentor（T-0095） |
| 2026-12-01 | v0.12 | 规格升 v0.8：D-301 R1–R3 闭合、执行 owner=team-architect、AGENTS 未改边界；README 索引同步 T-0096；control 仍 BLOCKED | agent-framework-mentor（T-0096） |
