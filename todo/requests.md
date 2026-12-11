# 用户原话（append-only）

> 逐字保留用户需求与决策原话，禁止改写、概括或删除。结构化解读请写进 `plan.md` / `decisions.md` / ADR。

## 2026-11-16 初始化请求

> C:\Users\Lam Tim\.agents\skills\chorus-meta-spec\SKILL.md  初始化

## 2026-11-16 事实清单回答

**项目定位（原话）**：

> 多agent协作的harness（因为dsh agent team插件不完善，可以说完全不能用，在这个基础上改造又很slop，直接重构，并且用上更先进的思想，群体智能使得应付大型项目更好，应对研发更好）

**技术栈**：TypeScript/Node + pnpm

**团队**：先建契约与骨架，团队稍后建

**初始化范围**：P0 骨架 + L1 模板（M2=measure，其余 off，基线留空）

## 2026-11-16 产出形态问答

**用户问题（原话）**：

> 先确定我们的产出是dsh全新插件，还是dsh魔改之后的全新ide？

**用户选择（原话）**：

> 先D，我可以告诉你A可能行不通，你可以先去官方拉取dsh源码到本目录某个位置方便查阅

**目标**：先自用，后续再看。

## 2026-11-16 架构阻塞点回答

**用户原话**：

> agent没有团队划分，层次少，灵活性差，agent有上限，调度不灵活，自发性差等

**对 spike 范围的补充（原话）**：

> C1-C6  我感觉dsh 把单agent harness得很好，但是对于群体智能agent集群，我不清楚我们应不应该一步一步搓（架构上：个体agent harness的重构以及团队能力的适配，只挖来dsh已有的沙箱等零件）

## 2026-11-16 凭据存放要求

**用户原话**：

> [REDACTED_API_KEY]存入根目录，git ignore

**处理**：写入根目录 `.env`（gitignored），提交前确认 `git check-ignore` 命中；仓库内只保留 `.env.example` 占位。

## 2026-11-17 研究线与 WEI FENG FENG

**用户原话**：

> 继续，然后准备组织团队专职负责多智能体论文科研，可以搜索WEI FENG FENG入手

**处理**：

- 继续 N1：integration_smoke 真实 DSH 3 sessions 跑通（3/3），报告已生成；
- 研究线：建立 `research/`（团队编制、议程、来源地图、Feng-Feng Wei 笔记）；
- 确认检索对象为 **Feng-Feng Wei**（华南理工，EC × MAS），并与同名/相邻的 **Wei Feng**（LLM agent 批量 makespan，arXiv 2611.16661）区分。

## 2026-11-17 Chorus MVP 桌面壳与常驻工作区

**用户原话**：

> chorus MVP中， chorus项目本身应该作为 MVP里面的常驻项目工作区，并且你们得移植团队过去，然后后面我就在那边给你们下达指令了，桌面壳你们可以先用dev态，也就是web 打端口那种程序窗口，  未来再考虑打包态，然后至于你们桌面壳打算从零开发，拆卸dsh组件，还是在dsh上面改装，请告诉我权衡和分析，但是必须做的一件事情就是，程序图标和名称得替换以便我区分

**处理**：

- 写 ADR-0010 提案：推荐 A 自建薄壳（Electron dev shell + Chorus Web UI + DSH SDK headless runtime），不 fork DSH 壳；
- 常驻工作区 `chorus` + 团队迁移步骤 + 5 屏 MVP + 品牌验收；
- 待用户确认路线、名称、图标方向后进入 S1。

## 2026-11-18 Covenant 工具接入

**用户原话**：

> 当前工作区创建一个tool文件夹，里面装covenant（一个文件夹） 然后你们使用一下这个covenant，后面我通过covenant看看

**处理**：

- `tool/covenant/` 放入上游 `covenant-kit-0.4.0` 自包含副本；
- `arch/chorus.cvn.yaml`、`arch/development-flow.cvn.yaml` 两篇契约 `check` 0 error；
- `tool/covenant/viewer/chorus.html` 看板生成；
- 详见 `tool/README.md` 与 `tool/covenant/UPSTREAM.md`。

