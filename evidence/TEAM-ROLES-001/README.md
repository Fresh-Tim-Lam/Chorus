# TEAM-ROLES-001 — 角色规范与派发接入包证据

> **用途**：记录 AGENTS 元规范化、8 个开发角色规范、运行时 mission contract 草稿与派发接入包机器检查。
> **目标读者**：用户、Lead、dev-reviewer、后续 agent。
> **关联文档**：[`../../AGENTS.md`](../../AGENTS.md) §1、[`../../todo/decisions.md`](../../todo/decisions.md) D-174/D-175/D-176、[`../../team/roles/`](../../team/roles/)。
> **状态**：正式证据，created 2026-11-24。

## 职责

- `manifest.json`：产物哈希与门禁；
- `result.json`：角色规范清单、接入包和机器检查摘要；
- 本 README：索引。

## 边界

只证明角色规范/接入包/机器检查已落地；不证明 chorus-dev active，不替用户拍板，不证明未来新增角色。

## 依赖

`team/roles/manifest.json`、`scripts/role-onboarding.mjs`、`scripts/check-role-contracts.mjs`、`team/mission-contract.md`、`pnpm check`。

## 设计取舍

AGENTS 只保留共同契约和事实源路由；角色级事实进入 `team/roles/`，运行时团队单独走 mission contract；接入包通过 SHA-256 进入 dispatch ledger。

## 约束

append-only；哈希可复核；接入包不伪造实际 spawn。
