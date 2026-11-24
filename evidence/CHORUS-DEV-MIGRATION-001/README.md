# CHORUS-DEV-MIGRATION-001 — 搬家第一阶段快照与影子迁移计划

> **用途**：记录用户授权后的 chorus-dev 搬家第一阶段：迁移前快照、API 身份边界与影子迁移计划。
> **目标读者**：用户、Lead、评审员。
> **关联文档**：[`../../team/mission-contract.md`](../../team/mission-contract.md)、[`../../docs/conventions/api-provider-identity.md`](../../docs/conventions/api-provider-identity.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-177。
> **状态**：第一阶段产物；未切 active。

## 职责

- `snapshot.json`：迁移前事实计数与 git HEAD；
- `shadow-plan.md`：影子迁移范围与通过条件；
- `shadow-result.json`：隔离 workspace 影子重放结果；
- 本 README：索引。

## 边界

本证据不表示 chorus-dev 已 active，不表示真实任务已迁移，不替用户拍板。

## 依赖

任务板、决策日志、派发日志、记忆卡、runtime session 文件、API 身份边界规范。

## 设计取舍

先冻结事实与边界，再做影子迁移；不在没有快照和回滚时切 active。

## 约束

append-only；不删除旧状态；不打印凭据；active 切换必须另有用户授权与决策记录。