## 2026-11-18 图标全圆头反馈

**用户原话**：

> 你的图标没有用全圆头

**处理**：

- 设计小组 v1.4：钩尾加厚到 W_TIP=90（r=45 真半圆）、钩弧 −324°，两端 SVG 真圆弧；design-lead r5 approve；
- 桌面壳资产更新到 v1.4 并重启验证；用户 L6 点检任务栏/Alt-Tab/窗口标题/关于页。

## 2026-11-17 主图标选定 01-v1

**用户原话**：

> 还是01v1

**处理**：

- 主图标定为 **01-v1**（回环 C 首轮 API 变体：厚笔画/大开口/短钩/朱砂大点+琥珀小点）；
- 设计小组 D6：矢量重绘 + 16px 光学版 + `.ico`/`.png` 全尺寸；design-lead D7 独立评审；
- AI 位图不作成品，最终以矢量资产为准。

## 2026-11-17 美术由设计小组负责

**用户原话**：

> 图标设计等涉及美术的不要你自己来，得招聘美工团队

**处理**：

- 成立设计小组：design-lead（Art Director，写域 `docs/design/brand/`）+ visual-designer（视觉/图标，写域 `artifacts/brand/`）；
- Lead 的 0011 图标草图标记**撤回**，不作为设计基础；
- 新增 task-10/11/12：品牌简报 → 竞品/参考板 → 3–5 版概念板；用户选择，Lead 只协调/验收；
- 决策 D-023 生效。

## 2026-11-17 桌面壳路线/名称/图标确认

**用户原话**：

> 1.确认；2.名称就叫Chorus；3图标可以叫我去申请生图api给你们用，图标需要能够体现我们项目的内核思想，建议出几板给我选，还可以直接把生图提示词给我；4可以

**处理**：

- 路线 A 确认、名称 Chorus、迁移门槛确认；ADR-0010 转生效；
- 出 4 版图标概念（A Chorus Ring / B Conductor Loop / C Woven C / D Flock Lattice）+ 生图提示词，见 [`docs/design/0011-icon-concepts.md`](../docs/design/0011-icon-concepts.md)；
- 待用户选方向/提供生图 API key；选定后矢量重绘并接入 S1 桌面壳。

## 2026-11-17 术语与团队事实澄清

**用户原话**：

> 我发现现在项目开发团队只有你一个人我很奇怪；术语太多复杂了，再设计一下，这个很重要，然后你说的写到什么文件夹那个点我认可

**处理**：

- 承认事实：开发团队当前 = 用户 + Lead（1 人 + 1 agent），无常驻成员；`research/` 只是计划中的研究任务团队，未 spawn；
- 术语极简为「两团队、一产品、三记录」：开发团队 / 任务团队 / Chorus / 运行 / 开发成果 / 运行记录 / 研究成果；
- 写入 `docs/conventions/lexicon.md`，并在 `AGENTS.md` 头部、`research/README.md`、`README.md`、`team/README.md` 标注当前团队事实。

## 2026-11-18 单 agent skill 沉淀与日志撰写机制

**用户原话**：

> 后续还要开发 单agent skill沉淀、日志撰写机制，一方面可以辅助团队组织 、一方面可以总结、积累经验，

**处理**：

- 规划提案 [`docs/design/0013-agent-skill-and-worklog.md`](../docs/design/0013-agent-skill-and-worklog.md)：skill 定义/生命周期（候选→draft→review→active→deprecated）/晋升门槛/TTL/作用域；逐任务/日/周日志字段、存储、保留、脱敏、与 memory card/trajectory/events 分工；组织落点（派单/交接/评审/复盘）与经验落点；MVP P0–P3 与验收；明确不做；
- `todo/plan.md` 续接 D20–D27（优先级/依赖/验收）；工作笔记 [`docs/working/2026-11-18-agent-skill-and-worklog.md`](../docs/working/2026-11-18-agent-skill-and-worklog.md)；
- 当前为**提议**，待用户/Lead 裁决 0013 §10 的 Q1–Q7 后启动 D20；未改代码/AGENTS/品牌。

