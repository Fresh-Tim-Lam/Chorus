# benchmarks/ — 基线与基准数据

> **用途**：存放指标基线的原始数据、可重算脚本与基准结果；与 `.chorus/metrics.yaml` 的 `baseline` 字段互相印证。
> **目标读者**：指标官、Lead、实验负责人。
> **关联文档**：[`../.chorus/metrics.yaml`](../.chorus/metrics.yaml)（基线唯一事实源）、[`../docs/experiments/experiment-log.md`](../docs/experiments/experiment-log.md)、[`../todo/plan.md`](../todo/plan.md) P1。

## 规则

- 一个指标 / 窗口一个子目录：`G02/<window>/`，内含原始事件切片与计算结果；
- 结果文件必须包含：`{value, n, window, commit, date, command}`，可重算两次一致；
- `metrics.yaml` 的 `baseline` 引用这里的产物路径；不得只写数字不给出处；
- 基线未采集时本目录为空，**空不等于 0**；
- 不上传大体积原始日志；必要时给事件过滤命令与事件日志 sha。

## 当前状态

- **N1 基准集（预注册）**：[`n1/README.md`](n1/README.md) + [`n1/tasks.jsonl`](n1/tasks.jsonl)（12 任务、两层：orchestration fake / integration real）；runner 尚未实现；
- **N0 SDK worker spike（2026-11-16）**：归档在 [`n0-sdk/2026-11-16/`](n0-sdk/2026-11-16/README.md)（3/6 session 并发、独立 cwd、唤醒、恢复的汇总证据）；
- 指标基线（G02/G03/G05/G08）仍为空，P1 尚未开始（见 `todo/plan.md`）。
