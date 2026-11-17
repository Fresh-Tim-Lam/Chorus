# N1 基准集（benchmarks/n1）

> **用途**：N1（集群 orchestrator 垂直切片）的基准任务集与运行约定。分两层：**orchestration**（fake worker，确定性、零模型成本）与 **integration**（真实 DSH session，采样、标 experimental）。
> **目标读者**：实验执行者、指标官、N1 实现者。
> **关联**：[`../../docs/experiments/n1-experiment-protocol.md`](../../docs/experiments/n1-experiment-protocol.md)（实验协议）、[`../../docs/experiments/experiment-log.md`](../../docs/experiments/experiment-log.md) EXP-001、[`../../.chorus/runtime.json`](../../.chorus/runtime.json)（资源档位）、[`../../.chorus/metrics.yaml`](../../.chorus/metrics.yaml)（G28–G32）。

## 1. 两层设计

| 层 | worker | 目的 | 成本 | 可复现性 |
|---|---|---|---|---|
| **orchestration** | fake（确定性脚本） | 验证调度、任务板、事件、指标算法；建立基线 | 0 token | 固定 seed，事件序列可重跑比对 |
| **integration** | dsh（真实 session） | 验证真实 agent 在 orchestrator 下能工作；采样 | 有 token 成本 | 记录环境/版本；标 experimental |

> 规则：orchestration 未全过，不得跑 integration；integration 的指标只作参考，不作机制放行依据（credit assignment 弱）。

## 2. 任务集

[`tasks.jsonl`](tasks.jsonl)：12 个任务，五类：`doc` 3、`code-small` 3、`code-large` 2、`review` 2、`research` 2。

每个任务字段：

| 字段 | 含义 |
|---|---|
| `id` | 稳定 id（`DOC-01` 等），跨实验复用 |
| `class` | 五类之一，统计与灰度按它分层 |
| `prompt` | 给 agent 的完整任务（自包含，不依赖外部资料） |
| `acceptance` | 确定性验收检查（runner 执行；orchestration 档由 fake worker 模拟） |
| `evidence` | 完成时必须出现的 workspace 相对路径 |
| `max_output_tokens` / `timeout_ms` | 单任务资源上限（覆盖档位默认） |
| `scenario` | fake worker 场景：`success` / `fail_once` / `slow` / `write_conflict` / `deny` |
| `expected_events` | 预注册的预期事件类型（G30 用） |
| `weight` | 汇总权重（默认 1） |

## 3. fake worker 场景 → 指标

| scenario | 行为 | 主要观测 |
|---|---|---|
| `success` | 认领 → 完成 → 带证据 | G01/G03/G08 |
| `fail_once` | 完成但缺证据 → 被重开 → 补证据完成 | G02（返工）/G03 |
| `slow` | 认领后延迟启动 | G28（唤醒）/G08 |
| `write_conflict` | 两个任务声明重叠写域 | G05（写域冲突） |
| `deny` | 拒绝认领并说明原因 | G01/G29（任务饿死信号） |

## 4. 运行约定

- 档位：`.chorus/runtime.json` 的 `orchestration` / `integration_smoke` / `integration_baseline`；
- 结果目录：`benchmarks/n1/results/<run-id>/`；每次运行记录 `run.json`（档位、seed、环境、commit sha、时间）与 `events.jsonl`；
- orchestration 同一 seed 重跑 3 次：事件序列除时间戳外逐字节一致才算复现通过；
- integration 每次运行前记录模型/推理强度/输出上限/agent 数/并发；中途不得改代码或配置；
- 不在 benchmark 目录放密钥、真实用户数据或大体积日志（放 `artifacts/`）。

## 5. 当前状态

- 任务集、协议与 EXP-001 已预注册；
- **runner 已实现**（orchestration fake 档）：`node dist/cli/main.js bench --profile orchestration --runs 3 --out benchmarks/n1/results/<id>`；
- 首次有效结果：[`results/2026-11-16-orchestration-o1/`](results/2026-11-16-orchestration-o1/README.md)：3 runs 复现、G31=0、completed 11/12；报告 [`report.html`](results/2026-11-16-orchestration-o1/report.html)（任务 / 协作过程 / 产出 / 指标）；另有修复前失败对照 `o1-prerepair`；
- **integration_smoke 已通过（2026-11-17）**：真实 DSH 3 sessions 完成 3/3 任务、证据可验证；报告 [`report.html`](results/2026-11-17T12-29-39-314Z-integration-smoke/report.html)；
- integration_baseline（12 任务真实基线）未跑；`metrics.yaml` 的 baseline 仍为 `null`。
