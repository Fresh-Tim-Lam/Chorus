# 0014：软件工程知识团队（案例分析 / 方法研讨 / 基准实验基础设施）

> **状态**：提议（proposed，2026-11-19），待用户/Lead 裁决 §11 的 Q1–Q7 后进入 P0。
> **用途**：在“调研论文的研究团队”之外，规划一个**懂开发协作流程的软件工程（SE）知识团队**：专门分析真实事例、在内部研讨系统化分析方法，把“我们自己的开发过程”变成可复核的案例、方法和测量规范，服务 `benchmarks/`、`docs/experiments/`、`.chorus/metrics.yaml` 等基准/实验基础设施。
> **目标读者**：用户、Lead、research-lead、benchmark/experiment owner、dev-reviewer、后续 case curator / SE methodologist。
> **关联**：[`AGENTS.md`](../../AGENTS.md) §2（研讨小组形态）/§6（记忆）/§7；[`../README.md`](../../research/README.md)、[`roster.md`](../../research/roster.md)、[`agenda.md`](../../research/agenda.md)（论文团队）；[`0013-agent-skill-and-worklog.md`](0013-agent-skill-and-worklog.md)（worklog/skill 分工）；[`../../benchmarks/README.md`](../../benchmarks/README.md)、[`../experiments/experiment-log.md`](../experiments/experiment-log.md)、[`../../.chorus/metrics.yaml`](../../.chorus/metrics.yaml)、[`../../todo/plan.md`](../../todo/plan.md) D29–D35、[`../../todo/requests.md`](../../todo/requests.md) 2026-11-19。

## 1. 背景与原话

用户原话（2026-11-19）：

> 进todo: 除了调研论文的研发团队， 还得有懂开发协作流程的软件工程知识的团队，专门对事例进行分析，然后内部研讨系统的分析方法，服务于我们的基准、实验等基础设施

现状：

- **论文调研团队**（`research/`）：编制与议程已定义（research-lead / paper-scout / surveyor / reproducer / benchmark-owner / red-team），**截至 2026-11-19 尚未 spawn**；工作对象是外部文献；
- **开发团队**：已经产出大量真实过程数据——任务板、`team/trajectory/*.jsonl`、`team/dispatch-log.jsonl`、`.chorus/metrics/events.jsonl`、`.chorus/command-results.jsonl`、`.chorus/reviews/*.md`、`benchmarks/*/results/`；
- **缺口**：这些数据目前只被“用过一次”（评审/验收/报告），没有被**系统化分析**；基准任务与实验预注册主要靠 Lead 直觉（如 EXP-001），缺少可复用的案例证据、失败分类与测量规范。

一句话目标：**把开发过程当作研究对象**，用 SE 方法产出的案例、方法与测量规范，反哺基准任务与机制实验。

> 术语提醒：本提案的“团队”指**知识/研讨小组**（`AGENTS.md` §2 的“研讨小组”形态），不是 Chorus 运行时里的任务团队；论文团队在 `research/` 的定义是“研究任务团队（计划中）”。两者定位不同，需用户/Lead 在 Q1 确认，避免 `lexicon.md` 术语漂移。

## 2. 与论文调研团队的分工

| 维度 | 论文调研团队（research/） | 软件工程知识团队（本提案） |
|---|---|---|
| 输入 | 论文、开源项目、外部基准 | 我们自己的真实事例：任务、轨迹、派发、评审、命令结果、基准结果 |
| 核心活动 | 文献研读、分类框架、提出可证伪假设、论文复现 | 案例选择与协议、编码、过程挖掘、失败分类、方法对比 |
| 主要产出 | 概念矩阵、迁移条件、研究基准 v0、复现报告、论文 | 案例报告、案例库/编码手册、方法卡、失败模式分类、基准任务规格、测量/预注册草案 |
| 证据类型 | 文献引用、复现结果 | 事件流、任务板、评审、命令结果、git（带哈希/窗口） |
| 外部效度 | 来自文献（别人场景） | 来自我们自己的开发过程（内部效度强、外部效度弱） |
| 节奏 | 每周 paper scout、双周研讨、月度 gate | 每两周案例研讨、月度“案例→方法→任务”gate |

