# docs/architecture/ — 项目运行态 overview、团队组织模型、概念体系、业务语义与 Agent 运行时语义

> **用途**：存放五类架构级文档：① **运行态 overview**（[`overview.md`](overview.md)，slow-leader 维护）——当前阶段、运行时架构、能力、缺口、角色、文档漂移；② **团队组织模型**（[`team/`](team/README.md)，team-architect 维护）——角色/写域/契约 owner/通信/上下文治理/直通用户通道；③ **概念体系**（[`concepts/`](concepts/README.md)，team-architect 维护）——Event/Log/Audit、Protocol/Contract/Spec 等概念的可执行定义与注册机制；④ **业务语义域**（[`intent/`](intent/README.md)，product-architect 维护）——Intent Contract 的事件源、状态机、权限、审计与存储等产品业务逻辑；⑤ **Agent 运行时语义域**（[`agent/`](agent/README.md)，product-architect 维护）——Agent Pre-Read Gate 等运行时执行前语义、配置/证据/门禁。五者都是“人和 Agent 进入项目时的当前事实/定义导航”，不是新的产品契约。
> **目标读者**：Lead、用户、新加入成员、需要判断“现在到底有什么 / 谁负责什么 / 某个词是什么意思”的 Agent。
> **关联**：[`../design/0018-fast-slow-leadership-and-requirement-triage.md`](../design/0018-fast-slow-leadership-and-requirement-triage.md)（慢 leader 职责与文档体系）、[`../design/0019-human-facing-communication-skill.md`](../design/0019-human-facing-communication-skill.md)、[`../design/0021-dialectical-review-and-feedback.md`](../design/0021-dialectical-review-and-feedback.md)、[`../../arch/README.md`](../../arch/README.md)（Covenant 图示契约）、[`../reference/architecture.md`](../reference/architecture.md)（架构草案 v0）、[`../README.md`](../README.md)（docs 总索引）、[`../../AGENTS.md`](../../AGENTS.md)。

## 职责

- 维护五类“当前事实/当前定义”：
  1. 运行态 overview：阶段、架构、能力、缺口、角色、漂移（每节来源 + 最后核验时间）；
  2. 团队组织模型：拓扑、角色/写域、契约 owner、并行/上下文规则、直通用户通道（提案/裁决状态显式）；
  3. 概念体系：概念定义、边界、关系、状态与证据、注册/准入/冲突机制；
  4. 业务语义域：Intent Contract 的事件源/状态机/权限/审计/存储等产品业务定义；
  5. Agent 运行时语义域：Agent Pre-Read Gate 等执行前语义、配置/证据/门禁与边界。
- 发现文档与代码/任务板/chronicle 冲突时，登记漂移并交 team-architect（执行 owner）审计、必要时交用户裁决；不自行改他域事实源。

## 边界

- **不是**图示契约（`arch/*.cvn.yaml`）与架构草案（`docs/reference/architecture.md`）的替代；三源冲突时以代码/任务板/chronicle 为准；
- **不**维护活跃计划（在 `todo/plan.md`）、不维护决策正文（在 `todo/decisions.md`）、不维护指标口径（在 `.chorus/metrics.yaml`）；
- **不**复制用户原话或长篇设计正文，只做摘要 + 指针；原话唯一档案在 `docs/chronicle/`；
- **不**把提案写成现状：overview 用 `last_verified_at`；team/concepts 用 `已实现 / 仅文档约定 / 规划中` 标记与证据；
- 写者分工（与 `AGENTS.md` §2.1 同源，已登记进 `team/module-owners.md`）：`overview.md`/`multi-workspace.md`/`src-module-layout-audit.md` = slow-leader；`team/**` 与 `concepts/**` = team-architect；`intent/**`、`agent/**`、`skills/**` = product-architect（业务/运行时语义，不是 UI/视觉设计）；`memoria-markdown/**` = markdown-porter；`README.md` 总索引由 team-architect 维护，子目录 owner 提供条目。

