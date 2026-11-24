# FRONTEND-RUNTIME-003 — 前端 runtime 角色记忆注入

> **用途**：记录用户 C-0047 回答“像断片”的根因与修复：context packet 只接了任务执行，没接前端 runtime 消息链路。
> **目标读者**：用户、Lead、评审员。
> **关联文档**：[`../../todo/decisions.md`](../../todo/decisions.md) D-191、[`../../src/runtime/slice/runtime-slice.ts`](../../src/runtime/slice/runtime-slice.ts)。
> **状态**：正式证据，created 2026-11-24。

## 职责

- `result.json`：C-0047 泛化回答、C-0048 注入后回答与门禁；
- 本 README：索引。

## 边界

本证据证明前端同款 HTTP runtime 链路注入了角色 context packet，不证明模型拥有文件读取工具；模型按“先验证再采信”把上下文标记为待验证材料是正确的。

## 依赖

context-packet、task-context、RuntimeSliceOptions、runtime-messages、12 人 roster。

## 设计取舍

快 leader / worker / slow leader 各自注入对应角色记忆，不用一个泛化 brief 冒充角色记忆。

## 约束

append-only；不记录 API key；不把单次回答夸大成全量记忆复原。
