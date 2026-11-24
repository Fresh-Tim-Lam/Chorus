# CHORUS-DEV-ACTIVE-001 — chorus-dev active 切换证据

> **用途**：记录用户授权后把 chorus-dev 从 migrating 切到 active 的单向门证据。
> **目标读者**：用户、Lead、评审员。
> **关联文档**：[`../../todo/decisions.md`](../../todo/decisions.md) D-183、`../../team/mission-contract.md`、`../../docs/migration/chorus-dev-2026-11-24/roster.json`。
> **状态**：switch completed; see `result.json`; rollback not executed；D-184 后续授权自主接单与用户可见 UI（设计评审仍保留）。

## 职责

- `preflight.json`：7 项单向门检查；
- `premortem.md`：失败方式与应对；
- `rollback.md`：回滚路径；
- `workspace.before.json`：切换前配置副本；
- `result.json`：切换后状态、门禁与边界；
- 本 README：索引。

## 边界

不删除旧 roster；不改服务商身份；不新增用户可见 UI；用户已明确授权 active。

## 依赖

`evidence/EXP-006/` 12/12 记忆矩阵、全量门禁、12 人迁移 roster、mission contract。

## 设计取舍

先落 preflight 再改配置；配置切换和证据补完分两段 commit，便于 revert。

## 约束

append-only；密钥不落盘；回滚优先改配置回 migrating，不删数据。