## 依赖

- 输入事实源：代码与 README（`src/`、`scripts/`、`package.json`）、任务板（DSH 共享任务板与 `.chorus/tasks/board.jsonl`）、`team/dispatch-log.jsonl`、`docs/chronicle/`、`todo/plan.md`、`arch/README.md`、`.chorus/workspace.json`、`docs/design/**`；
- 输出消费者：Lead、用户、新成员 onboarding、design 文档的“现状”引用、后续 Chorus 团队组织/概念能力实现；
- 触发：里程碑/阶段切换、架构或运行方式变化、团队角色变化、发现漂移、月度审计、概念新增/冲突裁决。

## 设计取舍

1. **为什么分三个子目录/文件而不是一个 overview**：overview 是高频更新的运行态事实；团队组织模型是低频、可裁决的语义契约；概念体系是跨文档/代码/数据的定义权威。三者读者与生命周期不同，混放会让事实、提案、定义互相污染。
2. **为什么强调 `last_verified_at`/状态标记**：项目快速迭代，任何“现状/定义”都会过期；没有核验时间与证据的事实等于记忆。
3. **为什么只写事实 + 指针**：避免与 `arch/`、`todo/`、`chronicle/`、`.chorus/` 形成第二事实源；本目录只回答“现在有什么/谁负责/这个词什么意思、去哪看”。
4. **为什么团队/概念文档要标“提议/已裁决”**：用户明确区分规划与现状（AGENTS §7.10 用语纪律）；本目录是组织与概念治理的提案主载体，裁决后由 Lead 同步权威文件。
5. **为什么不复制用户原话**：原文只存 chronicle 一处（防摘要漂移与多处不一致）。

## 约束

- 只写已核实事实；未核验内容标 `unverified` 或写入“待确认”；
- 每节给来源（workspace 相对路径/命令/时间）；提案与事实分节；
- 更新 `overview.md` 时同步“变更记录”和 `last_verified_at`；新增/移动文档按 docs 纪律同步 `docs/README.md`；
- 不写密钥、个人信息、绝对本机路径；不 commit（由 Lead 决定）。

## 索引

