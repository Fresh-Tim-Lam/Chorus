# 项目术语（极简）

> **用途**：统一「谁在干活、东西是什么、产出算什么」的最小词汇，避免把开发团队、Chorus 产品、任务团队、运行记录混为一谈。
> **目标读者**：用户、Lead、所有 Agent、后续维护者；写文档/汇报前先过一遍。
> **关联**：[`../reference/glossary.md`](../reference/glossary.md)（技术缩写）、[`../../AGENTS.md`](../../AGENTS.md)（开发团队契约）、[`../../research/README.md`](../../research/README.md)（研究任务团队计划）。

## 一句话

**两团队、一产品、三记录。**

| 词 | 定义 | 当前实例 | 不要叫 |
|---|---|---|---|
| **Chorus** | 产品/运行时：orchestrator、任务板、事件、报告、CLI | 正在开发 | 团队 |
| **开发团队** | 开发、维护、验收 Chorus 的人 + agent | **用户 + chorus-dev 12 人名册（status=active，D-183）** | 任务团队 |
| **任务团队** | 由 Chorus 运行时组织起来、为完成一个任务而工作的 agent 组合 | **chorus-dev 已 active（与开发团队同一 12 人名册）**；研究任务团队是计划 | 开发团队 |
| **运行** | 任务团队的一次执行 | 测试运行、N1 run | 团队 |
| **开发成果** | 源码、文档、决策、测试、契约 | `src/`、`docs/`、`todo/` | 运行记录 |
| **运行记录** | 一次运行产生的事件、报告、工作区文件、证据 | `benchmarks/n1/results/*`、`report.html` | 研究成果 |
| **研究成果** | 论文、综述、复现报告、研究基准 | 计划中（`research/`） | Chorus 产品 |

## 三条用法规则

1. **“团队”只有两种**：`开发团队` 或 `任务团队`。说“研究团队”时必须写全 **“研究任务团队（计划中）”**；说“项目团队”属于禁用词。
2. **Chorus 不是团队，运行也不是团队**：Chorus 是产品；运行是任务团队的一次执行。
3. **不用裸词“产物”**：分别说 `开发成果` / `运行记录` / `研究成果`；汇报时标明“这是哪一类”。

## 当前事实（2026-12-20，chorus-dev 12 人 active）

- **开发团队 = 用户 + chorus-dev 12 人名册**：`lead`、`team-architect`、`product-architect`、`dev-implementer`、`dev-reviewer`、`docs-curator`、`todo-curator`、`design-lead`、`visual-designer`、`slow-leader`、`markdown-porter`、`open-source-researcher`。角色职责与写域唯一口径见 [`../../AGENTS.md`](../../AGENTS.md) §2.1；`team/roles/manifest.json` 为机器投影，`.chorus/workspace.json` 为运行时投影，`team/module-owners.md` 为片区视图。
- **chorus-dev 任务团队 status=active**（D-183，D-182 指定 12 人迁移）；`developmentTeam` 与 `taskTeams.chorus-dev.members` 均列同一 12 人。
- **退役/一次性角色** `frontend-tester`（merged-into dev-reviewer）、`header-art-designer`（merged-into design-lead）、`agent-framework-mentor`（merged-into product-architect）不计入名册，登记在 `team/roles/manifest.json#retiredRoles`。
- **Lead 写域**：无（仅人-agent 沟通；不派发/门禁/收口/架构审批）。历史 DSH 过渡团队（6 人）只保留在 `docs/migration/dsh-transition-2026-11-18/` 冻结档，不作为现行 roster。
- **研究任务团队尚未 spawn**；`research/roster.md` 是编制与写域，不是成员表。

## 文件放哪

| 路径 | 属于 |
|---|---|
| `src/`、`docs/`、`AGENTS.md`、`todo/` | 开发团队 / 开发成果 |
| `team/` | 开发团队运行痕迹（派发日志、记忆卡） |
| `.chorus/` | Chorus 配置与指标契约（产品 + 开发团队共用） |
| `benchmarks/n1/` | 产品证据；`results/` 下是运行记录 |
| `research/` | 研究任务团队的治理与计划；将来的研究成果 |
| `artifacts/` | 临时区，不属于任何正式产出 |

## 汇报模板

写任何状态/结论前，先回答三问：

1. **谁做的**：开发团队 / 任务团队（哪个任务团队）？
2. **在哪跑**：Chorus 本体 / 一次运行？
3. **算什么**：开发成果 / 运行记录 / 研究成果？

例：

> 这是开发团队的开发成果（`src/report/`），用一次测试运行（N1 integration smoke）的运行记录作为产品证据；不是研究成果。

## 与 DSH Agent Teams 的关系

DSH Agent Teams 是**宿主提供的过渡工具**；它产生的成员与任务不是 Chorus 的“开发团队”或“任务团队”，除非明确声明“这是临时测试运行”。Chorus 产品化后，任务团队由 Chorus 自己管理。
