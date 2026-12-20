# docs/ — 文档中心

> **用途**：Chorus 文档总索引与单一事实源入口；按类型分目录，禁止在 docs 根堆放正文文档。
> **目标读者**：所有 Agent 与维护者；跨会话交接先读本页。
> **关联文档**：[`../AGENTS.md`](../AGENTS.md)（团队契约）、[`../AGENT.md`](../AGENT.md)（接入指南）、[`../todo/plan.md`](../todo/plan.md)（活跃计划）。

## 子目录（owner 唯一口径见 `AGENTS.md` §2.1）

| 目录 | 职责 | owner | 入口 |
|---|---|---|---|
| `conventions/` | 契约性规范（人机都遵守的规则） | team-architect | [`conventions/README.md`](conventions/README.md) |
| `guides/` | 操作指引 how-to | docs-curator | [`guides/README.md`](guides/README.md) |
| `reference/` | 参考说明 understand（是什么/为何） | open-source-researcher | [`reference/README.md`](reference/README.md) |
| `design/` | 设计文档与决策记录（ADR；非 brand） | product-architect | [`design/README.md`](design/README.md) |
| `design/brand/` | 品牌与前端设计体系（设计小组） | design-lead | [`design/brand/README.md`](design/brand/README.md) |
| `experiments/` | 机制实验预注册与结论 | team-architect（代管） | [`experiments/README.md`](experiments/README.md) |
| `sessions/` | 会话交接摘要 | docs-curator | [`sessions/README.md`](sessions/README.md) |
| `working/` | 工作笔记与临时想法规范化 | docs-curator | [`working/README.md`](working/README.md) |
| `chronicle/` | 用户原话时间戳档案（append-only） | todo-curator | [`chronicle/README.md`](chronicle/README.md) |
| `architecture/` | 运行态 overview、团队/概念、业务语义、Agent 语义、Skill、Memoria 方案（按子目录分 owner） | 见 `architecture/README.md` 索引 | [`architecture/README.md`](architecture/README.md) |
| `slow-leader/` | 慢 leader 记忆工作区（低频触发/第二意见） | slow-leader | [`slow-leader/README.md`](slow-leader/README.md) |
| `requirements/` | 需求分类、路由规则、评测与演练 | slow-leader（规则生效待用户批准） | [`requirements/README.md`](requirements/README.md) |
| `fast-leader/` | 快 leader 指针记忆（提案骨架，未启用） | 未启用（无 active 写者） | [`fast-leader/README.md`](fast-leader/README.md) |
| `prompts/` | 可复用提示词模板 | docs-curator | [`prompts/README.md`](prompts/README.md) |
| `refs/` | 开发参考资料摘录 | open-source-researcher | [`refs/README.md`](refs/README.md) |
| `migration/` | 团队迁移冻结包与 parity 记录 | team-architect | [`migration/README.md`](migration/README.md) |
| `research/` | 开源调研：外部项目机制、术语与实现方案映射 | open-source-researcher | [`research/README.md`](research/README.md) |

## 决策表（新文档放哪）

`契约规则? → conventions（team-architect）` ｜ `how-to? → guides（docs-curator）` ｜ `理解系统/参考? → reference（open-source-researcher）` ｜ `设计决策/ADR? → design（product-architect；品牌/UI → design/brand，design-lead）` ｜ `工作笔记/未定想法? → working（docs-curator）` ｜ `用户原话? → chronicle（todo-curator）` ｜ `活跃计划/决策/需求处理? → ../todo/（todo-curator）` ｜ `实验? → experiments（team-architect 代管）` ｜ `会话? → sessions（docs-curator）` ｜ `提示词? → prompts（docs-curator）` ｜ `外部资料摘录? → refs（open-source-researcher）` ｜ `开源调研? → research（open-source-researcher）` ｜ `迁移冻结包? → migration（team-architect）`

## 关键文档

