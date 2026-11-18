# 2026-11-19 工作笔记：团队架构可视化（Covenant 魔改）+ AOCI 给 Chorus 配

> **状态**：`decision-candidate`（两份提议已落 `docs/design/0016` / `0017`，待用户/Lead 裁决）
> **来源**：用户 2026-11-19 原话（逐字见 [`todo/requests.md`](../../todo/requests.md)）；Lead 派发 task-45；用户此前已授权“AOCI 可以给 chorus 配”。
> **关联**：[`0016`](../design/0016-architecture-visualization-in-chorus.md)、[`0017`](../design/0017-aoci-chorus-bootstrap.md)、[`0015`](../design/0015-module-ownership-and-index.md)、[`plan.md`](../../todo/plan.md) D37/D39–D44、[`tool/covenant/UPSTREAM.md`](../../tool/covenant/UPSTREAM.md)。

## 1. 背景

用户要求两件后续开发：① Chorus 内的团队需要架构可视化，可以基于 Covenant 魔改；② AOCI 可以给 Chorus 配。本轮落成两份规划提案（不改代码、不改 `tool/covenant/`、不执行 AOCI init/索引）。

## 2. 已规划要点（摘要）

**A. 团队架构可视化（0016）**
- 可视化对象 = 团队/角色/domain/写域/任务归属/协作（不只是产品 C4）；产品 C4 与指令流程仍是独立图，团队图是结构投影，Team 屏是事实数据，二者互补。
- Covenant 魔改三层：**L0 适配层**（不改 vendored kit，用 `mixed@1` 映射组织语义）→ **L1 扩展层**（`tool/covenant-chorus/` 最小 patch 注册 `team-org@1`，上游升级重放 patch）→ **L2 fork**（最后手段）；红线：不改校验语义、不把业务写进内核、保留 MIT/UPSTREAM、同步策略。
- 数据管道：`.chorus/workspace.json` + `board.jsonl` + `dispatch-log.jsonl` → `scripts/gen-team-cvn.mjs`（确定性、脱敏、聚合）→ `arch/generated/team.cvn.yaml` → `covenant check/build` → `artifacts/covenant/team.html` → daemon 只读静态路由 + Team 屏 iframe（P1）。
- P0 生成/check/手工看图 → P1 内嵌+刷新+陈旧提示+bundle → P2 事件刷新/漂移检查/只读回链。

**B. AOCI 独立实例（0017）**
- 事实：`C:\aoci\bin\aoci.exe` v0.1.0-rc20；现有 `aoci`（Memoria）与 `aoci-covenant`；Chorus 无 `.aoci/`/`aoci.txt`，AOCI 未接入。
- 方案：新增 `aoci-chorus`（`--repo D:\AAA_Project\Chorus mcp`），不覆盖现有实例；探针 → `init` → scope/排除 → `scan` baseline → MCP 注册 → 首次索引（`overview/maintain/update` 批次）→ `verify` aligned。
- 安全/边界：`.env` 等密钥文件必须 exclude；artifacts/node_modules/.refs/PDF/运行数据排除；Indexer 单人独占写；`AGENTS.md` 若被 init 改动须逐行 review；baseline 绑定 commit，不 `--force`。

## 3. 设计缺口

1. **Covenant 剖面能力**：kit 内置剖面无 `team/role/write-scope` kind，且剖面注册表在 bin 内、无外部加载入口；P0 只能映射有损语义（`mixed@1`），L1 需 patch —— 是否值得需 P1 评估（Q2）。
2. **写域可视化**：P0 写域只能放 props/tags，无法单独成节点；P1 自定义 kind 才能精确表达。
3. **生成物入库边界**：`arch/generated/team.cvn.yaml` 可 review，`team.html` 是构建产物；实际“入库 vs 构建生成”需 Lead 确认（Q3）。
4. **数据陈旧**：board 变化频繁，漂移检查若纳入 `pnpm check` 会噪声；建议只检查组织类数据（P2）。
5. **AOCI init 的副作用**：`aoci init` 会处理 AGENTS.md，必须先探针 + 逐行 review；Chorus 仓库当前无 `.aoci` 白名单，需按 Covenant 的 `.aoci/.gitignore` 模式建立。
6. **实例混淆**：DSH 同时挂 3 个 AOCI 实例，Agent 可能调错；任务 brief 必须点名 `aoci-chorus`。

## 4. 待用户/Lead 裁决

- 0016：入口（Team tab vs 新屏）、L0/L1/L2 层级批准、生成物入库、`pnpm check` 是否纳入漂移、数据范围/回链、是否画计划团队（0016 §10）。
- 0017：实例名 `aoci-chorus`、init 探针与单人执行、scope 排除边界、Indexer 人选、首索引粒度、AGENTS.md 处理（0017 §9）。
- 另：0016 涉及修订 `arch/README.md` 的“不 fork”规则与 D-015 边界，需 Lead 登记决策。

## 5. 候选去向

- **升级为决策**：两份提案经 Lead 裁决后各登记 `todo/decisions.md`（可视化魔改边界 / AOCI 独立实例）；
- **转实现任务**：D39–D44（见 plan）；
- **暂不处理**：Covenant L2 fork、AOCI database scope、图上批注写回。

## 6. 冲突与边界

- 与 `arch/README.md`“不 fork/原样副本”规则**有条件冲突**：0016 主张 L1 扩展层/最后 L2，需 Lead 修订并留决策；本提案未改 arch/AGENTS。
- 与 0015 一致：AOCI 是补充，不替代文件夹 README / owner；0017 细化 0015 §4 的前置条件，但 0015 状态由 Lead 在接入后更新。
- 本轮未执行 AOCI init/scan/maintain（无 `.aoci` 写入）、未改 `tool/covenant/`、未改代码/密钥。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 初始化工作笔记：两份提案摘要、设计缺口、待裁决、候选去向（todo-curator，task-45）。 |
