# .chorus/metrics/ — 事件日志

> **用途**：M2 适应度采集的一手事件流。每个任务状态变化追加一行 JSON，供指标（G01–G27）确定性重算。
> **目标读者**：指标官、Lead、评审协调员。
> **关联文档**：[`../metrics.yaml`](../metrics.yaml)（指标与开关唯一事实源）、[`../tasks/README.md`](../tasks/README.md)（持久任务板）、[`../../AGENTS.md`](../../AGENTS.md) §7.4。

## 文件

- [`events.jsonl`](events.jsonl)：追加式事件日志，一行一个 JSON 对象，**不改写、不删除**；
- 当前已有 B0-1 smoke 事件（task.created / task.claimed / task.completion_rejected / task.completed）；空文件表示「没有数据」，不是「指标全绿」。

## 事件格式

```json
{"ts":1794921524588,"kind":"task.created","task":"T-0001","agent":"lead","class":"dev","note":"initialization"}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `ts` | 是 | Unix epoch 毫秒（数字）；B0-1 CLI 与 EventLog 使用真实时间 |
| `kind` | 是 | 任务板：`task.created` / `task.claimed` / `task.completed` / `task.completion_rejected`；基准/机制事件沿用 `task_created` / `claim` / `complete` / `review_verdict` 等，迁移期两种并存但同一写入方必须固定一种；决策拍板更正：`decision.amended`（task-256 / D-125 RA6，含 `previousRevision`/`revision`/`requiresReexecution`，**不写 note/summary 正文**）与投递失败诊断 `amendment.event-delivery-failed` |
| `task` | 视事件 | 任务 id；机制状态变更可省略 |
| `agent` / `owner` | 视事件 | 事件主体成员；两种字段名迁移期并存，新事件用 `agent` |
| `class` | 视事件 | `task class`，取值见 `metrics.yaml` |
| `note` / `reason` | 否 | 一句话说明；不含密钥或个人敏感信息 |

## 纪律

1. 一行一个 JSON，禁止多行、禁止注释；
2. 只追加；写错的行不删除，追加 `kind:"correction"` 事件说明；
3. 新 kind 必须先写进本 README 再使用，避免口径漂移；
4. 指标计算结果必须能从本文件重算；口径变更时 `metrics_version` +1 并在实验日志登记。
