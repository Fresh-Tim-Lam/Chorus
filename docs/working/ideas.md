# docs/working/ 想法索引（ideas）

> **用途**：索引 2026-11-17 会话产生的全部想法、状态与来源，让 Lead 在长会话/上下文压缩后一页恢复"想法池"；正式结论以 [`todo/decisions.md`](../../todo/decisions.md)、[`todo/plan.md`](../../todo/plan.md)、[`../design/`](../design/README.md) 为准。
> **目标读者**：Lead、用户、docs-curator 后续维护者、承接候选想法升格的成员。
> **关联**：[`README.md`](README.md)（本目录职责与状态规则）、[`2026-11-17-session-ideas.md`](2026-11-17-session-ideas.md)（结构化笔记）、[`../../todo/decisions.md`](../../todo/decisions.md)、[`../../todo/plan.md`](../../todo/plan.md)。
> **状态**：工作索引（非权威；核验于 2026-12-20；已同步 2026-12-01 `AGENTS.md` 团队事实与 D-034/D-040/D-046/D-047/D-048 决策；补登用户 skill 调研笔记与 CDV/TDV 需求草稿）。

## 1. 状态定义

| 状态 | 含义 | 下一步 |
|---|---|---|
| `inbox` | 刚进入想法池，未整理 | docs-curator 整理成条目 |
| `normalized` | 已结构化，有来源、要点、去向 | 等 Lead/用户判断是否升格 |
| `decision-candidate` | 有明确候选结论，等待升格为 ADR/决策/任务 | 交 Lead 排期 |
| `decided` | 已在正式文档（ADR / decisions / plan）落定 | 保持链接，不重复讨论；被推翻时改 `dropped` 并留原因 |
| `dropped` | 明确不采纳或已合并去重 | 写原因，保留追溯 |

## 2. 想法索引（全部）

