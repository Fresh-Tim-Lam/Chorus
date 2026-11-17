# 研究任务团队编制（计划中，未 spawn）

> **用途**：多智能体科研线的角色、写域、spawn 规格与首批任务；对应 `AGENTS.md` 的 Lead 派发不变量。
> **目标读者**：Lead、研究团队 Owner、后续 spawn 的成员。
> **关联**：[`README.md`](README.md)、[`agenda.md`](agenda.md)、[`../AGENTS.md`](../AGENTS.md)、[`../docs/conventions/lexicon.md`](../docs/conventions/lexicon.md)。
> **状态**：编制已定义，**尚未 spawn**；这不是开发团队，也不是已存在的成员表。开发团队当前 = 用户 + Lead（1 人 + 1 agent）。

> 术语：本文件的“研究任务团队”= 由 Chorus 运行时承载、专职做多智能体论文科研的**任务团队**；与造 Chorus 的**开发团队**分开。首批成员建议等最小 Chorus 运行时能承载任务团队后再 spawn；过渡期可用 DSH Agent Teams，但必须标“临时测试运行/过渡团队”。

## 设计原则

- **小团队**：6 个角色起步，避免「角色多、上下文碎」；一人可兼多角色，但写域不重叠；
- **研究+工程交织**：复现与基准角色必须能改 harness（`src/`、`benchmarks/`），否则复现只停在纸面；
- **红队独立**：评审不写被评审的稿件；同一 agent 不自我评审；
- **证据写域**：每个角色只写自己的目录，跨域须 borrow（同 `AGENTS.md` §7.3）。

## 角色与写域

| 角色 | 职责 | 写域 | 生态位 | 建议 mode |
|---|---|---|---|---|
| `research-lead` | 研究议程、任务拆解、gate、对外合作、实验预注册 | `research/`、`todo/`、`docs/experiments/` | `lead` | deep |
| `paper-scout` | 每周检索（arXiv/DBLP/OpenReview/ACL/NeurIPS/ICLR/AAMAS）、来源地图、阅读队列 | `research/sources/` | `support` | standard |
| `surveyor` | 分类框架、概念矩阵、综述写作；把 EC/MAS 术语映射到 LLM agent 团队 | `research/survey/`、`research/notes/` | `architect` | deep |
| `reproducer` | 选论文复现：环境、脚本、结果对照；失败原因分析 | `research/reproductions/`、`benchmarks/research/` | `core-dev` | standard |
| `benchmark-owner` | 研究基准设计：任务、确定性验收、污染控制、成本口径 | `research/benchmarks/`、`benchmarks/` | `core-dev` | deep |
| `red-team` | 反方评审：假设是否可证伪、指标是否可 gaming、复现是否真通过 | `research/reviews/` | `reviewer` | deep |
| `editor` | 论文结构、LaTeX、引用、投稿合规（可由 surveyor 兼） | `research/papers/` | `support` | standard |

> 首批建议只 spawn 3 个：`research-lead`、`paper-scout`、`reproducer`；surveyor/benchmark-owner 在来源地图稳定后加入；red-team 在第一次内部评审前加入。

## Spawn 规格（Chorus 自建 harness；当前可先用 DSH Agent Teams 过渡）

| 字段 | 约定 |
|---|---|
| `name` | `research-lead` / `paper-scout` / `reproducer` / `surveyor` / `benchmark-owner` / `red-team` |
| `mode` | 见上表；spawn 必须显式传 mode |
| `domain` | `research`（跨到 `core` 需 borrow：为什么非他不可 / 对 home 影响 / 回归计划） |
| `write_scopes` | 见写域；与存活成员重叠 ⇒ 排队 |
| `task` | 必须先在任务板建任务并绑定本文件/agenda 的 R0 编号 |
| `memory_cards` | 首次 spawn 注入 `research/sources/` 来源地图 + `AGENTS.md` 摘要 |

## 首批任务（R0，2026-11-17 起）

| ID | 任务 | Owner | 验收证据 | 状态 |
|---|---|---|---|---|
| R0-1 | 建立 30 篇来源地图（EC/MAS 10 + LLM MAS 15 + harness/eval 5） | paper-scout | `research/sources/source-map.md` + 每条链接/日期 | 进行中（初始 7 条） |
| R0-2 | 深读 Feng-Feng Wei 的 EC+MAS 综述并产出概念矩阵 | surveyor | `research/notes/2026-11-17-wei-feng-feng.md` + 矩阵表 | 初始笔记已建 |
| R0-3 | 选 2 篇 LLM MAS 基准论文复现计划（先计划，后跑） | reproducer | `research/reproductions/plan-*.md` + 环境/成本预算 | 未开始 |
| R0-4 | 定义研究基准 v0（协作任务、确定性验收、成本口径） | benchmark-owner | `research/benchmarks/README.md` + 任务集 | 未开始 |
| R0-5 | 红队审 R0-1..R0-4，找不可证伪/可 gaming 点 | red-team | `research/reviews/R0-review.md` | 未开始 |
| R0-6 | 用 Chorus `report.html` 做一次研究进程演示（真实 agent 3 任务） | research-lead + harness | `benchmarks/n1/results/.../report.html` | 已具备（integration smoke） |

## 禁止

- 不要用「多 agent」作为唯一创新点；必须给出可测量的协调收益与成本；
- 不要引用未读过的论文结论；引用必须能指到具体页码/章节/链接；
- 不要在未预注册的情况下跑对比实验；
- 不要把综述写成论文列表；必须有分类框架、比较维度、开放问题。
