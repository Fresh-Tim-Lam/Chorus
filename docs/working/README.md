# docs/working/ — 工作笔记与想法规范化

> **用途**：用户/Lead 的临时想法、讨论草案、未定结论的暂存与规范化；避免“讨论过但没落盘，下次忘了”。**不是决策源**：正式决策仍进 `todo/decisions.md` / ADR。
> **目标读者**：docs-curator（维护者）、Lead、用户、后续会话。
> **关联**：[`../README.md`](../README.md)（docs 索引）、[`../conventions/lexicon.md`](../conventions/lexicon.md)（术语）、[`../design/0006-bootstrap-development.md`](../design/0006-bootstrap-development.md) / [`0007`](../design/0007-leader-capabilities.md) / [`0008`](../design/0008-covenant-development-loop.md)、[`../../todo/decisions.md`](../../todo/decisions.md)。

## 职责

- 把会话里的临时想法整理成结构化笔记：来源、日期、状态、要点、待决问题、候选去向；
- 去重、合并、更新状态（`inbox` → `normalized` → `decision-candidate` → `decided` / `dropped`）；
- 维护本目录索引 `ideas.md`，让 Lead 在长会话/压缩后能快速恢复上下文；
- 只写 `docs/working/`；不改契约、ADR、决策、代码。

## 边界

- **不是决策记录**：不代替 `todo/decisions.md` / `docs/design/*`；
- **不是会话全文**：只存要点、分歧、待办、证据链接；
- **不写密钥/个人敏感信息**；
- 发现与现有文档冲突时，写“冲突”与建议，不擅自改正式文档。

## 依赖

- 输入：用户原话、Lead 讨论、现有 docs/ADR/decisions；
- 输出：本目录笔记 + `ideas.md` 索引；必要时给 Lead 发消息提醒“该升级为 ADR/决策”。

## 设计取舍

- 用“工作笔记”而不是直接改 ADR：讨论未定时频繁改正式文档会制造漂移；
- 一主题一文件，便于增量维护与引用；
- 每条都带来源（会话日期/commit/链接），否则视为不可采信。

## 约束

- 文件命名 `YYYY-MM-DD-<slug>.md`；`ideas.md` 索引必须列全部笔记；
- 状态字段固定：`inbox | normalized | decision-candidate | decided | dropped`；
- 每次更新在文件末尾写变更记录（日期 + 改了什么）；
- 新增笔记后同步 `ideas.md` 与 `docs/README.md`（如需）；不得让索引落后。

## 当前笔记

