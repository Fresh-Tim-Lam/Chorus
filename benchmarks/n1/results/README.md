# benchmarks/n1/results/ — N1 基准结果

> **用途**：保存 N1 实验的机器可读结果（`summary.json`、`run-*/run.json`、`events.jsonl`、workspaces 证据）。只放小体积产物；大日志放 `artifacts/`。
> **关联**：[`../README.md`](../README.md)、[`../../../docs/experiments/experiment-log.md`](../../../docs/experiments/experiment-log.md) EXP-001。

## 目录

| 目录 | 说明 |
|---|---|
| `2026-11-16-orchestration-o1/` | O1 有效结果：orchestration、seed 20261116、3 runs、复现一致、G31=0 |
| `2026-11-16-orchestration-o1/report.html` | O1 静态报告（任务 / 协作过程 / 产出 / 指标）；双击打开 |
| `2026-11-16-orchestration-o1/run-N/report.html` | 单次运行报告 |
| `2026-11-16-orchestration-o1-prerepair/` | 修复前运行：G31=2（reopen 后 owner 误报），仅作失败对照，不用于统计 |
| `2026-11-17T12-29-39-314Z-integration-smoke/` | I1 真实 DSH session：3/3 任务完成、证据可验证；`report.html` 打开检查 |

## 结果摘要（O1，fake worker）

- completed 11/12（RS-02 按场景拒绝认领）；
- G02=0.1818、G03=1、G05=0、G08 p50=99（虚拟 ms）、G28 p50=29、G29 p50=190、G30=1、G31=0；
- 3 次运行事件序列（去掉 ts/run_id）逐字节一致；写域冲突告警 1 次，实际并发重叠 0。
- 这些是 orchestration harness 的自检基线，不是真实团队基线；`metrics.yaml` 的 baseline 仍为 `null`。