**一图交界**：

```text
论文团队：文献 ──> 假设/机制 ──> 概念矩阵
                              │
                              ▼
SE 知识团队：真实事例 ──> 案例/编码 ──> 失败分类 ──> 操作化测量
                              │                          │
                              ▼                          ▼
                    benchmarks/（任务规格）      docs/experiments/（预注册）
                              │                          │
                              └──────> .chorus/metrics.yaml（口径，owner 定稿）
```

**不重叠的硬规则**：

1. 论文团队不分析我们自己的过程数据（除复现对照），SE 团队不做文献综述与机制理论；
2. 同一产出只有一个 owner：基准任务归 benchmark owner、实验归 experiment owner、指标口径归指标官、案例归 case curator；
3. SE 团队对基准/实验/指标只**提案**，不越权改文件；最终采纳由各自 owner 与 Lead 决定；
4. 双方在季度研究 gate 上对齐：论文团队给“值得测什么”，SE 团队给“能否测、怎么测、证据够不够”。

## 3. 使命与边界

**使命**：让开发协作过程可观察、可比较、可复现；产出能直接用于基准任务设计、实验预注册和指标口径的**案例证据 + 分析方法 + 测量规范**。

**产出类型**：

| 产出 | 内容 | 存放（建议） | 下游 |
|---|---|---|---|
| 案例报告 | 单个事例：问题、证据链、时间线、根因、反例、可复用结论 | `team/knowledge/cases/` | 方法卡、基准任务、周报 |
| 案例库 / 编码手册 | 案例索引、编码表、判定规则、样本选择记录 | `team/knowledge/codebook/` | 复用分析、双人编码 |
| 方法卡（method note） | 方法目的/步骤/数据要求/效度威胁/示例 | `team/knowledge/methods/` | 研讨选择、案例协议 |
| 失败模式分类 | 失败类型、频率、影响、触发条件、对策 | `team/knowledge/codebook/failure-modes.md` | 任务规格、门禁、skill（0013） |
| 基准任务规格 | 任务、验收、评分、污染检查、成本口径 | `benchmarks/`（owner 接纳） | N1/研究基准 |
| 测量 / 预注册草案 | 指标、样本、对照、反作弊、kill switch | `docs/experiments/`（owner 定稿） | EXP 编号 |
| 研讨 memo | 议程、异议、方法选择、任务清单 | `team/knowledge/seminars/` | plan/派单 |

**明确不做**：

- 不写产品代码、不改 `src/`；不做 Chorus 运行时实现；
- 不做个人绩效排名/能力评估（分析单元 = 任务/流程/机制，不是人）；
- 不替代评审与验收：案例证据可作评审输入，但 verdict 仍由 reviewer/Lead；
- 不重复论文团队的文献工作，不把“多 agent 有效”当结论；
- 不直接改 `benchmarks/`、`docs/experiments/`、`.chorus/metrics.yaml`（只交提案）；
- 不把观察当因果、不对外发布案例（需用户确认）。

**与 0013 的分工**：worklog 是执行者第一人称叙事；skill 是“下次怎么做”的操作手册；**案例报告是第三方系统分析**（编码证据、比较多个任务、找模式与反例）。三者可以互相引用，但不可互相替代。

## 4. 团队定位与角色

### 4.1 定位（建议 A）

| 选项 | 含义 | 优点 | 风险 |
|---|---|---|---|
| **A（建议）** | 开发团队下的**常设研讨/知识小组**（`AGENTS.md` §2 研讨小组形态），DSH 过渡期先 2–3 人 | 证据就在开发团队内部，反馈快；不依赖 Chorus 运行时 | 与 Lead 写域/评审协调需要额外规则 |
| B | 由 Chorus 运行时承载的独立任务团队 | 长期可迁移、可调度 | 当前 Chorus 任务团队能力未就绪；案例数据在 DSH 过渡团队 |
| C | 由现有成员兼任（docs-curator + dev-reviewer + Lead） | 零新增成员 | 上下文碎片、优先级冲突、独立分析易被稀释 |

建议：**先 A 起步，B 作为迁移目标（Q7）**；C 只作为 P0 之前的最小过渡（由 Lead 指定 1 人试跑一个案例）。

