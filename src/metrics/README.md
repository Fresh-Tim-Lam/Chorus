# src/metrics/ — 事件与指标（骨架）

> **用途**：事件日志读写、G01–G27 指标计算、基线采集与窗口切片；为机制与治理提供可重算的事实。
> **目标读者**：指标官、Lead、metrics owner。
> **状态**：部分实现。`event-log.ts`（append-only 事件日志）已实现；G 指标计算在 `src/benchmarks/metrics.ts`（N1 先落 G02/G03/G05/G08/G28–G31）。

## 职责

- 追加事件到 `.chorus/metrics/events.jsonl`（一行一 JSON，不改写）；
- 按 task class / 窗口计算 G 指标；输出必须能从事件日志确定性重算；
- 基线管理：`{value, n, window, commit, date}`，未采集保持 `null`；
- 输出指标分级：`stable` / `experimental` / `unsupported`，供门禁与报告使用。

## 边界

- 不做机制决策（由 `src/mechanisms/` 消费指标）；
- 不用「估计值」冒充基线；
- 不把个人排名作为输出（G17 仅观测且禁止公开排名）；
- 不读聊天记录作为数据源。

## 依赖

- 上游：`src/tasks/`、`src/team/`、`src/traces/`、`src/review/` 的事件；
- 下游：`src/mechanisms/`、治理报告、实验日志。

## 设计取舍

- 事件是一等公民：任何指标都能从事件重算，避免口径分叉；
- 计算函数纯函数化，输入事件切片 + 窗口，输出指标值；
- 成本类 / 语义质量类指标默认 `experimental`（平台无真值）。

## 约束

- 只有 `stable` 指标可做门禁；`experimental` 永不放行 / 冻结；
- 口径变更必须 `metrics_version` +1 并登记实验日志；
- 空事件日志 = 没有数据，不得显示为「全绿」。
