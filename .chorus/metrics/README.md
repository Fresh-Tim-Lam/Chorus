# .chorus/metrics/ — 事件日志

> **用途**：M2 适应度采集的一手事件流。每个任务状态变化追加一行 JSON，供指标（G01–G27）确定性重算。
> **目标读者**：指标官、Lead、评审协调员。
> **关联文档**：[`../metrics.yaml`](../metrics.yaml)（指标与开关唯一事实源）、[`../../AGENTS.md`](../../AGENTS.md) §7.4、[`../../todo/plan.md`](../../todo/plan.md) P1。

## 文件

- [`events.jsonl`](events.jsonl)：追加式事件日志，一行一个 JSON 对象，**不改写、不删除**；
- 当前为空：P1 基线采集尚未开始。空文件表示「没有数据」，不是「指标全绿」。

## 事件格式

```json
{"ts":"2026-11-16T16:30:00+08:00","kind":"task_created","task":"T-001","owner":"lead","class":"doc","note":"initialization"}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `ts` | 是 | ISO-8601 带时区 |
| `kind` | 是 | `task_created` / `task_ready` / `claim` / `claim_failed` / `heartbeat` / `complete` / `reopen` / `review_verdict` / `gate_run` / `experiment` / `mechanism_state` 等 |
| `task` | 视事件 | 任务 id；机制状态变更可省略 |
| `owner` | 是 | 事件主体成员 |
| `class` | 视事件 | `task class`，取值见 `metrics.yaml` |
| `note` | 否 | 一句话说明；不含密钥或个人敏感信息 |

## 纪律

1. 一行一个 JSON，禁止多行、禁止注释；
2. 只追加；写错的行不删除，追加 `kind:"correction"` 事件说明；
3. 新 kind 必须先写进本 README 再使用，避免口径漂移；
4. 指标计算结果必须能从本文件重算；口径变更时 `metrics_version` +1 并在实验日志登记。