### 4.2 最小角色（2–3 人起步）

| 角色 | 职责 | 建议写域 | 生态位 | 建议 mode |
|---|---|---|---|---|
| **case curator** | 案例选择协议、脱敏、证据链、案例库/编码手册维护 | `team/knowledge/cases/`、`team/knowledge/codebook/` | `support` | standard |
| **SE methodologist**（兼 seminar 召集人） | 方法卡、编码/过程挖掘/失败分类、研讨议程与 memo | `team/knowledge/methods/`、`team/knowledge/seminars/` | `architect` | deep |
| **benchmark & experiment liaison** | 把案例结论转成基准任务规格/测量方案/预注册草案；与 benchmark/experiment owner 对接 | `team/knowledge/`，跨 `benchmarks/`、`docs/experiments/` 需 borrow | `support` | standard |
| **reviewer**（可兼任） | 案例报告与方法卡的独立评审；先独立后讨论（对齐 0009） | `.chorus/reviews/` | `reviewer` | deep |
| **seminar convener** | 组织双周研讨、议程、memo、与 Lead 月度 gate | `team/knowledge/seminars/` | `support` | standard |

**起步建议**：

- **P0/P1 最小 2 人**：case curator + methodologist；liaison 由 Lead 或 benchmark owner 兼；reviewer 由 dev-reviewer 兼；seminar 由 methodologist 召集；
- **3 人完整形态**：再加 liaison（若案例→基准任务吞吐成为瓶颈）；
- 不推荐一开始 5 人：案例量不足会产出空转文档（“角色多、上下文碎”）。

### 4.3 写域与权限

- 建议新 domain `se-knowledge`；成员写域 `team/knowledge/`（及其子目录）；
- 跨到 `benchmarks/`、`docs/experiments/`、`.chorus/metrics.yaml`：**只读 + 提案**，写入由各自 owner 执行（需 Lead 在 AGENTS §2/§7.3 登记写域与 borrow 规则，本设计不改 AGENTS）；
- 数据源全部只读；案例库不复制原始事件（见 §5）。

## 5. 事例来源与案例数据边界

### 5.1 可用事例来源

| 来源 | 内容 | 敏感度 | 使用方式 |
|---|---|---|---|
| `team/trajectory/<member>/*.jsonl` | 工具级事件（读/写/门禁/失败/重试） | 中：`target` 可能含命令原文/路径 | 引用文件名+时间；原文截断/脱敏后进附录 |
| `team/dispatch-log.jsonl` | 派发/消息/收口流水 | 低：无消息正文 | 统计派发节奏、转述链 |
| `.chorus/metrics/events.jsonl` | 任务状态事件 | 低 | 过程挖掘主数据 |
| `.chorus/command-results.jsonl` | 命令派发结果（含模型输出） | **高：模型输出可能含用户输入/工作区信息** | 默认不引用原文；只做状态/耗时/失败分类 |
| `.chorus/reviews/*.md` | 独立评审 verdict 与证据 | 中 | 案例证据、评审模式分析 |
| `.chorus/tasks/board.jsonl` | 任务卡/认领/证据/写域 | 低 | 任务结构、返工、验收分析 |
| git log/diff | 提交与变更 | 低～中（可能含敏感 diff） | 变更-失败-修复对照 |
| `benchmarks/*/results/` | 基准结果与报告 | 低 | 案例的量化对照 |
| `team/memory/*.md` | 成员记忆卡 | 中～高：个人视角/未核实 | 仅 owner 同意或只引“事实+证据”行；不引私有推测 |
| `team/worklog/`、`team/skills/`（0013 落地后） | 逐任务叙事、操作手册 | 中 | 案例叙事与复用点 |

### 5.2 数据边界（硬规则）

