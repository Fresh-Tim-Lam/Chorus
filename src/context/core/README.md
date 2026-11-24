# src/context/core/ — handoff 纯逻辑

> **用途**：承载上下文预算判定、packet 构建/校验、脱敏与 append-only 存储实现；对外入口统一从 `../index.ts` 暴露。
> **目标读者**：上下文 handoff 使用者、Lead、后续 DSH session 接入者。
> **关联文档**：[`../README.md`](../README.md)、[`../../../todo/decisions.md`](../../../todo/decisions.md) D-147。
> **状态**：B0-4 基础设施已实现；未接真实 DSH session。

## 职责

- `types.ts`：schema 常量、类型与 `ContextHandoffError`；
- `budget.ts`：bytes 权威的阈值判定，tokens 仅 P1 观测；
- `redaction.ts`：密钥脱敏、控制字符清洗、相对路径规范化；
- `packet.ts`：canonical JSON、SHA-256 digest、构建与严格校验；
- `store.ts`：append-only 写、读最新、坏数据 fail closed。

## 边界

- 不读真实会话内容；不调用 DSH；不写 AGENTS 或正式 evidence；
- packet 不含正文全文、密钥、token；
- 坏 JSON、hash 不匹配、版本不支持一律 typed error，不猜测恢复。

## 依赖

- 上游：调用方提供的预算用量、任务/决策摘要、来源路径；
- 下游：`../index.ts` → CLI / session 恢复；
- 仅使用 Node 标准库。

## 设计取舍

- 四个实现文件收敛到 `core/`，根目录只保留公共入口，满足模块根文件数约束；
- canonical JSON + digest 让恢复可验证，而不是相信最后一行文本；
- 路径统一相对 POSIX，拒绝绝对路径与 `..` 逃逸。

## 约束

- 文件 ≤300 行；不记正文/密钥；测试覆盖触发、脱敏、追加、恢复与 fail closed；
- 新增能力必须更新根 README 与 D-147，不能只在代码里留语义。
