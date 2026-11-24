# 0023 — Agent 状态点显示真实 runtime 状态

> **状态**：用户已提出需求（D-195）；待 design-lead / visual-designer 审阅视觉表达。
> **日期**：2026-11-24
> **背景**：批注 `ann-mwuuapk4-f4e7456f` 要求 Agent 左栏状态点显示运行状态；原设计只显示 declared，不伪造 running。
> **关联**：[`README.md`](README.md)、[`../../AGENTS.md`](../../AGENTS.md)、[`../../src/desktop/renderer/shell/agent-list.js`](../../src/desktop/renderer/shell/agent-list.js)。
> **状态源**：`GET /api/runtime/queue`、`.chorus/runtime/slice-events.jsonl`、`.chorus/command-results.jsonl`。

## 职责

定义 Agent 状态点的语义、数据源和降级规则。

## 边界

不得把静态 declared catalog 伪装成运行态；无证据时显示 `unknown`，不是 `idle`。

## 设计取舍

状态按角色推导：

```text
lead        → fast-leader.started/completed/failed 或 queue.running 的 answer 阶段
dev-implementer → worker.started/completed/failed
dev-reviewer → slow-leader.started/completed/failed
其它角色   → 未接入 runtime 事件时 unknown
```

统一状态：

```text
running / queued / completed / failed / unknown
```

视觉：沿用现有状态点尺寸与颜色语义，新增 tooltip 写 commandId 和事件来源。

## 依赖

`/api/runtime/queue` 与共享 runtime status catalog；不得在 agent-list 内直接 fetch。

## 约束

状态必须从事件推导；测试必须构造失败事件证明不是“永远全绿”。
