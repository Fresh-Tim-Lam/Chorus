# D-238：初始 per-agent 工具绑定批准

> **用途**：记录用户对初始真实绑定的批准与写入方式要求。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-238。
> **状态**：批准，待通过 writer API 应用。

## 用户批准

按职能最小够用矩阵写入 12 个 agent 的 `toolIds`，只绑定细项，不直接绑定高风险粗组。

高风险细项：

```text
chorus.decision.create
chorus.task.create
chorus.task.claim
```

以本次用户批准作为 `decisionRef` 写入 `approved`。

## 写入方式

用户明确：

```text
封装好的接口，而不是直接操作文档对象
```

因此不得手改 `team/agent-bindings.json`。必须通过 bindings writer API：

```text
校验 toolIds 精确存在
按 agent.id 原子写入
追加审计
支持回滚
不提升 verification 为 runtime-verified
不伪造批准
```

## 边界

绑定写入后仍需评审、门禁与 L5/L6。当前批准只解决“谁有哪些工具”的数据来源，不代表工具已 runtime-verified。
