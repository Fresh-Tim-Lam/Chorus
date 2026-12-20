# team/roles/ — 开发团队角色规范

> **用途**：每个角色的专属工作规范与接入包；AGENTS.md 只给共同契约，不替代角色说明书。
> **目标读者**：Lead、各角色执行者、dev-reviewer、审计者。
> **关联文档**：[`../README.md`](../README.md)、[`../../AGENTS.md`](../../AGENTS.md)、[`../mission-contract.md`](../mission-contract.md)、[`../../todo/plan.md`](../../todo/plan.md)。
> **状态**：初版生效；角色变更必须同步本目录与机器检查。

## 职责

- 定义每个角色的职责、写域、必读事实源、验收与交接要求；
- 作为 spawn / 派单时“这个角色该读什么、能写什么、怎么算完成”的入口；
- 与 Chorus 运行时任务团队的 mission contract 分离。

## 边界

这里不记当前任务状态、不放派发流水、不记用户原话；这些分别在 `todo/plan.md`、`team/dispatch-log.jsonl`、`todo/requests.md`。

## 依赖

共同规则来自 `AGENTS.md`；当前事实来自 `todo/`、`evidence/`、任务板、派发日志；角色记忆卡在 `team/memory/`，只作有界提示。

## 设计取舍

一个角色一份文档，避免把十二种职责塞进 AGENTS；每份规范短而可执行，详细领域规范继续留在各自 README（如 `docs/design/brand/`）。

## 约束

新增或改名角色必须更新本索引、`scripts/check-role-contracts.mjs` 和派发记录；角色规范不得写易变验收状态。

机器目录：

```text
manifest.json
```

派发接入包生成：

```bash
node scripts/role-onboarding.mjs <role> [task-id]
```

## 角色索引（chorus-dev 12 人，active）

角色与写域唯一口径见 `AGENTS.md` §2.1；`manifest.json` 是机器投影（含 `writeScopes` / `carveOuts` / `retiredRoles`）。

| 角色 | 规范 | 状态 |
|---|---|---|
| lead | [`lead.md`](lead.md) | active |
| team-architect | [`team-architect.md`](team-architect.md) | active |
| product-architect | [`product-architect.md`](product-architect.md) | active |
| dev-implementer | [`dev-implementer.md`](dev-implementer.md) | active |
| dev-reviewer | [`dev-reviewer.md`](dev-reviewer.md) | active |
| docs-curator | [`docs-curator.md`](docs-curator.md) | active |
| todo-curator | [`todo-curator.md`](todo-curator.md) | active |
| design-lead | [`design-lead.md`](design-lead.md) | active |
| visual-designer | [`visual-designer.md`](visual-designer.md) | active |
| slow-leader | [`slow-leader.md`](slow-leader.md) | active |
| markdown-porter | [`markdown-porter.md`](markdown-porter.md) | active |
| open-source-researcher | [`open-source-researcher.md`](open-source-researcher.md) | active |

## 退役 / 一次性角色（不计入 12 人名册）

机器登记：`manifest.json#retiredRoles`（单一事实源）。

| 角色 | 状态 | merged-into | 证据 |
|---|---|---|---|
| frontend-tester | retired / merged-into | dev-reviewer | D-118、`team/dispatch-log.jsonl`、`team/memory/frontend-tester.md` |
| header-art-designer | one-off / merged-into | design-lead | D-269、`evidence/AGENT-UI-ANNOTATIONS-001/popover-header-redesign-reassign-d267.md` |
| agent-framework-mentor | one-off / merged-into | product-architect | D-276、`evidence/AGENT-FRAMEWORK-LEARNING-001/`、`docs/research/agent-framework/` |
