# 快 leader 指针索引（pointer-index）

> **状态**：骨架 v0（2026-11-19，slow-leader 起草；**待 Lead 确认后启用**）。当前条目为“种子指针”，Lead 复核/补全后才作为 L2 正式使用。
> **用途**：快 leader 遗忘细节时，先在这里查“去哪找”；只记**指针与元数据**，不复制内容。设计与规则见 [`../design/0020-layered-memory-and-slow-leader-guidance.md`](../design/0020-layered-memory-and-slow-leader-guidance.md) 与 [`README.md`](README.md)。
> **维护**：Lead 写；slow-leader 月度抽样审计；其他成员只读。
> **容量**：≤20 条 / ≤1 页（约 8 KiB）；本表当前 **16 条**，剩余 4 条。

## 字段

| 列 | 说明 |
|---|---|
| 主题 | 一句话主题（用户/快 leader 可能问什么） |
| 权威源（指针） | workspace 相对路径 + 小节/检索关键词；多个用 `；` |
| 类型 | `fact`（事实）/`proposal`（提案）/`unknown`（未知/缺口） |
| 状态标签 | 仅标签：已生效/ proposes/待裁决/未开始/在做/已完成/未接入 等 |
| 最后核验 | ISO 8601（Asia/Shanghai） |
| TTL(d) | 过期复核天数（30/90/180） |
| 备注 | ≤1 行检索提示/找谁 |

## 索引表（骨架，待 Lead 复核）

| 主题 | 权威源（指针） | 类型 | 状态标签 | 最后核验 | TTL(d) | 备注 |
|---|---|---|---|---|---|---|
| 项目运行态 overview | `docs/architecture/overview.md`（§1–§9） | fact | 现行（2026-11-19 核验） | 2026-11-19T09:15:35+08:00 | 30 | 先看 §3 状态、§5 团队/漂移 |
| 用户原话/时间 | `docs/chronicle/user-words.md` + `README.md`；检索：ID/日期/标签 | fact | 现行（4 条；turn 40/42 逐字） | 2026-11-19T10:00:00+08:00 | 30 | 原话唯一源；摘要不冒充原文 |
| 决策索引 | `todo/decisions.md`；检索：D- 编号/主题 | fact | 现行 | 2026-11-19T10:00:00+08:00 | 30 | 决策唯一索引；长文在 ADR/design |
| 计划/待办 | `todo/plan.md`；检索：D 编号/S 切片 | fact | 现行（D20–D49；新项待补） | 2026-11-19T10:00:00+08:00 | 14 | 计划变化频繁，短 TTL |
| 团队 roster/写域 | `.chorus/workspace.json` + `team/module-owners.md` | fact | 现行（8 人；chorus-dev 6 人 migrating） | 2026-11-19T10:00:00+08:00 | 30 | 不复制成员表，只指源 |
| 需求路由规则 | `docs/requirements/README.md`、`scenarios.md`、`triage-rules.md` | proposal | v0 candidate（待 Lead 批准） | 2026-11-19T10:00:00+08:00 | 30 | 路由问题先看 triage-rules |
| 人话输出规范 | `docs/design/0019-human-facing-communication-skill.md`、`docs/requirements/human-communication.md` | proposal | v0（待 Lead 批准） | 2026-11-19T09:49:00+08:00 | 30 | 用户面输出前过 H1–H10 |
| 上下文遗忘协议 | `docs/requirements/context-recovery.md` | fact | 生效（v0，Lead） | 2026-11-19T10:00:00+08:00 | 30 | 先承认再查；四段式回答 |
| 快/慢 leader 与记忆分层 | `docs/design/0018-*.md`、`0019-*.md`、`0020-*.md` | proposal | 0018/0019 待裁决；0020 新增待批 | 2026-11-19T10:00:00+08:00 | 90 | 记忆兜底看 0020 |
| 运行时实现边界 | `src/runtime/README.md`、`src/daemon/README.md`、`src/tasks/README.md` | fact | 现行（S3-3b-3a） | 2026-11-19T10:00:00+08:00 | 30 | 只读/派发/drain/resume 边界 |
| 架构图示契约 | `arch/README.md` + `arch/*.cvn.yaml` | fact | 现行（check 记录 0 error） | 2026-11-19T10:00:00+08:00 | 90 | 团队组织图未建 |
| 设计文档索引 | `docs/design/README.md` | fact | 现行（0012–0020） | 2026-11-19T10:00:00+08:00 | 30 | 先看索引再定点读 |
| 派发/记忆流水 | `team/dispatch-log.jsonl`、`team/memory/README.md` | fact | 现行 | 2026-11-19T10:00:00+08:00 | 30 | 派发记录 append-only |
| 评审 verdict | `.chorus/reviews/`（按任务/主题） | fact | 现行 | 2026-11-19T10:00:00+08:00 | 90 | 只读；结论以 verdict 为准 |
| 指标与机制开关 | `.chorus/metrics.yaml` | fact | 现行（M2=measure；其余 off） | 2026-11-19T10:00:00+08:00 | 90 | 唯一指标口径源 |
| 工具与索引现状 | `tool/covenant/UPSTREAM.md`、`arch/README.md`、`docs/design/0015-*.md`、`0017-*.md` | fact | Covenant kit 0.4.0；AOCI 未接 Chorus | 2026-11-19T10:00:00+08:00 | 90 | 不把 Memoria 索引当 Chorus |

## 使用规则（快 leader）

1. 先查本表（L2）；命中且 `last_verified_at + TTL` 未过期 → **直接去权威源取证**，不要只信标签；
2. 未命中 / 过期 / 需要判断 → 按 0020 §4 向 slow-leader 要**一条指引**（≤10 行），再自己去源里读；
3. 拿到答案后：若本表缺该主题且属高频/高价值 → 补一行（或交给 Lead 补）；查不到 → 登记 `unknown` 缺口 + owner；
4. 发现指针失效/内容已变 → 更新/标 `stale`，重大漂移同步 overview §已知漂移；
5. 禁止在本表写原文/完整结论/代码/密钥。

## 变更与审计记录

| 日期 | 变更/审计 | 结果 |
|---|---|---|
| 2026-11-19 | 初始化骨架：16 条种子指针（slow-leader，task-51） | 待 Lead 逐条复核后启用 |
| — | 月度抽样审计（slow-leader） | 待首次执行（建议 ≥5 条/次：指针可打开、无内容复制、TTL 未过期） |