| 文档 | 说明 |
|---|---|
| [`conventions/lexicon.md`](conventions/lexicon.md) | 极简项目术语：开发团队 / 任务团队 / Chorus / 运行 / 三类记录 |
| [`working/README.md`](working/README.md) | 工作笔记与临时想法规范化（docs-curator 维护） |
| [`conventions/directory-organization.md`](conventions/directory-organization.md) | 目录契约：顶层职责、根白名单、临时区铁律、文件夹 README 五段语料 |
| [`conventions/docs-management.md`](conventions/docs-management.md) | 文档管理：子目录职责、头部三要素、索引维护、目录登记表 |
| [`conventions/meta-rules.md`](conventions/meta-rules.md) | 规范元规则：结论落盘、状态标记、违规分级、协作规则 |
| [`conventions/version.md`](conventions/version.md) | 版本唯一事实源与同步校验 |
| [`conventions/logging.md`](conventions/logging.md) | 日志与临时产物规则 |
| [`conventions/naming.md`](conventions/naming.md) | 命名规则（文件、ID、任务类、指标） |
| [`conventions/review-protocol.md`](conventions/review-protocol.md) | 评审协议（M4）：payload、盲评、检查单、quorum、反共谋 |
| [`guides/collaboration.md`](guides/collaboration.md) | 协作指引：任务、认领、证据、记忆卡、机制状态 |
| [`guides/operations.md`](guides/operations.md) | 操作手册：安装、开发、测试、构建、校验命令 |
| [`guides/observability.md`](guides/observability.md) | 怎么检查任务 / 协作过程 / 产出（静态报告与原始数据） |
| [`reference/architecture.md`](reference/architecture.md) | 架构草案：分层、模块、数据流、开放决策 |
| [`reference/glossary.md`](reference/glossary.md) | 术语表 |
| [`reference/experience-desktop-startup-stale-daemon.md`](reference/experience-desktop-startup-stale-daemon.md) | 启动失败经验：健康但陈旧的 daemon 导致 contracts 404，rendererReady/emptyState 自检失败 |
| [`design/0001-positioning-and-modules.md`](design/0001-positioning-and-modules.md) | ADR：项目定位与初始模块划分（提议） |
| [`design/0002-output-form-spike-first.md`](design/0002-output-form-spike-first.md) | ADR：产出形态先做能力 spike（D），自用优先 |
| [`design/0003-capability-spike.md`](design/0003-capability-spike.md) | 能力 spike 方案与判定规则 |
| [`design/0004-cluster-native-orchestrator.md`](design/0004-cluster-native-orchestrator.md) | ADR：集群原生 orchestrator + DSH SDK 作为个体 agent runtime（采纳） |
| [`design/0005-sdk-worker-spike.md`](design/0005-sdk-worker-spike.md) | N0 spike：DSH SDK 多 session worker 验证 |
| [`design/0006-bootstrap-development.md`](design/0006-bootstrap-development.md) | ADR：自举开发与元团队（B0→B1→B2→B3） |
| [`design/0007-leader-capabilities.md`](design/0007-leader-capabilities.md) | Leader 组织能力矩阵与 DSH→Chorus 搬家检查表 |
| [`design/0008-covenant-development-loop.md`](design/0008-covenant-development-loop.md) | Covenant 驱动开发：架构/组织/流程契约与门禁 |
| [`design/0009-collective-judgment-and-memory-hygiene.md`](design/0009-collective-judgment-and-memory-hygiene.md) | 集体判断与记忆卫生：防多声音淹没少数、白熊效应与垃圾彻底删除 |
| [`design/0010-mvp-shell-and-resident-workspace.md`](design/0010-mvp-shell-and-resident-workspace.md) | MVP 桌面壳路线、常驻工作区、团队迁移与品牌替换 |
| [`design/0011-icon-concepts.md`](design/0011-icon-concepts.md) | Chorus 图标 4 版概念与生图提示词（**已撤回**，仅反例） |
| [`design/0012-self-iteration-and-daemon-lifetime.md`](design/0012-self-iteration-and-daemon-lifetime.md) | 自举迭代时壳/daemon/Agent 生命周期：壳可重启、团队不中断的拆分与切换协议 |
| [`design/0013-agent-skill-and-worklog.md`](design/0013-agent-skill-and-worklog.md) | 单 agent skill 沉淀 + 逐任务/日/周日志机制（组织辅助与经验积累；P0–P3 提议） |
| [`design/0014-software-engineering-knowledge-team.md`](design/0014-software-engineering-knowledge-team.md) | 软件工程知识团队：案例分析、方法研讨、服务基准/实验基础设施（P0–P3 提议） |
| [`design/0015-module-ownership-and-index.md`](design/0015-module-ownership-and-index.md) | 模块 owner、文件粒度与索引边界；AOCI 现状（未绑定 Chorus）与维护责任 |
| [`design/0016-architecture-visualization-in-chorus.md`](design/0016-architecture-visualization-in-chorus.md) | Chorus 内团队架构可视化：Covenant 适配层/魔改边界、数据管道、Team 屏入口（提议） |
| [`design/0017-aoci-chorus-bootstrap.md`](design/0017-aoci-chorus-bootstrap.md) | 为 Chorus 配独立 AOCI 实例：注册/scope/baseline/首索引/维护 owner（提议） |
| [`design/0018-fast-slow-leadership-and-requirement-triage.md`](design/0018-fast-slow-leadership-and-requirement-triage.md) | 快/慢 leader、抄录通道、需求分类与场景分流（提议） |
| [`design/0019-human-facing-communication-skill.md`](design/0019-human-facing-communication-skill.md) | 快 leader 的人-agent沟通规范：去黑话、人话翻译、输出检查单（提议） |
| [`design/0020-layered-memory-and-slow-leader-guidance.md`](design/0020-layered-memory-and-slow-leader-guidance.md) | 多层记忆兜底、快 leader 指针记忆、慢 leader 指引协议（避免多跳） |
| [`design/0021-dialectical-review-and-feedback.md`](design/0021-dialectical-review-and-feedback.md) | 辩证兜底：正题—反题—合题、触发条件、用户反馈与记录格式 |
| [`requirements/dialectical-feedback.md`](requirements/dialectical-feedback.md) | 辩证反馈的用户面检查单与示例 |
| [`requirements/human-communication.md`](requirements/human-communication.md) | 人对人输出检查单 H1–H10、示例与例外 |
| [`chronicle/README.md`](chronicle/README.md) | 用户原话时间戳档案：原文/摘要分离、append-only、幂等 |
| [`architecture/overview.md`](architecture/overview.md) | 项目 overview：运行态事实、角色、状态与漂移（慢 leader 维护） |
| [`architecture/multi-workspace.md`](architecture/multi-workspace.md) | 多工作区架构方案（task-81）：应用级注册表、daemon 停旧启新、切换语义、IPC/API 边界、P0/P1 |
| [`architecture/intent/README.md`](architecture/intent/README.md) | Intent Contract 业务域（product-architect）：事件源/状态机/权限/审计/存储定义与归属纠正（task-142）；含 domain-model、event-schema-and-state-machine、permissions-audit-storage、open-questions、implementation-gap |
| [`architecture/agent/README.md`](architecture/agent/README.md) | Chorus Agent 运行时语义域（product-architect）：Agent Pre-Read Gate 必读/长度上限/门点/Read Evidence/边界（task-164）；Q1/Q4（修正）/P1（修正）/P3/task-171/172/173/174 已拍板或已定、Q2/Q3 研讨中；含 pre-read-gate（多维判定/启动事件/唤醒压缩）、pre-read-schema、pre-read-options、pre-read-protocols（Protocol 含 CP/EP/LP/摘要）、pre-read-glossary（5 术语）、pre-read-disable-request、pre-read-summary-lifecycle（摘要审批流程）、pre-read-decision-pack（22 条 Decision payload）、decision-workspace-scope（跨工作区读 decisions/在线 resolve/离线仅看）、acceptance-decision-loop（验收项事件闭环）、decision-evidence-location-authoring（证据必须带行号/定位）、decision-resolution-amendment（已决但未落地的拍板更正：executionState/二次确认/事件通知）、pre-read-seminar-brief |
| [`architecture/skills/README.md`](architecture/skills/README.md) | **Chorus 自有 Skill/EXP 机制**（product-architect，task-215/240）：注册表/边界（非 DSH `~/.agents/skills`）/生命周期/证据/reviewer verdict、EXP `uses_skills` 消费；首个 Skill `cdp-real-machine-evaluation` **active/bootstrap（P0 文档/命令模板）**；含 bootstrap 证据链/缺口/kill switch |
| [`design/brand/README.md`](design/brand/README.md) | 品牌与视觉设计小组：职责、边界、产出与验收 |
| [`design/brand/frontend-system.md`](design/brand/frontend-system.md) | 前端设计体系（P0 草案）：token/控件工厂/布局系统/Decisions 交互/迁移策略 |
| [`design/brand/frontend-inventory.md`](design/brand/frontend-inventory.md) | 前端控件/布局清单（可执行）：ID/状态/API/testid/验收/迁移映射 |
| [`design/brand/frontend-visual-handoff.md`](design/brand/frontend-visual-handoff.md) | visual-designer 视觉交付清单（task-61）：图标/插画/决策卡状态/命名目录 |
| [`design/brand/frontend-visual-review.md`](design/brand/frontend-visual-review.md) | 视觉资产 v0.2 独立评审（task-66）：verdict、必改 M1–M5、v0.3 要求 |
| [`design/brand/frontend-visual-review-v03.md`](design/brand/frontend-visual-review-v03.md) | 视觉资产 v0.3 复审（task-67）：approve、M1–M5 复验、三类资产集成边界 |
| [`design/brand/frontend-visual-review-files-icons.md`](design/brand/frontend-visual-review-files-icons.md) | P0-E Files 图标复审（task-73）：approve、44 主源/58 光学版、旧 36 未变 |
| [`design/brand/frontend-files.md`](design/brand/frontend-files.md) | Files 模式：IDE 式文件树 Explorer + 只读查看器（task-68）：位置/交互/API/布局/UI-10..12 |
| [`design/brand/frontend-files-layout-options.md`](design/brand/frontend-files-layout-options.md) | Files 布局重做方案（task-75）：A-lite/B/C、tabs/history/breadcrumb、UI-13..16、待拍板 |
| [`design/brand/frontend-sessions.md`](design/brand/frontend-sessions.md) | Sessions 混合会话屏（task-77）：Command→Sessions、run 列表/事件卡/上下文栏/composer、UI-17..19 |
| [`design/brand/frontend-shell-vscode.md`](design/brand/frontend-shell-vscode.md) | VS Code 风格 Shell（task-80）：7 nav、Files 顶级、workspace switcher、UI-21..23 |
| [`design/brand/frontend-annotation-triage.md`](design/brand/frontend-annotation-triage.md) | 设计批注 triage 协议（task-82）：Lead 只路由、design-lead 分类/verdict、状态回写 |
| [`experiments/experiment-log.md`](experiments/experiment-log.md) | 机制实验日志（EXP-001 N1 baseline 预注册） |
| [`experiments/n1-experiment-protocol.md`](experiments/n1-experiment-protocol.md) | N1 实验协议：环境、资源档位、基准集、复现性与判定 |
| [`refs/dsh-capability-notes.md`](refs/dsh-capability-notes.md) | DSH 插件能力静态核对（C1–C10） |
| [`research/vscode-layout-dnd/report.md`](research/vscode-layout-dnd/report.md) | VS Code 布局拖拽/停靠术语、源码机制与 Chorus 实现方案调研（task-158） |
| [`sessions/2026-11-16-initialization.md`](sessions/2026-11-16-initialization.md) | 2026-11-16 初始化会话记录 |

## 纪律

- docs 根只放本索引与子目录；正文文档按决策表落位；
- **写域**：`docs/README.md` 由 docs-curator 维护，各子目录正文归其 owner；新增/移动/删除文档必须由创建者同步父目录 README 与本索引（子目录 owner 提供条目，docs-curator 合并索引）；
- `docs/architecture/` 按子目录分 owner，唯一归属见 `docs/architecture/README.md` 索引表；`docs/design/brand/` 是 `docs/design/` 的 carve-out，归 design-lead；
- 头部三要素（用途 / 目标读者 / 关联文档）缺失的文档视为未完成，不得正式引用；
- 活跃计划与待办在 [`../todo/plan.md`](../todo/plan.md)，不在 docs 设并行 `to-dolist.md`（决策 D-009）。
