# 可观测性：任务 / 协作过程 / 产出

> **用途**：说明用户如何检查 Chorus 的任务、协作过程与产出；也是 N1 报告的设计约定。
> **目标读者**：项目负责人、实验执行者、评审员。
> **关联**：[`../report/README.md`](../../src/report/README.md)、[`../../benchmarks/n1/README.md`](../../benchmarks/n1/README.md)、[`../experiments/n1-experiment-protocol.md`](../experiments/n1-experiment-protocol.md)。

## 1. 三个检查面

| 面 | 内容 | 数据源 | 界面 |
|---|---|---|---|
| **任务** | 12 个任务的状态、owner、尝试次数、耗时、证据 | `events.jsonl` + `run.json` | 报告「① 任务」 |
| **协作过程** | 按虚拟/真实时间排序的事件：wake → claim → step → tool → complete/reopen；可按 agent/任务/事件过滤 | `events.jsonl` | 报告「② 协作过程」 |
| **产出** | 每个 agent workspace 下的文件、大小、文本预览、原始链接 | `workspaces/` | 报告「③ 产出」 |
| 指标/验收 | G02/G03/G05/G08/G28–G31、acceptance、明细 | `run.json` | 报告「④ 指标与验收」 |

## 2. 怎么打开

每次 `chorus bench` 结束会自动生成：

```text
benchmarks/n1/results/<run-id>/
├─ report.html          ← 汇总报告（默认指向 run-1）
├─ summary.json
├─ run-1/
│  ├─ run.json
│  ├─ events.jsonl
│  ├─ report.html       ← 单次运行报告
│  └─ workspaces/       ← 证据文件
├─ run-2/ …
└─ run-3/ …
```

直接双击 `report.html`，或：

```powershell
start benchmarks/n1/results/2026-11-16-orchestration-o1/report.html
```

已有 run 重新生成报告：

```powershell
node dist/cli/main.js report --run benchmarks/n1/results/2026-11-16-orchestration-o1/run-1
```

## 3. 如何核对（不只看绿）

1. **任务**：对照 `tasks.jsonl` 的 12 个任务，确认每个都有最终状态；拒绝认领的 RS-02 应显示 `skipped` 且有 `claim_failed` 事件；
2. **过程**：过滤 `DOC-03` 应看到 `claim → complete_rejected → reopen → claim → complete`（返工链）；过滤 `CS-02` 应看到 `write_scope_warning`；
3. **产出**：打开 `workspaces/agent-*/...` 与报告预览，确认证据文件真实存在且内容非空；
4. **指标**：用报告里的数字与 `summary.json` / `run.json` 对账；G31 必须为 0；不把 fake 档数字当真实团队基线。

## 4. 边界

- fake 档产出是模拟证据（内容为 `evidence:<id>`），只证明链路闭环，不证明 agent 真实质量；
- integration 档才会跑真实产物与 acceptance；它的报告会额外记录模型、reasoning effort、token 代理估算；
- 报告是静态快照，不自动刷新；需要新结果就重跑 bench 或 `chorus report`。