| 文件 | 内容 | 状态 | 维护者 |
|---|---|---|---|
| [`overview.md`](overview.md) | 项目运行态 overview | 生效（2026-11-19 首版） | slow-leader |
| [`multi-workspace.md`](multi-workspace.md) | 多工作区架构方案：注册表/校验/损坏恢复、daemon 生命周期对比与 P0 停旧启新、切换语义、添加/移除/最近、IPC 与 API 边界、P0/P1 顺序、未验证项 | 提议（2026-11-19，待 Lead/用户拍板；与 task-80 对齐） | slow-leader |
| [`src-module-layout-audit.md`](src-module-layout-audit.md) | src 模块目录审计与重构方案：逐模块现状/依赖/循环、目标目录树、逐文件移动映射、shim/迁移规则、守卫 G1–G9、“先守卫后重构”、P0/P1 验收 | 审计+提议（2026-11-19；不改 src） | slow-leader |
| [`team/README.md`](team/README.md) | 团队组织模型目录规则与索引 | 生效（本目录） | team-architect |
| [`team/team-organization-audit.md`](team/team-organization-audit.md) | 团队结构审计：roster 四源漂移、角色错配、契约 owner 缺位、并行/上下文/机器强制缺口 | 审计（2026-11-20，提议） | team-architect |
| [`team/operating-model.md`](team/operating-model.md) | 团队协作与组织模型 v0：职责拓扑、角色/写域、动态契约 owner、并行/上下文、生命周期、通信、冲突升级 | 提议 v0（待 Lead/用户裁决） | team-architect |
| [`team/contract-owners.md`](team/contract-owners.md) | 契约 owner 登记（C-01…C-19）与动态指派/交接规则、当前偏差 | 提议 v0（临时登记） | team-architect |
| [`team/direct-user-channel.md`](team/direct-user-channel.md) | 成员→用户直通通道硬需求、DSH 当前原样转发协议、Chorus 身份/权限/审计/预算/离线规划 | 硬需求 + 规划 | team-architect |
| [`concepts/README.md`](concepts/README.md) | 概念模型 v0：分层/关系图/总表/命名规则/状态标记/索引 | 定义 v0（2026-11-20） | team-architect |
| [`concepts/concept-audit.md`](concepts/concept-audit.md) | 概念现状审计：散落位置、同词异义/异词同义、无单一权威源证据 | 审计（2026-11-20） | team-architect |
| [`concepts/event-log-audit.md`](concepts/event-log-audit.md) | Event / Log / Audit 定义与现状 | 定义 v0 | team-architect |
| [`concepts/protocol-contract-spec.md`](concepts/protocol-contract-spec.md) | Protocol / Contract / Spec 定义与现状 | 定义 v0 | team-architect |
| [`concepts/pipeline-workflow-trigger.md`](concepts/pipeline-workflow-trigger.md) | Pipeline / Workflow / Trigger 定义与现状 | 定义 v0 | team-architect |
| [`concepts/skill-tool-agent-capability.md`](concepts/skill-tool-agent-capability.md) | Skill / Tool / Agent / Capability 定义与现状 | 定义 v0 | team-architect |
| [`concepts/task-run-session-workitem.md`](concepts/task-run-session-workitem.md) | Task / Run / Session / Work Item 定义与现状 | 定义 v0 | team-architect |
| [`concepts/intent-decision-design.md`](concepts/intent-decision-design.md) | Intent Contract / Decision / Design Doc 定义与现状 | 定义 v0 | team-architect |
| [`concepts/concept-registry.md`](concepts/concept-registry.md) | 概念注册表 schema、准入、冲突处理、机器化路线与当前注册表 | 机制 v0 | team-architect |
| [`intent/README.md`](intent/README.md) | Intent Contract 业务域入口：业务逻辑归属（product-architect）、边界/依赖/约束、文件索引、跨文档漂移登记 | 定义 v0 | product-architect |
| [`intent/domain-model.md`](intent/domain-model.md) | Contract / Revision / ContractEvent / Comment / Confirm / Reject / Projection 定义、关系、领域不变量、与 Task/Design Lab 关联 | 定义 v0 | product-architect |
| [`intent/event-schema-and-state-machine.md`](intent/event-schema-and-state-machine.md) | 事件 envelope、10 类事件、契约/revision 状态机、幂等/冲突/stale/seq/重放、错误码、建议 API 面 | 定义 v0 | product-architect |
| [`intent/permissions-audit-storage.md`](intent/permissions-audit-storage.md) | 权限矩阵/执行层、审计层与可见层、评论治理、存储布局/哈希、保留/导出/重放、Task/Design Lab 绑定 | 定义 v0 | product-architect |
| [`intent/open-questions.md`](intent/open-questions.md) | 待用户拍板的 7 个业务问题（选项/推荐/影响）+ 新发现待确认项 + 内部默认 | 待拍板 | product-architect |
| [`intent/implementation-gap.md`](intent/implementation-gap.md) | 与现有实现差距、可复用先例、P0 切片（I1–I5）与验收、阻塞项、MVP 不做清单 | 差距审计 + 规划 | product-architect |
| [`agent/README.md`](agent/README.md) | Chorus Agent 运行时语义域入口：Pre-Read Gate 归属/边界/依赖/约束、文件索引 | 定义 v0 | product-architect |
| [`agent/pre-read-gate.md`](agent/pre-read-gate.md) | Agent Pre-Read Gate 语义：定义表、门点、状态机、摘要策略、上下文边界、**多维判定（启动事件/唤醒/压缩）**、Disable Request、边界、实现落点 | 语义 v0.5（未实现） | product-architect |
| [`agent/pre-read-schema.md`](agent/pre-read-schema.md) | 配置/证据/事件 schema、校验、metrics kind、存储、投影、版本迁移；Protocol（规范类+CP/EP/LP）+ 版本化摘要字段 + Disable Request 状态 | schema v0.4 | product-architect |
| [`agent/pre-read-options.md`](agent/pre-read-options.md) | 决策记录：Q1/Q4（修正）/P1（修正）/P3 已拍板、task-171/172/173/174 已定；Q2/Q3 研讨中；P2/P4–P8 待拍板；Q5–Q8 待确认 | 已拍板 + 研讨中 + 待拍板 | product-architect |
| [`agent/pre-read-protocols.md`](agent/pre-read-protocols.md) | 用户原话、Protocol（规范类+CP/EP/LP）类型表、摘要策略、触发矩阵、团队组合、skill/经验、上下文边界、**多维判定矩阵+启动事件/唤醒/压缩**；P1/P3 已拍板、P2/P4–P8 待拍板 | 设计模型 v0.4 | product-architect |
| [`agent/pre-read-glossary.md`](agent/pre-read-glossary.md) | **MVP 最小术语表（5 个）**：Pre-Read Gate / Reading Set / Protocol（含 CP/EP/LP） / Read Evidence / Disable Request；含 Start Event/Trigger Event 解释性边界 | 已拍板 v1.3 | product-architect |
| [`agent/pre-read-disable-request.md`](agent/pre-read-disable-request.md) | Q4 修正：默认必读、只能发 Disable Request（复用 `/api/decisions`/Decisions 屏）、pending 仍强制、approve 才关闭、reject 保持；Decision 映射（kind/字段/发起/审批/幂等/审计/metrics kind） | 已拍板 v1 | product-architect |
| [`agent/pre-read-summary-lifecycle.md`](agent/pre-read-summary-lifecycle.md) | ProtocolSummaryRef 创建/审批/版本/失效/存储/回退全文/证据绑定；owner vs Lead vs user 边界；MVP 6 步流程 + P1 UI/API 预留 | 设计 v0 | product-architect |
| [`agent/pre-read-decision-pack.md`](agent/pre-read-decision-pack.md) / [`.json`](agent/pre-read-decision-pack.json) | **拍板数据包**：22 条待定项 → Runtime Decision Request payload（A/B/C+推荐）；13 阻塞/9 可后置；JSON 可直接 POST `/api/decisions` | 数据包 v0.1（未拍板） | product-architect |
| [`agent/decision-workspace-scope.md`](agent/decision-workspace-scope.md) | 跨工作区拍板契约：**控制面枚举 root、读各自 decisions.jsonl、按 (workspaceId,id) 包装合并**；所有工作区名字/真实计数/筛选；在线 resolve、离线仅看；不改 schema/journal、renderer 不写 JSONL；W1–W8 | 契约 v2 | product-architect |
| [`agent/acceptance-decision-loop.md`](agent/acceptance-decision-loop.md) | **验收项事件闭环（task-202/203）**：用户变更→task.completed→agent 生成 Acceptance Decision（kind `acceptance` + payload）→进 Decisions 屏/DecisionPage；user 唯一审批，completed≠accepted；blocking 条件化/CDP 预检/失败 todo/过期 SLA/步骤结果 P0-P1；AD1–AD12 | 设计 v1 | product-architect |
| [`agent/decision-evidence-location-authoring.md`](agent/decision-evidence-location-authoring.md) | **拍板证据定位写入契约（task-249）**：excerpt 仅历史兼容/展示；新证据 `path`⇒`location`（startLine/endLine 或 blockId）否则 `schema_error` 拒绝；legacy `legacyLocateByExcerpt` 只读 fallback 不回填；URL/纯文本/workspace 规则；agent/CLI/UI authoring；P0/P1/dev 清单；EL1–EL6 | 契约 v1（待确认） | product-architect |
| [`agent/pre-read-seminar-brief.md`](agent/pre-read-seminar-brief.md) | 研讨素材：目标/必答问题、五层、Protocol/摘要/skill/上下文/例子、E1–E6 触发、边界、Q2/Q3/协议实验、议程、Top 14 分歧 | 研讨素材 v0.3 | product-architect |
| [`skills/README.md`](skills/README.md) | **Chorus 自有 Skill/EXP 机制**（v0.3）：注册表、Skill 生命周期/字段/证据/reviewer verdict、EXP `uses_skills` 消费；明确不是 DSH `~/.agents/skills` | 机制 v0.3（文档，未实现） | product-architect |
| [`skills/cdp-real-machine-evaluation.md`](skills/cdp-real-machine-evaluation.md) | **首个 Skill（active/bootstrap）**：CDP 真机评估；触发/输入/输出、R1–R5、真机 `gpu.webgl` 凭证、禁 sleep/getBBox/unsafe-inline/假通过、证据/self-test/sabotage/reviewer verdict、EXP-002 首个消费者 | Skill v0.2（active；P0 文档/命令模板） | product-architect |
| [`skills/cdp-real-machine-evaluation-bootstrap.md`](skills/cdp-real-machine-evaluation-bootstrap.md) | **首个 Skill bootstrap 证据链**：B4 v0.13 signoff/EXP-002 accept/reviewer/失败模式复盘、R1–R5 矩阵、缺口、active 适用范围、kill switch/回退、后续 EXP 引用 | bootstrap v1（active） | product-architect |
| [`memoria-markdown/README.md`](memoria-markdown/README.md) | Memoria Markdown 阅读迁移方案入口：内核已完成与阅读缺口、最小切片、风险/待拍板 | 方案 v0.1（2026-11-22，未实现，待拍板） | markdown-porter |
| [`memoria-markdown/migration-plan.md`](memoria-markdown/migration-plan.md) | Memoria v0.4.18 内核/阅读栈盘点、Chorus `src/document` 基线、差距矩阵、选项、slice 计划、许可/性能/测试/集成点、风险与待拍板 | 方案 v0.1（2026-11-22，未实现） | markdown-porter |
| [`memoria-markdown/preview-and-citation.md`](memoria-markdown/preview-and-citation.md) | 预览/源码双栏、选区引用与 AOCI/KP 关系：A/B/C 路线对比、C 混合推荐、sourceMap 回源、citations 与 BKL-01 | 方案 v0.1（2026-11-22，未实现，待拍板 Q1–Q7） | markdown-porter（原稿 slow-leader） |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 首版（slow-leader，task-46）：overview 规则与索引。 |
| 2026-11-19 | 追加 `multi-workspace.md`、`src-module-layout-audit.md` 索引（slow-leader，task-51/81/94）。 |
| 2026-11-20 | 追加 `team/` 索引（team-architect，task-138）；追加 `concepts/` 索引与 8 个概念文件（team-architect，task-140）；补写者分工与状态标记纪律。 |
| 2026-11-20 | 追加 `intent/` 业务语义域索引（product-architect，task-142）；用途扩为四类文档；写者分工登记 product-architect。 |
| 2026-11-21 | 追加 `agent/` Agent 运行时语义域索引与 4 个文件（product-architect，task-164）；用途扩为五类文档；写者分工登记 `agent/**`。 |
| 2026-11-21 | `agent/` 追加 `pre-read-seminar-brief.md` 索引；`pre-read-options` 状态更新为“已拍板 Q1/Q4 + 研讨中 Q2/Q3”（product-architect，task-165）。 |
| 2026-11-21 | `agent/` 追加 `pre-read-protocols.md` 索引；gate/schema/options/seminar-brief 同步 task-168 协议类型、触发矩阵、团队行为组合与 P1–P8 待拍板（product-architect，task-168）。 |
| 2026-11-21 | `agent/` 追加 `pre-read-glossary.md`（6 术语）与 `pre-read-disable-request.md`（Q4 修正/Decision 映射）索引；P1/P3 标已拍板、gate/schema/options/protocols/seminar-brief 同步（product-architect，task-170）。 |
| 2026-11-21 | `agent/` task-171 同步：MVP 统一 Protocol（Norm 收敛，glossary 5 术语）、摘要方案2、skill/经验建议、上下文边界、例子规则；gate v0.4/schema v0.4/options v0.4/protocols v0.3/seminar v0.3（product-architect，task-171）。 |
| 2026-11-21 | `agent/` task-172/173 同步：skill/经验不拆层已拍板；多维协议判定、Start Event 定义、唤醒/压缩规则；gate v0.5/protocols v0.4/glossary v1.3/options v0.6（product-architect，task-172/173）。 |
| 2026-11-21 | `agent/` 新增 `pre-read-summary-lifecycle.md` 与 `pre-read-decision-pack.md/.json` 索引（22 条 Decision payload，13 阻塞/9 后置）（product-architect，task-174）。 |
| 2026-11-21 | `agent/` 新增 `decision-workspace-scope.md` 索引（Decision 工作区归属/筛选契约 W1–W8，待拍板）；decision pack 增工作区筛选说明（product-architect，task-181）。 |
| 2026-11-21 | `agent/` task-182 修订：工作区左栏改为列出所有已注册/可见名字、横向滚动不换行（W4 已定）；补数据来源/瀑布待确认/降级；索引状态更新（product-architect，task-182）。 |
| 2026-11-21 | `agent/` task-185 修订：纠正“只读名单”——控制面枚举所有 root、读各自 decisions.jsonl、按 `(workspaceId,id)` 包装合并；P0 看所有工作区 + 在线拍、离线仅看；resolve 路由所属 daemon；索引状态更新（product-architect，task-185）。 |
| 2026-11-22 | `agent/` 新增 `acceptance-decision-loop.md`（验收项事件闭环：acceptance kind/payload、task.completed 触发、user 唯一审批、completed≠accepted、DecisionPage 预留、AD1–AD8 待拍板）（product-architect，task-202）。 |
| 2026-11-22 | `agent/` task-203 修订 acceptance：blocking 条件化、可选 CDP 预检（仅证据）、失败/过期幂等 todo 且不自动 reopen、过期 SLA/续期、P0 内存勾选 vs P1 步骤结果持久化+stale；AD9–AD12（product-architect，task-203）。 |
| 2026-11-22 | 新增 `skills/` 索引：Chorus 自有 Skill/EXP 机制与首个 Skill `cdp-real-machine-evaluation`（draft；CDP 真机评估 R1–R5、EXP-002 首个消费者）（product-architect，task-215）。 |
| 2026-11-23 | `skills/` task-240：首个 Skill bootstrap 为 **active（P0 文档/命令模板）**；新增 `cdp-real-machine-evaluation-bootstrap.md` 证据链/verdict/缺口/kill switch；EXP-002 `uses_skills` 仍待登记（product-architect，task-240）。 |
| 2026-11-23 | `agent/` 新增 `decision-evidence-location-authoring.md`（拍板证据必须带行号/定位：path⇒location，excerpt 仅历史兼容；legacy 只读 fallback；authoring 从选区/TOC/citation）（product-architect，task-249）。 |
| 2026-11-22 | 新增 `memoria-markdown/` 索引（Markdown 阅读迁移方案：内核已移植、阅读缺口、S1a/S1b/S2/S3 切片、8 项待拍板；**方案未实现**，作为实现迁移方案类，不改变本目录五类现状事实职责）（markdown-porter，task-175）。 |
| 2026-12-20 | 统一 `docs/architecture/` 子目录 owner 归属：`team/**`、`concepts/**`、`README.md` = team-architect；`intent/**`、`agent/**`、`skills/**` = product-architect；`memoria-markdown/**` = markdown-porter；`overview.md`、`multi-workspace.md`、`src-module-layout-audit.md` = slow-leader（team-architect，用户授权自维护）。 |