## 2026-11-19 软件工程知识团队

**用户原话**：

> 进todo: 除了调研论文的研发团队， 还得有懂开发协作流程的软件工程知识的团队，专门对事例进行分析，然后内部研讨系统的分析方法，服务于我们的基准、实验等基础设施

**处理**：

- 规划提案 [`docs/design/0014-software-engineering-knowledge-team.md`](../docs/design/0014-software-engineering-knowledge-team.md)：与论文调研团队分工、使命/边界（不做产品实现/个人排名/替代评审）、最小角色（case curator / SE methodologist / benchmark-experiment liaison / reviewer / seminar convener，2–3 人起步）、事例来源与数据边界（trajectory/dispatch/events/command-results/reviews/benchmarks，脱敏+证据链）、分析方法（案例协议/编码/过程挖掘/失败分类/对照消融/预注册）、基础设施接口（benchmarks/experiment-log/metrics/research）、内部研讨机制、P0–P3、风险；
- `todo/plan.md` 续接 D29–D35（优先级/依赖/验收）；工作笔记 [`docs/working/2026-11-19-software-engineering-knowledge-team.md`](../docs/working/2026-11-19-software-engineering-knowledge-team.md)；
- 当前为**提议**，待用户/Lead 裁决 0014 §11 的 Q1–Q7 后启动 D29；未改代码/AGENTS/实验数据/品牌。

## 2026-11-19 课程资料档案 / AOCI / 文件粒度与片区 owner

**用户原话**：

> ”D:\AAA_Courses\软件工程概论“参考资料入档案，给专门的人员使用； 我不知道你们现在还没有使用AOCI维护，而且我也不知道你们代码开发是否遵循了单文件只承载最小粒度内容，让文件夹承载次一级语义，避免行列索引维护的高昂，变成单文件索引，这事情得派专门团队/人做，或者说，负责自己片区的人就得负责维护，  我也不知道你们知不知道使用到xerj，不过xerj是帮助找解决方案的，现在用不着现在

**处理**：

- 课程资料归档到 [`research/archive/se-intro/`](../research/archive/se-intro/README.md)：教材 16 章 markdown + 作业 + 教材 PDF（PDF 本地保存、gitignored）；清单含来源/大小/sha256/排除项；`.memoria`、旧 pipeline、debug 日志不入档；
- AOCI 现状：**未绑定 Chorus**；AOCI MCP 的 runtime root 是 `D:\AAA_Jupyter\Memoria`，不能冒充 Chorus 索引；当前架构契约用 Covenant、模块语义用文件夹 README（详见 0015）；
- 文件粒度/片区维护：新增 [`team/module-owners.md`](../team/module-owners.md) 与 [`scripts/check-granularity.mjs`](../scripts/check-granularity.mjs)，`pnpm check` 现在检查 `src` ≤300 行、`tests` ≤400 行、`src/*` 有 README；片区 owner 各自维护，Lead 审计；
- 规划文档 [`docs/design/0015-module-ownership-and-index.md`](../docs/design/0015-module-ownership-and-index.md)；
- `xerj`：记录为“帮助找解决方案的工具”，当前不使用，不建依赖/不接入；后续需要时另立评估。

## 2026-11-19 团队架构可视化 + AOCI 给 Chorus 配

**用户原话**：

> 写入todo:   chorus里面的团队需要架构可视化 可以基于covenant魔改；   AOCI可以给chorus配

**处理**：

