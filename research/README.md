# research/ — 多智能体论文科研

> **用途**：Chorus 的专职科研线：多智能体系统（MAS）/ 群体智能 / LLM agent 团队的论文研读、分类、复现、基准与写作。产品线是 `src/`，科研线是这里。
> **目标读者**：研究团队 Owner、Lead、论文合作者。
> **关联**：[`roster.md`](roster.md)（角色与写域）、[`agenda.md`](agenda.md)（研究议程与 90 天计划）、[`sources/`](sources/README.md)（来源地图）、[`../docs/experiments/`](../docs/experiments/README.md)（实验规范）。
> **状态**：R0 启动（2026-11-17）；**研究任务团队（计划中，未 spawn；不是开发团队）**，目前只有编制、议程与来源地图，无实验/论文产出。

> 术语约定：本目录的“团队”一律指 **研究任务团队**（由 Chorus 运行时承载的任务团队），不是造 Chorus 的 **开发团队**。开发团队当前 = 用户 + Lead（1 人 + 1 agent）。见 [`../docs/conventions/lexicon.md`](../docs/conventions/lexicon.md)。

## 定位

- **目标**：产出可验证的多智能体科研：1 篇分类/综述、1 个协作基准、2–3 个实证研究（围绕 Chorus 的 M1–M6 机制），以及可复现实验包；
- **不做**：不做纯 prompt 技巧合集、不做无法复现的榜单刷分、不把「多 agent」当卖点而不测协调收益；
- **与产品线关系**：科研验证机制 → 结论回灌 `src/mechanisms/` 与 `.chorus/metrics.yaml`；产品提供实验 harness；两边共用 L0 契约与实验日志。

## 目录

| 路径 | 内容 | 当前 |
|---|---|---|
| [`roster.md`](roster.md) | 研究团队角色、写域、spawn 规格 | 已定义 |
| [`agenda.md`](agenda.md) | 研究问题、假设、90 天计划、交付物 | 已定义 |
| [`sources/`](sources/README.md) | 论文/项目来源地图与阅读清单 | 初始地图 |
| [`archive/`](archive/README.md) | 外部参考资料档案（课程教材/作业/PDF；只读，供 SE 知识团队使用） | 首档：软件工程概论 |
| [`notes/`](notes/README.md) | 单篇/单人深读笔记 | 首篇：Feng-Feng Wei |
| `reproductions/` | 论文复现记录（待建） | — |
| `benchmarks/` | 科研基准（待建；产品基准在 `benchmarks/n1/`） | — |
| `papers/` | 投稿草稿与 LaTeX（待建） | — |
| `reviews/` | 红队/内部评审（待建） | — |

## 运行规则

1. **来源可追**：每条结论必须给出论文/链接/版本/日期；搜索不到写「未检索到」，不写「不存在」；
2. **口径先注册**：复现与实验先写预注册（指标、基线、样本、成本），再跑；
3. **成本归一**：多 agent 结果必须同时报 token / 调用 / 墙钟；不允许只报准确率；
4. **可复现**：代码、prompt、数据、环境、seed 与脚本同仓；不可复现的结果标 `inconclusive`；
5. **反炒作**：不把「涌现」当形容词；声称涌现必须给决策变化 + stable 指标 + kill switch（对齐 `AGENTS.md` §7.11）。

## 节奏

- 每周：paper scout 摘要（≤10 篇，按主题分组）；
- 每两周：分类/复现研讨会（60 min，产出决策与任务）；
- 每月：研究 gate（问题是否仍成立、基准是否有效、是否继续投入）；
- 每季度：对外产出评估（survey / benchmark / paper 草稿）。