1. **只读原始数据**：案例库只存引用（路径 + sha256/时间窗）+ 摘要 + 编码，**不复制** trajectory/command-results 原文入库；
2. **脱敏**：密钥/token/`.env` 值、个人用户名与绝对路径、模型输出中的用户原文一律去除或替换；引用错误输出必须 redact；
3. **窗口与版本**：每个案例必须写数据窗口（起止时间/commit sha/事件条数）与抽样理由，可复核；
4. **防选择性偏差**：案例选择协议（见 §6.1）先定候选池与纳入/排除标准，**必须包含至少 1 个失败/异常案例**，记录未入选原因；
5. **不做个人评价**：分析单元是任务/流程/机制；出现成员 id 仅用于审计追溯，不得汇总为个人能力/绩效（对齐 `.chorus/metrics.yaml` G17 与 AGENTS §7.4）；
6. **可见性**：案例库默认团队可见；含命令输出/模型输出的附录默认 lead-only；对外发布需用户确认；
7. **不删除证据**：案例库长期保留索引；原始数据过期/压缩由各源 owner 决定，案例只保留引用与摘要；
8. **研究伦理**：对活跃成员的失败案例，报告阶段去署名（先按“任务/机制”写，复盘时再关联到人），避免评审/派发受污染（对齐 0009“先独立后讨论”）。

## 6. 分析方法与内部研讨

### 6.1 方法卡（method note）格式

```markdown
# method: <方法名>
status: draft | active | deprecated
适用问题: 这个法子回答什么类型的问题（如“为什么返工”）
不适用: 什么情况下会给出错误结论
数据要求: 需要哪些来源/时间窗/最小样本
步骤: 1..n（可执行）
效度威胁: 构念/内部/外部/可靠性
对照/反例: 如何防止只挑支持结论的案例
产出: 案例报告/编码表/任务规格
示例: 一个已用案例（带证据）
```

### 6.2 候选方法（先手工，后工具化）

| 方法 | 回答的问题 | MVP 用法 |
|---|---|---|
| 案例研究协议（Yin 风格） | 为什么/如何发生 | 每个案例的固定协议：问题→命题→单元→证据链→反例→报告 |
| 编码 / 扎根（开放→轴心→选择） | 失败与协作模式有哪些类型 | 双人独立编码 + 一致性检查；维护编码手册 |
| 过程挖掘 | 任务如何流转、瓶颈/回路/重工在哪 | 从 `events.jsonl` 提事件日志→直接跟随图→瓶颈/返工环 |
| 失败模式分类（FMEA 风格） | 哪类失败最常见、影响多大、怎么防 | 失败分类表 + 频率/影响；转基准任务或门禁提案 |
| 对照 / 消融 | 某机制/流程变化是否真的有效 | 生成可测假设 → 基准任务/实验预注册（不在案例层宣称因果） |
| 预注册与测量方案 | 怎样公平比较 | 指标口径、样本、对照、反作弊、kill switch（对齐 experiment-log 模板） |

### 6.3 内部研讨机制

- **频率**：每两周 60 min 案例/方法研讨（与论文团队研讨错开）；每月 30 min “案例→方法→任务” gate。
- **议程模板**：① 案例陈述（10 min，证据先行）→ ② 独立编码/分析结果（先写后揭）→ ③ 异议与红队（15 min）→ ④ 方法选择/修订（10 min）→ ⑤ 产出任务与 owner（10 min）。
- **产出**：seminar memo（≤1 页）、案例状态变更、候选基准任务、方法卡更新、给 Lead 的任务清单。
- **与 Lead/评审接口**：每月向 Lead 提交 1 页“案例→方法→可执行任务”简报；Lead 决定是否进 `plan.md`/派单；案例报告由 reviewer 独立评审，但不替代产品评审与验收；
- **与论文团队接口**：季度 gate 对齐；论文团队可引用案例证据，SE 团队可引用概念矩阵；联合产出只保留一个 owner。

### 6.4 方法选择准则

按“问题类型 × 数据可得性 × 成本 × 效度威胁”选择，不追求方法新潮；同一问题允许多方法三角验证；方法卡 `active` 需至少 1 个完成案例 + reviewer 复核；失效/过时改 `deprecated` 并写原因。

## 7. 基础设施接口（输入 / 输出 / owner）