- 可视化提案 [`docs/design/0016-architecture-visualization-in-chorus.md`](../docs/design/0016-architecture-visualization-in-chorus.md)：对象 = 团队/角色/写域/任务归属/协作（不只是产品 C4）；Covenant L0 适配层（不改 vendored kit）→L1 扩展层（`tool/covenant-chorus/` 最小 patch + 上游同步）→L2 fork（最后手段）边界与 MIT/UPSTREAM 要求；数据管道 `.chorus/workspace.json` + board + dispatch-log → `arch/generated/team.cvn.yaml` → `check`/`build` → Team 屏 iframe（只读）；P0–P2、风险；
- AOCI 提案 [`docs/design/0017-aoci-chorus-bootstrap.md`](../docs/design/0017-aoci-chorus-bootstrap.md)：独立 Chorus 实例 `aoci-chorus`（`--repo D:\AAA_Project\Chorus`），不覆盖 Memoria/Covenant；scope 排除（`.env`/artifacts/node_modules/PDF 等）、baseline/首索引、Indexer 独占写、探针→init→scan→verify 步骤、回滚与风险；**本次只规划，不执行 init/不写索引**；
- `todo/plan.md` 续接 D39–D44（可视化 4 项 + AOCI 2 项），开放问题第 7/8 条；工作笔记 [`docs/working/2026-11-19-architecture-viz-and-aoci.md`](../docs/working/2026-11-19-architecture-viz-and-aoci.md)；
- 当前均为**提议**，待用户/Lead 裁决 0016 §10 / 0017 §9；未改代码/AGENTS/品牌/`tool/covenant/`；未配置真实 AOCI；未 commit。

## 2026-11-19 快/慢 leader、抄录通道与需求分析（判决）

**用户原话**：

> 判决：以下内容你来（综合多方因素）决定由todoagent承担还是新招一个副手： 我需要一个通道/agent专门把用户的话抄录到一个文档，留痕（打时间戳，注意时间戳是一个重要的档案记录手段），记住用户的思想，然后保持一个了解项目overview的状态，这个工作我不知道如何用自然语言抽象；   chorus设计： 这个是dsh无法解决的痛点，所有内容只能lead编排和触发，扼杀了很多智能，leader负荷爆炸，  首先用户的话有准确程度的区分，有复杂程度的区分，  定义一些agent，消息通道（可以绕过agent避免浪费或者消息失真） 首先是面向首屏的agent， 这是和用户沟通的主要通道，上下文变换很快，我称之为快leader， 这有不利的点， 所以我们需要慢leader，  不被频繁地触发（意味着上下文更新）， 同时保持对项目大体设计的认识，这个人可以有专门的文档文件夹作为工作区自行维护记忆，     我们还需要需求分析  需求评测，  这个分类讨论情况有点繁杂，  数学上这个的设计可能取决于 现实场景的种类的集合， 而我们还要给这个”模块" 做抽象和设计， 使得能够高效处理各种情况， 比如有的需求模糊需要 反馈确认分析，  有的需求很长需要整理，  有的命令式口令只需要超轻量LLM判别或者直接打通到下游触发工作等等，  所以本项目必须系统化，规范化，体系化一个文档文件夹对各种业务场景进行分析， 才能帮助继续工作抽象

**处理**：

- Lead 判决：不二选一；高频机械抄录继续由 **todo-curator** 承担（`docs/chronicle/`，turn 40 已逐字归档）；新增 **slow-leader** 副手只做低频 overview/架构/需求分析；Lead 继续兼任快 leader；需求分析/评测先做流程，不新增专职需求 agent；长期抄录应由确定性脚本承担（D-048）；
- 设计 [`docs/design/0018-fast-slow-leadership-and-requirement-triage.md`](../docs/design/0018-fast-slow-leadership-and-requirement-triage.md)、overview [`docs/architecture/overview.md`](../docs/architecture/overview.md)、慢 leader 工作区 [`docs/slow-leader/README.md`](../docs/slow-leader/README.md)、用户原话档案 [`docs/chronicle/README.md`](../docs/chronicle/README.md)；
- `todo/plan.md` 续接 D45–D47（P0 手动路由、需求分析流程、抄录自动化）；
- 团队事实同步为 8 人（新增 todo-curator、slow-leader），D-049；未改代码/品牌；chronicle/0018 等文档待 commit。

## 2026-11-19 人-agent 沟通规范（快 leader 人话输出）

