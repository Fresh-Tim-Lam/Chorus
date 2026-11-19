# 需求路由相关决策链接（不复制长文）

> **状态**：v0 草案（2026-11-19，slow-leader 起草，待 Lead 批准）。
> **用途**：给 `docs/requirements/` 提供“需求路由/角色分工/通道边界”相关的**决策索引**；只写一行摘要 + 链接，完整理由、状态、依据以 [`todo/decisions.md`](../../todo/decisions.md) 为唯一事实源。
> **关联**：[`README.md`](README.md)、[`triage-rules.md`](triage-rules.md)、[`../../todo/decisions.md`](../../todo/decisions.md)、[`../design/0018-fast-slow-leadership-and-requirement-triage.md`](../design/0018-fast-slow-leadership-and-requirement-triage.md)、[`../../todo/plan.md`](../../todo/plan.md) D45–D47。

## 规则

1. **唯一事实源**：裁决文本只在 `todo/decisions.md`（及对应 ADR）；本文件只登记“与本目录规则有关的决策”及一行摘要；
2. **冲突**：本文件与 `todo/decisions.md` 不一致时，以 `todo/decisions.md` 为准，并修正本文件；
3. **新增流程**：出现新的需求路由裁决 → Lead 先写 `todo/decisions.md` → 本文件补一行链接；本文件不自行创造决策编号；
4. **不记录**：未裁决的讨论（在 `docs/working/`）、计划项（在 `todo/plan.md`，如 D45–D47 不是决策）。

## 相关决策链接

| 编号 | 主题 | 与本目录的关系（一行摘要） | 状态 | 链接 |
|---|---|---|---|---|
| **D-048** | 抄录/overview 由 todo 承担还是新招副手 | 拆分：抄录归 todo-curator（C0）、slow-leader 只做低频 C3、Lead 兼快 leader；本目录规则的主要依据 | **生效（2026-11-19）** | [`todo/decisions.md` D-048](../../todo/decisions.md) |
| **D-049** | 团队事实同步（8 人） | roster/AGENTS/workspace/module-owners 已同步；影响路由 owner 归属与 `docs/requirements/` 维护人 | **生效（2026-11-19）** | [`todo/decisions.md` D-049](../../todo/decisions.md) |
| **D-040** | skill 沉淀 + 日志机制（0013） | 用户长期需求（S11）的裁决：P0 模板+手写试点获批，P1–P3 待 P0 验收；影响“长文/长期需求”路由后的落地方式 | **生效（2026-11-18；P0 待启动）** | [`todo/decisions.md` D-040](../../todo/decisions.md) |
| **D-042** | 软件工程知识团队（0014） | 另一条长期需求（S11）的规划裁决：待 Q1–Q7，不 spawn；影响“新团队类需求”的路由与 C4 确认 | **规划已入库（2026-11-19；P0 待用户裁决）** | [`todo/decisions.md` D-042](../../todo/decisions.md) |
| **D-046** | 团队架构可视化（0016） | `U-20261119-02` 的半条需求；P0 走 L0 适配层，L1 另立决策；影响“多主题消息拆分”（T10）的示例 | **规划生效（2026-11-19；P0 待实现）** | [`todo/decisions.md` D-046](../../todo/decisions.md) |
| **D-047** | AOCI 给 Chorus 配独立实例（0017） | `U-20261119-02` 的另一半；只规划不执行，D43–D44 待执行；R2（配置/索引治理）边界示例 | **规划生效（2026-11-19；D43–D44 待执行）** | [`todo/decisions.md` D-047](../../todo/decisions.md) |
| **D-033** | S3-3a 只读 P0：强制 `read-only` | C1 直通/命令通道的安全边界：用户命令不能写文件/跑 shell；影响 T01/T06 的“可直通”范围 | **生效（2026-11-18）** | [`todo/decisions.md` D-033](../../todo/decisions.md) |
| **D-024** | 主图标 01-v1 | S1 口令场景（“还是01v1”）的实际结果；口令直通后可追溯的决策证据 | **生效（2026-11-17）** | [`todo/decisions.md` D-024](../../todo/decisions.md) |
| — | 0018 Q1–Q8 | 本文规则的上位设计仍待 Lead/用户裁决（快 leader 是否独立、C1 直通范围、触发频率、`docs/requirements/` 批准等） | **待裁决** | [`../design/0018-*.md`](../design/0018-fast-slow-leadership-and-requirement-triage.md) §9 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 首版：登记 D-048/D-049/D-040/D-042/D-046/D-047/D-033/D-024 与 0018 待裁决项；只链不抄（slow-leader，task-48，待 Lead 批准）。 |