| 基础设施 | 输入（SE 团队读） | 输出（SE 团队提案） | 定稿 owner |
|---|---|---|---|
| `benchmarks/` | 现有任务集、结果、评分规则 | 基准任务规格（任务/验收/评分/污染检查/成本口径） | benchmark owner（研究线）或 Lead |
| `docs/experiments/experiment-log.md` | 现有 EXP 预注册与结论 | 预注册草案、测量方案、案例对结论的复核 | experiment owner（Lead/指标官） |
| `.chorus/metrics.yaml` | 指标定义、grade、基线 | 新指标提案（G33+）/口径修正建议/反 gaming 检查 | 指标官（改口径需 Lead 批 + `metrics_version` +1） |
| `research/` | 概念矩阵、假设、来源地图 | 案例证据、失败模式、可测性问题清单 | research-lead |
| `todo/plan.md` | 当前任务与优先级 | 由案例导出的候选任务（经 Lead 采纳） | Lead/需求解读 |
| `team/memory/`、`team/worklog/`、`team/skills/` | 事实、叙事、操作手册 | 案例引用与复用点 | 各成员/Lead |

**接口纪律**：SE 团队产出**永远是 proposal**；采纳记录写进对应 owner 的文件（benchmark 任务、EXP 块、metrics 变更记录），SE 案例库只保留“提案→采纳/拒绝”的链接与理由。

## 8. MVP 分阶段

| 阶段 | 内容 | 依赖 | 验收（gate） |
|---|---|---|---|
| **P0**（1–2 周） | 定位裁决 + `team/knowledge/` 目录/README 五段 + 案例模板/选择协议 + **3 个真实案例**（建议：B0-1 并发 lost-update、S3-3a read-only P0、S3-3b drain/resume）+ 1 次方法研讨 | 本提案确认；Lead 登记写域 | 3 份案例报告可复核（证据链/窗口/反例）；1 份 method note；研讨 memo；至少 1 个失败案例 |
| **P1**（2–4 周） | 案例库 + 编码手册 v0 + 失败模式分类 v0 + 双人编码一致性；**1 个基准任务规格**交 benchmark owner | P0；benchmarks 现有规则 | 编码手册有判定规则；1 个任务规格被 benchmark owner 接纳/拒绝有理由；双人编码一致性记录 |
| **P2** | 1 个 EXP 预注册草案（案例驱动，如返工/评审/认领）+ 方法复用（第二案例复用同一手册）+ metrics 口径提案 | P1；EXP-001 现状 | EXP 草案被 experiment owner 接纳；方法卡被第二案例复用；指标提案有反 gaming |
| **P3** | 自动化采集/回放：从 events/trajectory 生成案例骨架；案例可重放；与 Chorus 事件导出/报告集成 | P2；S3 运行时事件导出 | 自动生成案例骨架且人工复核通过；同一窗口重放两次结果一致 |

**P0 案例候选（预选，防事后挑样本）**：① B0-1 跨进程 lost-update（`task-3/7/8`、`B0-1-review*.md`）；② S3-3a read-only P0（`task-34/35/36/37`）；③ S3-3b drain + session resume（`task-39/40`、`artifacts/s3b2/`）。选样理由写入案例库，未入选案例记录原因。

## 9. 明确不做

- 不写产品代码、不接管 benchmark/experiment/metrics 文件的最终编辑权；
- 不做个人绩效排名、不把案例用于晋升/淘汰；
- 不替代评审、验收、决策；不宣称因果（只给假设与证据强度）；
- 不重复论文团队的文献综述与机制理论；
- 不复制原始事件/命令输出进案例库；不对外发布；
- 不在 P0/P1 引入新服务/数据库/可视化平台（先 Markdown + 引用；工具化留 P3 另立 ADR）。

## 10. 风险与缓解

| 风险 | 表现 | 缓解 |
|---|---|---|
| 只挑成功案例 | 案例库全是“成功复盘”，失败被忽略 | 预注册选择协议 + 必含失败案例 + 未入选原因记录 |
| 把观察当因果 | “加了 board.lock 所以返工率降” | 相关/机制/因果分开写；对照/消融后才进实验；案例只给假设 |
| 与论文团队重复 | 两边都写“多 agent 协作”综述 | 分工表 + 季度联合 gate + 单一 owner |
| 个人绩效化 | 案例被拿去评价成员 | 分析单元=任务/流程/机制；去署名阶段；对齐 G17 禁令 |
| 隐私/密钥 | 命令输出/路径泄露 | 脱敏规则 + 附录 lead-only + reviewer 抽查 |
| 样本偏差（n=1） | 单案例被当普遍规律 | 多案例/三角验证；标注证据强度；不宣称显著 |
| 方法过度形式化 | 方法卡比案例还多 | MVP 先手工；方法卡 active 需真实案例；每季清理 |
| 案例库腐烂 | 过期案例仍被引用 | owner/TTL/复审；deprecated 标记；索引维护 |