**用户原话**：

> 另外， 人-agent沟通规范，不能像对待agent一样和人会话，这就体现出  快leader的作用（因为把话说好可能快速冲击上下文，不过这就是他的定位）， 他得把向agent汇报的话讲清楚， 不把内部的黑话带上来，比如   字母+数字代号，  得思考怎么说，这是一门skill

**处理**：

- 这是“快 leader 的人话输出规范”：快 leader 是唯一人面通道，需要把向 agent 汇报的内部内容（含字母+数字代号等黑话）翻译成人话；该能力按 skill 建设，**不要求当前修改 Chorus 运行时**（先规范/模板/人工执行）；
- 完整规范 [`docs/design/0019-human-facing-communication-skill.md`](../docs/design/0019-human-facing-communication-skill.md)（slow-leader 产出，提议）；可执行检查单 [`docs/requirements/human-communication.md`](../docs/requirements/human-communication.md)；
- 原话逐字归档：[`docs/chronicle/user-words.md`](../docs/chronicle/user-words.md) 条目 U-20261119-04（`timestamp: unknown`，`date_known=2026-11-19`；会话记录中的事件时间仅作证据，不伪造用户发送时刻）；
- 未改 Chorus 运行时/代码/AGENTS/决策/品牌；当前按 0019 的 P0 人工规范执行，实现另立任务。

## 2026-11-19 多层记忆兜底与慢 leader 指引（设计输入）

**用户原话**：