| ID | 标题 | 状态 | 来源 | 笔记 |
|---|---|---|---|---|
| I-001 | 自举开发范式 B0→B1→B2→B3（研发过程即一次运行） | `decided` | 2026-11-17；`2eac01c`；[`0006`](../design/0006-bootstrap-development.md)；[D-018](../../todo/decisions.md) | [§2.1](2026-11-17-session-ideas.md#21-自举开发范式b0--b1--b2--b3) |
| I-002 | B0 五项能力（持久任务板 / 产品化 DSH worker / 事件日志 + 开发报告 / 上下文 handoff / 研发事件 schema）与 B0 验收 | `decided` | 2026-11-17；`2eac01c`；[`0006`](../design/0006-bootstrap-development.md) §3；[`plan.md`](../../todo/plan.md) B0-1～B0-4 | [§2.2](2026-11-17-session-ideas.md#22-b0-五项能力把-lead-的组织能力外置到磁盘) |
| I-003 | B0 执行主体 = DSH 过渡开发团队（Lead + Implementer + Reviewer；现行角色名 dev-implementer / dev-reviewer） | `decided` | 2026-11-17；`506f5f0`；[`0007`](../design/0007-leader-capabilities.md) §4；D-018 执行修订 | [§2.3](2026-11-17-session-ideas.md#23-dsh-过渡开发团队lead--implementer--reviewer不照搬-dsh-组织模型) |
| I-004 | 不照搬 DSH Agent Teams 组织模型（DSH 只做 agent 执行器） | `decided` | 2026-11-17；`506f5f0`；[`0007`](../design/0007-leader-capabilities.md) §3；[D-013](../../todo/decisions.md) | [§2.3](2026-11-17-session-ideas.md#23-dsh-过渡开发团队lead--implementer--reviewer不照搬-dsh-组织模型) |
| I-005 | 过渡团队 spawn 编制：dev-implementer / dev-reviewer 已 spawn（2026-11-17）；docs-curator 为文档辅助成员 | `decided` | 2026-11-17；Lead 裁决 2026-11-17；[`team/dispatch-log.jsonl`](../../team/dispatch-log.jsonl) spawn 行（13:04 / 13:16）；[`AGENTS.md`](../../AGENTS.md) 头部；[`0007`](../design/0007-leader-capabilities.md) §4 | [§2.8](2026-11-17-session-ideas.md#28-当前团队事实2026-11-17) |
| I-006 | `team/dev-ledger.jsonl` 最小研发账本：从第一天起记录，DSH 任务板只作执行提示 | `decision-candidate` | 2026-11-17；`506f5f0`；[`0007`](../design/0007-leader-capabilities.md) §4；[`plan.md`](../../todo/plan.md) D0-2（待确认）；文件尚未创建（C-07） | [§4 C-07](2026-11-17-session-ideas.md#c-07-权威研发账本缺失teamdev-ledgerjsonl-不存在) |
| I-007 | Leader 组织能力矩阵（12 项：1 ✅ / 6 🟡 / 5 ❌），待转 ADR | `decision-candidate` | 2026-11-17；`506f5f0`；[`0007`](../design/0007-leader-capabilities.md) §2；拟转 ADR（C-05） | [§2.4](2026-11-17-session-ideas.md#24-leader-组织能力矩阵12-项当前-1---6--5-) |
| I-008 | DSH→Chorus 搬家检查表（12 项打勾 + 6 步 + 1 周回滚窗口） | `decision-candidate` | 2026-11-17；`506f5f0`；[`0007`](../design/0007-leader-capabilities.md) §5 | [§2.5](2026-11-17-session-ideas.md#25-dsh--chorus-搬家检查表与回滚) |
| I-009 | Covenant 驱动开发循环 C0–C4（契约建模 → 任务化 → 门禁 → 记录评审 → 迁移自迭代） | `decision-candidate` | 2026-11-17；`506f5f0`；[`0008`](../design/0008-covenant-development-loop.md)；[D-019](../../todo/decisions.md)（提议） | [§2.6](2026-11-17-session-ideas.md#26-covenant-驱动开发循环-c0c4提议) |
| I-010 | Covenant 三契约文件与首批动作（`arch/chorus.cvn.yaml` / `development-flow.cvn.yaml` / `organization.cvn.yaml`） | `decided` | 2026-11-17；`506f5f0`；[`0008`](../design/0008-covenant-development-loop.md) §2/§6；D-034（已落地 `chorus.cvn.yaml` / `development-flow.cvn.yaml`，`organization.cvn.yaml` 待建）；C-06 resolved | [§2.6](2026-11-17-session-ideas.md#26-covenant-驱动开发循环-c0c4提议) |
| I-011 | 术语极简：两团队、一产品、三记录（开发团队 / 任务团队 / Chorus / 运行 / 开发成果 / 运行记录 / 研究成果） | `decided` | 2026-11-17；`74cd438`；[`lexicon.md`](../conventions/lexicon.md)；[D-017](../../todo/decisions.md) | [§2.7](2026-11-17-session-ideas.md#27-术语极简两团队一产品三记录) |
| I-012 | 当前团队事实（2026-11-17 历史快照）：开发团队（DSH 过渡）= 用户 + Lead + docs-curator + dev-implementer + dev-reviewer；无任务团队；研究任务团队未 spawn | `decided` | 2026-11-17；[`AGENTS.md`](../../AGENTS.md) 头部；[`lexicon.md`](../conventions/lexicon.md) §当前事实；[`team/dispatch-log.jsonl`](../../team/dispatch-log.jsonl) spawn 行；`e01c3bd`。**已被 2026-12-01 `AGENTS.md` 头部团队事实取代**（`chorus-dev` active，D-183；现行事实以 `AGENTS.md` 为准） | [§2.8](2026-11-17-session-ideas.md#28-当前团队事实2026-11-17) |
| I-013 | N1 垂直切片通过：orchestration 3 runs 复现 + integration_smoke 3/3 | `decided` | 2026-11-17；`d83d581`；[`experiment-log.md`](../experiments/experiment-log.md) EXP-001；[`n1-experiment-protocol.md`](../experiments/n1-experiment-protocol.md) §10 | [§2.9](2026-11-17-session-ideas.md#29-n1-垂直切片通过orchestration-3-runs--integration_smoke-33) |
| I-014 | EXP-001 真实团队 baseline 仍为 `null`（`integration_baseline` 12 任务未跑） | `normalized` | 2026-11-17；[`experiment-log.md`](../experiments/experiment-log.md) §3；[`n1-experiment-protocol.md`](../experiments/n1-experiment-protocol.md) §10 | [§6.2](2026-11-17-session-ideas.md#62-n1-证据表) |
| I-015 | `docs/working/` 工作笔记与想法规范化机制：docs-curator = DSH 过渡期文档辅助成员（domain=docs，写域 `docs/working/`），属开发团队辅助、不是任务团队 | `decided` | 2026-11-17；**Lead 裁决（2026-11-17，task-2）**；[`AGENTS.md`](../../AGENTS.md) 头部；[`lexicon.md`](../conventions/lexicon.md) §当前事实；[`0007`](../design/0007-leader-capabilities.md) §4；[`team/README.md`](../../team/README.md) | [§2.8](2026-11-17-session-ideas.md#28-当前团队事实2026-11-17) |
| I-016 | 文档漂移修复建议：EXP-001 日期字段、plan 测试基线数字、docs-management 目录登记表缺 `docs/working/` | `inbox` | 2026-11-17；`506f5f0`；交叉核对 [`experiment-log.md`](../experiments/experiment-log.md)、[`plan.md`](../../todo/plan.md)、[`docs-management.md`](../conventions/docs-management.md) | [§4 C-08](2026-11-17-session-ideas.md#c-08-文档轻微漂移3-处建议修正但不属于-docs-curator-写域) |
| I-017 | 多声音淹没少数：相似依据的多声音盖过正确少数；按独立证据根计数、先独立后讨论、保留少数派报告、红队、多数票不定义真 | `decision-candidate` | 2026-11-17 用户会话；[`0009`](../design/0009-collective-judgment-and-memory-hygiene.md) §1（提议，已随 `e01c3bd` 提交） | [§2.10](2026-11-17-session-ideas.md#210-2026-11-17-追加集体判断与记忆卫生多声音淹没少数--白熊效应) |
| I-018 | 白熊效应与垃圾记忆：垃圾彻底删除而非打标记；可注入记忆 vs 审计账本分离；禁止否定式指令进 prompt；`.chorus/trash/` + TTL + 删除审计；memory-janitor 角色 | `decision-candidate` | 2026-11-17 用户会话；[`0009`](../design/0009-collective-judgment-and-memory-hygiene.md) §2/§3（提议，已随 `e01c3bd` 提交） | [§2.10](2026-11-17-session-ideas.md#210-2026-11-17-追加集体判断与记忆卫生多声音淹没少数--白熊效应) |
| I-019 | B0-1 持久任务板 + `chorus task` CLI 通过：首轮独立评审 request-changes（F1 并发 lost-update）→ 修复（`board.lock` + 锁内重读）→ 复审 approve；门禁 4 files / 19 tests | `decided` | 2026-11-17；commit `e01c3bd`；[`B0-1-review.md`](../../.chorus/reviews/B0-1-review.md)、[`B0-1-review-r2.md`](../../.chorus/reviews/B0-1-review-r2.md)；task-3 / task-7 / task-8 | [§2.11](2026-11-17-session-ideas.md#211-b0-1-完成与独立评审2026-11-17-晚) |
| I-020 | 单 agent skill 沉淀 + 日志撰写机制：`team/skills/`（candidate→draft→review→active→deprecated，2 成功 + 1 失败复盘 + 非作者评审晋升）+ `team/worklog/`（逐任务/日/周，append-only、脱敏）；服务 Lead 派单/交接与经验积累；MVP P0–P3 | `decided` | 2026-11-18 用户原话；[`0013`](../design/0013-agent-skill-and-worklog.md)（提议）；D-040（P0 已批，P1–P3 待批）；[`plan.md`](../../todo/plan.md) D20–D27；task-42 | [笔记](2026-11-18-agent-skill-and-worklog.md) |
| I-021 | 软件工程知识团队：分析真实事例（trajectory/dispatch/events/reviews/benchmarks）→ 案例报告/编码手册/失败分类/方法卡 → 服务基准任务、实验预注册与指标口径；与论文团队分工（文献 vs 事例）；2–3 人起步 | `decision-candidate` | 2026-11-19 用户原话；[`0014`](../design/0014-software-engineering-knowledge-team.md)（提议）；D-042（规划已入库，P0 待用户裁决）；[`plan.md`](../../todo/plan.md) D29–D35；task-44 | [笔记](2026-11-19-software-engineering-knowledge-team.md) |
| I-022 | Chorus 团队架构可视化：组织/角色/写域/任务归属/协作投影；Covenant L0 映射（不改 vendored kit）→ L1 最小 patch → L2 fork 的魔改边界；workspace+board+dispatch → `arch/generated/team.cvn.yaml` → 只读内嵌 | `decided` | 2026-11-19 用户原话；[`0016`](../design/0016-architecture-visualization-in-chorus.md)（提议）；D-046（规划生效，P0 待实现）；[`plan.md`](../../todo/plan.md) D39–D42；task-45 | [笔记](2026-11-19-architecture-viz-and-aoci.md) |
| I-023 | AOCI 给 Chorus 配独立实例：新增 `aoci-chorus`（`--repo D:\AAA_Project\Chorus`），scope 排除/baseline/首索引/Indexer 独占写；不覆盖 Memoria/Covenant、本次只规划不写索引 | `decided` | 2026-11-19 用户授权；[`0017`](../design/0017-aoci-chorus-bootstrap.md)（提议）；D-047（规划生效，D43–D44 待执行）；[`plan.md`](../../todo/plan.md) D43–D44；task-45 | [笔记](2026-11-19-architecture-viz-and-aoci.md) |
| I-024 | 用户原话时间戳档案（chronicle）：`docs/chronicle/` append-only，逐字原文 + Asia/Shanghai ISO 8601 + turn/来源；摘要分离、幂等、未知时间标 unknown；Lead 手动投递（无自动采集） | `decided` | 2026-11-19 Lead 裁决（task-47）；D-048（生效，P0 手动流程）；[`chronicle/README.md`](../chronicle/README.md)；task-47 | [笔记](2026-11-19-chronicle.md) |

### 2.1 冲突与裁决状态（详见笔记 §4）

| 冲突 | 主题 | 状态 | 依据 |
|---|---|---|---|
| C-01 | DSH 成员归属口径（docs-curator 算不算开发团队/任务团队） | ✅ `resolved`（Lead ruling 2026-11-17） | 笔记 §4 C-01；[`lexicon.md`](../conventions/lexicon.md) §当前事实；[`AGENTS.md`](../../AGENTS.md) 头部 |
| C-02 | 过渡团队编制（Implementer/Reviewer）与实际首个成员（docs-curator） | ✅ `resolved`（Lead ruling 2026-11-17；docs-curator 纳入过渡团队文档辅助；dev-implementer / dev-reviewer 已于 2026-11-17 spawn，编制全部落地） | 笔记 §4 C-02；[`0007`](../design/0007-leader-capabilities.md) §4；I-005 / I-019 |
| C-03 | 写域表不一致（Lead 是否写 `docs/`） | ✅ `resolved`（2026-11-17 晚）：0007 §4、lexicon、AGENTS.md §2/§7.3 均已对齐 | 笔记 §4 C-03 |
| C-04 | 0006 §6 用户确认缺口（B0 范围冻结 / 3 人编制 / 人类 gate） | ⏳ `open` | 笔记 §4 C-04 |
| C-05 | 0007 能力矩阵状态可能过时 | ⏳ `open` | 笔记 §4 C-05 |
| C-06 | Covenant 接入触发条件未定 | ✅ `resolved`（2026-11-18，D-034：Covenant 已接入，`arch/chorus.cvn.yaml`、`arch/development-flow.cvn.yaml` 已建） | 笔记 §4 C-06；D-034；I-010 |
| C-07 | `team/dev-ledger.jsonl` 权威研发账本缺失 | ⏳ `open` | 笔记 §4 C-07 |
| C-08 | 文档轻微漂移（3 处） | ⏳ `open` | 笔记 §4 C-08 |

## 3. 笔记清单

| 笔记 | 覆盖内容 | 状态 |
|---|---|---|
| [`2026-11-17-session-ideas.md`](2026-11-17-session-ideas.md) | 2026-11-17 会话结构化笔记：B0 自举、DSH 过渡团队、Leader 能力矩阵、搬家检查表、Covenant C0–C4、术语极简、当前团队事实、N1/EXP-001 结果、集体判断与记忆卫生（§2.10）、B0-1 完成与独立评审（§2.11）、8 项冲突、8 项候选决策、升级建议清单 | 现行（`e01c3bd` 已提交；2026-11-17 晚追加 §2.10/§2.11） |
| [`2026-11-18-agent-skill-and-worklog.md`](2026-11-18-agent-skill-and-worklog.md) | 单 agent skill 沉淀 + 日志撰写机制：提案摘要、设计缺口、待裁决 Q1–Q7、候选去向；对应 0013 / plan D20–D27 | 现行（2026-11-18） |
| [`2026-11-19-software-engineering-knowledge-team.md`](2026-11-19-software-engineering-knowledge-team.md) | 软件工程知识团队：提案摘要、设计缺口、待裁决 Q1–Q7、候选去向；对应 0014 / plan D29–D35 | 现行（2026-11-19） |
| [`2026-11-19-architecture-viz-and-aoci.md`](2026-11-19-architecture-viz-and-aoci.md) | 团队架构可视化（Covenant 魔改/数据管道）+ AOCI 独立实例：提案摘要、设计缺口、待裁决、候选去向；对应 0016/0017 / plan D39–D44 | 现行（2026-11-19） |
| [`2026-11-19-chronicle.md`](2026-11-19-chronicle.md) | 用户原话时间戳档案（chronicle）：机制、回填 3 条、turn 40 待补、自动投递缺口；入口 `docs/chronicle/` | 现行（2026-11-19） |
| [`2026-11-19-user-note-skill-research-team.md`](2026-11-19-user-note-skill-research-team.md) | 用户手写笔记：skill 调研团队（网络检索、ref 索引/归档 skill、去重与同步）；原文保留 | inbox（2026-11-19，用户笔记） |
| [`CDV-Covenant交流底座-需求草稿.md`](CDV-Covenant交流底座-需求草稿.md) | 需求草稿：Covenant CDV 人-agent 交流底座（对齐/批注/桥接）；原文保留 | inbox（草稿；未按日期命名、缺头部三要素，待规范化） |
| [`TDV-过渡开发设计视图工具-需求草稿.md`](TDV-过渡开发设计视图工具-需求草稿.md) | 需求草稿：Covenant Design View / CDV（L0–L4 视图、17 字段、批注闭环）；原文保留 | inbox（草稿；未按日期命名、缺头部三要素，待规范化） |
| [`README.md`](README.md) | 本目录职责、边界、依赖、设计取舍、约束与维护规则 | 现行 |

## 4. 维护规则

- 状态只前进不回退；被推翻/不采纳时改 `dropped` + 原因，**不删行**（对齐 decisions.md 的保留追溯精神）；
- 每条必须有来源（会话日期 / commit / 文档链接）；找不到来源的写 **"来源待补"**，不得编造；
- 新增笔记后必须更新本文件 §3 与 [`README.md`](README.md)；不得让索引落后；
- 与正式文档冲突时只记录冲突与建议（见笔记 §4），**不擅自修改**契约 / ADR / 决策 / 计划；
- 本目录不是决策源：`decision-candidate` 升格为正式决策后，状态改 `decided` 并链到正式文档。

## 5. 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-17 | 初始化：登记 16 条想法（I-001～I-016）与首篇结构化笔记 [`2026-11-17-session-ideas.md`](2026-11-17-session-ideas.md)；基线 commit `506f5f0`（docs-curator）。 |
| 2026-11-17 | 同步 Lead 裁决（task-2）：I-012 当前事实改为"用户 + Lead + docs-curator"、I-015 改 `decided`；新增 §2.1 冲突与裁决状态（C-01/C-02 resolved、C-03 partial）；未改正式文档。 |
| 2026-11-17 | 追加 I-017（多声音淹没少数）、I-018（白熊效应/垃圾彻底删除/trash janitor），状态 `decision-candidate`，来源 = 2026-11-17 会话 + 0009 提议（HEAD `665013e` 之后新增）；关联笔记 §2.10；未改正式文档。 |
| 2026-11-17 | 同步 B0-1 完成与团队事实（task-9）：I-012 更新为 5 人开发团队、I-005 改 `decided`（dev-implementer/dev-reviewer 已 spawn）；新增 I-019（B0-1 独立评审通过，`e01c3bd`，4 files / 19 tests）；C-03 改 resolved；I-017/I-018 来源更正为已提交；未改正式文档。 |
| 2026-11-18 | 追加 I-020（单 agent skill 沉淀 + 日志撰写机制，对应 0013 提案与 plan D20–D27），登记笔记 `2026-11-18-agent-skill-and-worklog.md`；未改正式决策/计划（计划项由 task-42 写入 plan）（todo-curator）。 |
| 2026-11-19 | 追加 I-021（软件工程知识团队，对应 0014 提案与 plan D29–D35），登记笔记 `2026-11-19-software-engineering-knowledge-team.md`；未改正式决策/基准/实验数据（todo-curator）。 |
| 2026-11-19 | 追加 I-022（团队架构可视化，0016 / D39–D42）与 I-023（AOCI 独立实例，0017 / D43–D44），登记笔记 `2026-11-19-architecture-viz-and-aoci.md`；未改 `tool/covenant/`、未执行 AOCI init/索引（todo-curator）。 |
| 2026-11-19 | 追加 I-024（用户原话时间戳档案 chronicle，task-47），登记笔记 `2026-11-19-chronicle.md`；未改 todo/requests 历史与代码（todo-curator）。 |
| 2026-12-20 | 文档维护自检（docs-curator）：按 D-034/D-040/D-046/D-047/D-048 将 I-010、I-020、I-022、I-023、I-024 标 `decided`；C-02 更正为已落地、C-06 标 `resolved`；I-012 标注为历史快照；§3 补登用户 skill 调研笔记与 CDV/TDV 需求草稿；合并 I-022/I-023 重复变更行。 |