## 11. 待用户/Lead 裁决

| # | 问题 | 本提案建议 |
|---|---|---|
| Q1 | 团队定位：开发团队下的常设研讨/知识小组，还是 Chorus 任务团队？ | 先 A（研讨小组，2–3 人），B 作为迁移目标 |
| Q2 | 起步人数与方式：独立 spawn 2 人，还是现有成员兼任到 P1？ | 独立 spawn case curator + methodologist；liaison/reviewer 兼任 |
| Q3 | 存储与写域：`team/knowledge/` vs `research/se-knowledge/` vs `docs/se-knowledge/`？ | `team/knowledge/`（开发团队知识资产；避免新增顶层目录与术语冲突） |
| Q4 | 案例数据边界：`command-results` 原文、`memory` 卡、可见性与保留期如何定？ | 原文不入库（只引用/摘要）；memory 仅“事实+证据”且需同意；附录 lead-only；案例库长期 |
| Q5 | 与基准/实验/指标的最终 say：SE 团队只提案、owner 定稿？ | 是；采纳/拒绝理由回写案例库 |
| Q6 | 研讨频率与是否强制：双周 + 月度 gate？ | 是；无案例可研讨时改为方法工作坊，不空转 |
| Q7 | 何时迁移为 Chorus 任务团队：MVPP3 后还是等 S3-3b-3？ | 等 Chorus 任务团队可承载 + 案例库稳定后再迁 |

## 12. 整体验收标准

1. 定位、写域、数据边界、与论文/基准/实验接口在 AGENTS/team/benchmarks/experiments 文档中登记（由 Lead 执行，本提案只给方案）；
2. P0 三个案例可复核：证据链（路径/哈希/窗口）、选择理由、至少一个失败案例；
3. 编码手册有判定规则并被至少 2 个案例使用；双人编码一致性有记录；
4. 至少 1 个基准任务规格与 1 个 EXP 草案被对应 owner 采纳（或被拒绝且有理由记录）；
5. 方法卡 `active` 至少 1 张，且有真实案例支撑；
6. 案例库无原始命令输出/密钥/个人排名；脱敏抽查通过。

## 13. 后续任务映射（plan D 编号）

| 计划项 | 内容 | 优先级 | 依赖 |
|---|---|---|---|
| D29 | P0：SE 知识团队定位裁决 + `team/knowledge/` 目录/README + 案例模板/选择协议 | P1 | 本提案确认；Lead 登记写域 |
| D30 | P0：3 个真实案例报告（B0-1 并发 / S3-3a read-only / S3-3b drain-resume）+ 独立复核 | P1 | D29 |
| D31 | P1：案例库 + 编码手册 v0 + 失败模式分类 v0（含双人编码） | P1 | D30 |
| D32 | P1：1 个基准任务规格交 benchmark owner（案例→任务/验收/污染检查） | P1 | D30、D31 |
| D33 | P2：1 个 EXP 预注册草案 + 测量方案 + metrics 口径提案 | P2 | D32、EXP-001 |
| D34 | P2：双周研讨 + 月度 gate 机制（议程/memo/与 Lead 接口） | P2 | D29 |
| D35 | P3：案例自动采集/回放 + 与 Chorus 事件导出/报告集成 | P3 | D31、D33、S3 运行时事件 |

**硬约束**：SE 团队产出只作提案；不复制原始事件；不做个人绩效；不替代评审/验收；不新增顶层目录（Q3 确认前）。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 初始化提案：与论文团队分工、使命/边界、角色、事例来源与数据边界、分析方法、基础设施接口、研讨机制、P0–P3、风险与 Q1–Q7（todo-curator，task-44）。 |
