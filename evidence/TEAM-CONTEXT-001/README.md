# TEAM-CONTEXT-001 — 12 人团队记忆包接入

> **用途**：记录用户纠正“别光给一个 agent”后，Chorus 从单角色记忆升级为全队记忆包的交付。
> **目标读者**：用户、Lead、评审员。
> **关联文档**：[`../../todo/decisions.md`](../../todo/decisions.md) D-192、[`../../src/runtime/session/context-packet.ts`](../../src/runtime/session/context-packet.ts)。
> **状态**：正式证据，created 2026-11-24。

## 职责

- `result.json`：单角色到团队包的差异、C-0049 实机复测、门禁；
- 本 README：索引。

## 边界

团队包包含 12 张记忆卡摘要与 sha，不等于全部历史全文；模型仍需按“先验证再采信”把记忆当线索。

## 依赖

team/roles/manifest.json、12 张记忆卡、context-packet、task-context、RuntimeSliceOptions。

## 设计取舍

每个角色保留 2500 字符摘要，整包带 activeRole 标记和来源 sha；任务执行与前端 runtime 共用同一团队包。

## 约束

append-only；不记录 API key；不把单次回答当全量记忆等价证明。