| 笔记 | 内容 | 状态 |
|---|---|---|
| [`ideas.md`](ideas.md) | 想法索引：全部想法的 id / 状态 / 来源 / 笔记链接 | 现行（2026-11-17 初始化） |
| [`2026-11-17-session-ideas.md`](2026-11-17-session-ideas.md) | 2026-11-17 会话结构化笔记：B0 自举、DSH 过渡团队、Leader 能力矩阵、搬家检查表、Covenant C0–C4、术语极简、当前团队事实、N1/EXP-001 结果、集体判断与记忆卫生（§2.10）、B0-1 完成与独立评审（§2.11）、冲突与候选决策 | 现行（`e01c3bd` 已提交；2026-11-17 晚追加 §2.10/§2.11） |
| [`2026-11-18-agent-skill-and-worklog.md`](2026-11-18-agent-skill-and-worklog.md) | 单 agent skill 沉淀 + 日志撰写机制：提案摘要、设计缺口、待裁决 Q1–Q7、候选去向（对应 0013 / plan D20–D27） | 现行（2026-11-18，task-42） |
| [`2026-11-19-software-engineering-knowledge-team.md`](2026-11-19-software-engineering-knowledge-team.md) | 软件工程知识团队：提案摘要、设计缺口、待裁决 Q1–Q7、候选去向（对应 0014 / plan D29–D35） | 现行（2026-11-19，task-44） |
| [`2026-11-19-architecture-viz-and-aoci.md`](2026-11-19-architecture-viz-and-aoci.md) | 团队架构可视化（Covenant 魔改边界/数据管道）+ AOCI 给 Chorus 配独立实例：提案摘要、缺口、待裁决（对应 0016/0017 / plan D39–D44） | 现行（2026-11-19，task-45） |
| [`2026-11-19-chronicle.md`](2026-11-19-chronicle.md) | 用户原话时间戳档案（chronicle）：格式/时间戳策略/幂等/脱敏、回填 3 条、turn 40 待补与自动投递缺口（入口 `docs/chronicle/`） | 现行（2026-11-19，task-47） |
| [`2026-11-19-user-note-skill-research-team.md`](2026-11-19-user-note-skill-research-team.md) | 用户手写笔记：skill 调研团队（网络检索、ref 索引/归档 skill、去重与同步）；从根目录原样移入，保留原文 | inbox（2026-11-19，用户笔记） |
| [`CDV-Covenant交流底座-需求草稿.md`](CDV-Covenant交流底座-需求草稿.md) | 需求草稿：Covenant CDV 人-agent 交流底座（对齐/批注/桥接）；原文保留，未按 `YYYY-MM-DD-<slug>.md` 命名、缺头部三要素，待确认归属与规范化 | inbox（草稿，原文） |
| [`TDV-过渡开发设计视图工具-需求草稿.md`](TDV-过渡开发设计视图工具-需求草稿.md) | 需求草稿：Covenant Design View / CDV（L0–L4 视图、17 字段、批注闭环）；原文保留，未按 `YYYY-MM-DD-<slug>.md` 命名、缺头部三要素，待确认归属与规范化 | inbox（草稿，原文） |

> 两份 CDV/TDV 需求草稿由用户提供并原样保存在本目录；是否改名、补头部三要素或迁往 `docs/requirements/`（slow-leader 写域）待归属确认，docs-curator 本轮只登记索引。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-17 | 初始化目录与维护规则（Lead）。 |
| 2026-11-17 | 登记 `ideas.md` 与首篇会话笔记 `2026-11-17-session-ideas.md`；同步本目录索引（docs-curator，任务 task-1）。 |
| 2026-11-17 | 同步 Lead 裁决：docs-curator 定位（开发团队文档辅助成员，domain=docs，写域 `docs/working/`）与团队事实更新（docs-curator，任务 task-2）。 |
| 2026-11-17 | 追加"集体判断与记忆卫生"记录（I-017/I-018 + 笔记 §2.10，来源 0009 提议）（docs-curator，任务 task-5）。 |
| 2026-11-17 | 同步 B0-1 完成与团队事实（I-019 + 笔记 §2.11；I-012/I-005 更新）（docs-curator，任务 task-9）。 |
| 2026-11-18 | 登记 `2026-11-18-agent-skill-and-worklog.md`：单 agent skill 沉淀 + 日志撰写机制提案（0013 / plan D20–D27）（todo-curator，任务 task-42）。 |
| 2026-11-19 | 登记 `2026-11-19-software-engineering-knowledge-team.md`：软件工程知识团队提案（0014 / plan D29–D35）（todo-curator，任务 task-44）。 |
| 2026-11-19 | 登记 `2026-11-19-architecture-viz-and-aoci.md`：团队架构可视化 + AOCI 独立实例提案（0016/0017 / plan D39–D44）（todo-curator，任务 task-45）。 |
| 2026-11-19 | 登记 `2026-11-19-chronicle.md`：用户原话时间戳档案机制（`docs/chronicle/`；3 条回填 + turn 40 待补）（todo-curator，任务 task-47）。 |
| 2026-12-20 | 文档维护自检（docs-curator）：补登记 `CDV-Covenant交流底座-需求草稿.md`、`TDV-过渡开发设计视图工具-需求草稿.md`；同步 `ideas.md` 状态与笔记清单。 |