> 提示“架构设计是多层次的，快leader遗忘的细节，应该有各种设计兜底，比如快leader自己的记忆库(怎么设计，是否冗余？），或者和慢leader沟通，让慢leader协助（这样是否引入多一层消息传递，为了避免，慢leader给出指引，快leader深入团队进行工作）

**处理**：

- 这是**设计输入，不是立即改运行时**：架构设计多层次 → 快 leader 会遗忘细节 → 需要多层兜底（快 leader 记忆库 / 慢 leader 指引）；两个待答问题：①记忆库怎么设计、是否冗余；②向慢 leader 求助是否引入多余消息传递、如何避免（倾向：慢 leader 只给指引，快 leader 深入团队/档案/代码，不让慢 leader 变二传手）；
- 设计 [`docs/design/0020-layered-memory-and-slow-leader-guidance.md`](../docs/design/0020-layered-memory-and-slow-leader-guidance.md)（slow-leader 产出中，task-51；若最终文件名有变，以 [`docs/design/README.md`](../docs/design/README.md) 为准）；配套 `docs/fast-leader/` 指针索引与 `docs/requirements/context-recovery.md` 补充；
- 原话逐字归档：[`docs/chronicle/user-words.md`](../docs/chronicle/user-words.md) 条目 U-20261119-05（`timestamp: unknown`，`date_known=2026-11-19`；会话记录中的事件时间仅作证据，不伪造用户发送时刻）；
- 未改代码/AGENTS/决策/品牌/工具；当前不改 Chorus 运行时，先按设计提案评审。

## 2026-11-21 协议/规范类型与必读触发（原话存档）

**用户原话**（逐字；2026-11-21，来源=当前用户回合；精确时刻未采样）：

> 协议（我也不知道这叫规范好还是叫协议，还是各有区别）应该存在类型区分，目前我能想到有通信协议、类型事件协议，分别在通信之前、启动这些事件之前按照协议读；各种agent参与，组建不同通信（可能从开始到结束，可能不是贯穿始终，可能有时序关系，可能看情况才出现），触发不同事件（可能从开始到结束，可能不是贯穿始终，可能有时序关系，可能看情况才出现）构成复杂的团队行为，里面的各种触发都有形形色色的必读要求（mvp设计暂时强制必读）； 当然，如果必读的频率要求宽松，当然可以设计更长的长度

**处理**：

- 按“用户原话存档”要求：逐字记录、不改写、不总结成规则；本条为设计/讨论输入，**未修改任何设计文档/AGENTS/src**；
- chronicle 对应条目：[`docs/chronicle/user-words.md`](../docs/chronicle/user-words.md) `U-20261121-01`（`timestamp: unknown`，`date_known=2026-11-21`；sha256 见该条目 `verbatim_sha256`）；
- 标签：`agent-protocol` / `pre-read` / `requirements`；后续如需把“协议类型/必读门禁”落成规范，另立设计任务，不在本条处理范围内。

**来源**：当前用户回合（经 Lead task-169 转交）。

## 2026-11-22 Memoria 知识点索引 × AOCI（纳入 todo 待实验）

**用户原话**（逐字；2026-11-22，来源=当前用户回合；精确时刻未采样）：

> 虽然memoria的markdown是面向知识库，但是它的知识点索引机制我觉得有助于agent高效阅读，这一点是可以和aoci结合起来的，纳入todo后续做实验

**说明**：Lead 投递版本在中文与拉丁词之间含 8 处空格（“虽然 memoria 的 markdown 是面向知识库……和 aoci 结合起来”）；本条以 DSH 父会话记录中的用户原始消息为准（无空格），去除空格后两者逐字一致。

**处理**：

- 按“用户原话存档”要求：逐字记录、不改写、不总结成规则；本条只纳入 todo 作为**待实验想法**，不实现、不拍板，不改 src/设计/AGENTS；
- chronicle 对应条目：[`docs/chronicle/user-words.md`](../docs/chronicle/user-words.md) `U-20261122-01`（`timestamp: unknown`，`date_known=2026-11-22`；sha256 见该条目 `verbatim_sha256`）；
- 计划 backlog：[`todo/plan.md`](plan.md) **BKL-01「Memoria 知识点索引 × AOCI：提升 agent 阅读效率」**（状态=待实验设计；不排期、不进阶段计划）；
- 关联资产：`docs/architecture/memoria-markdown/migration-plan.md`（S1a 阅读骨架）、AOCI（`docs/design/0017-aoci-chorus-bootstrap.md`、`docs/design/0015-module-ownership-and-index.md`、plan D58 内建能力层）、`src/document/README.md`；
- 前置：先完成 S1a 与 AOCI 现状梳理；实验需按 `docs/experiments/experiment-log.md` 预注册（指标/基线/成本/反作弊/kill switch），实验负责人待定；
- 标签：`memoria` / `aoci` / `agent-reading` / `experiment`。

## 2026-11-30 v0.3 三个默认值问题的用户裁决（D-282）

**用户裁决**（来源：[`evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-defaults-rulings-d282.md`](../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-defaults-rulings-d282.md) 的 `text` 块；按记录原样追加，不改写、不总结）：

```text
Q1 临时通信边：
  按真实状态显示。
  取决于 agent 之间的行为；它们想通信时就会注册出来；
  有通信用户就会看到；通信关闭即按真实状态消失。
  MVP 版本预计还不会出现临时通信，不为它造语义。
  覆盖 v0.3 “关闭边保留 5 分钟”的默认。

Q2 control 通信语义：
  阻塞。
  必须先完成 agent 框架 MVP 设计，用户理解后再决定。
  按规范给 todo agent 维护任务前置项或阻塞项。

Q3 实时：
  事件驱动 + 断线重同步。
  不承诺固定毫秒。
```

**处理**：

- 决策记录：`todo/decisions.md` **D-282**（由 Lead 落盘，本任务不改 decisions）；
- 计划落点：[`todo/plan.md`](plan.md) 新增「通信边 / control 语义 / 实时口径（T-0085，D-282，2026-11-30）」：临时通信边按真实状态显示（不采用 v0.3 5 分钟保留默认）；**Agent 框架 MVP 设计=前置任务（未完成）**；**control 通信语义=BLOCKED**（不得提前定义/实现/拍板）；实时=事件驱动 + 断线重同步（不承诺固定毫秒）；
- 不改产品代码、不改正式规格（`docs/research/agent-framework/editable-mvp-spec.md` 的 v0.4 修订为后续任务）。

## 2026-12-01 Protocol / Channel / meta channel 用户原文（D-292）

**来源**：[`evidence/AGENT-FRAMEWORK-LEARNING-001/protocol-meta-channel-user-original-d292.md`](../evidence/AGENT-FRAMEWORK-LEARNING-001/protocol-meta-channel-user-original-d292.md)。按用户要求“以上内容原文存起来”逐字复制 R1/R2/R3 三段 `text` block；不改写、不加工、不摘要替换。

### R1 原文

```text
ProtocolDefinition注册得有开发态或者团队owner， Channel看情况处理注册，mvp版本 使用meta channel， 所有agent可以自由注册这个，发起者可以向任何允许（mvp中agent可以自行禁用协议）这个meta channel协议的agent直接通信，不需要发起建立该channel的请求事件给目的agent，直接就可以通过该channel向目的agent注入CI（ContentInput)事件， 程序设计上，这个channel只传输文本，我的原始想法(不知道是否合理）：通过这个channel传输的文本前面会拼接上“协议id 协议名称 协议规范：无。 两个想要新的通信范式agent之间可以协商新的channel协议，并且过程中由协议agent参与，三个人组成群组， 需要设计 meta group 协议， 这不是点到点，而是有一个共同群组看板，他们这时候正处于“协议设计事件”（增加、修改协议） ，当然，mvp版本可以避免复杂设计，直接用”协议设计事件“，两个agent点到点通信，按照这个事件定义的一些模式进行协议设计，  直到后面开发发现真的必要才采纳群组协议设计和专门的协议agent，  另外就是agent设计协议的时候可能会发现chorus底层不支持协议的某种操作（不支持的情况有，”只能通过agent记忆遵守规范“（我称之为”自然语言规范“，与之相对的，是我们的设计思想——”底层/框架规范“）等）， 这个时候就得  提事件，  完善协议层设计， 。 以上内容原文存起来
```

### R2 原文

```text
meta channel 发起者自己决定是否接收确认，是否接收失败，  因为确认会影响上下文，可以按需，但是失败可能得重传
```

### R3 原文

```text
Harness Contract是哪一层的，  R1门禁是什么，你得给我讲清楚
```

**说明**：原文中的空格/标点/大小写一律保留，未做任何清洗；解释、结构化或规格修订另写文件，不在本节处理。

## 2026-12-01 Lead 职责与通知/comment 用户原文（D-293/D-294）

**来源**：
- [`evidence/AGENT-FRAMEWORK-LEARNING-001/lead-architecture-governance-d293.md`](../evidence/AGENT-FRAMEWORK-LEARNING-001/lead-architecture-governance-d293.md) 的“用户原话”块（D-293）
- [`evidence/AGENT-FRAMEWORK-LEARNING-001/notification-comment-user-original-d294.md`](../evidence/AGENT-FRAMEWORK-LEARNING-001/notification-comment-user-original-d294.md) 的“用户原话”块（D-294）

按用户原文存档要求逐字复制；不改写、不加工、不摘要替换。

### D-293 用户原话

```text
lead只做 人-agent沟通，
架构设计审批这些应该交给架构团队leader，
并且他得有规范适当地通知用户
```

### D-294 用户原话

```text
在chorus中，通知和拍板放在一起， 用户可以对通知进行comment, mvp的通知形式是文本， 用户可以comment、拖拽选择文字然后comment（这个是重要的一个板块，mvp只把这个做在拍板和通知，后续要扩展到整个chorus的每个可选的角落，可能会和批注版融合，自动把批注/comment 注册成事件，智能地分发给对应负责的agent）
```

**说明**：原文空格/标点/大小写一律保留；解释、结构化、规格与任务拆分另写文件，不在本节处理。

## 2026-12-11 开发事项先后顺序图机制（用户原文）

**来源**：本轮用户请求（T-0100，经 Lead/执行 owner 转达）。逐字登记，不改字、不加标点、不摘要、不解释。

```text
开发事项先后顺序图机制，封装接口自动维护，由chorus内todoagent负责
```
