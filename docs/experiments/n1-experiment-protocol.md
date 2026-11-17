# N1 实验协议（orchestrator 垂直切片）

> **用途**：规定 N1 基线测量的环境、资源档位、基准集、指标、复现性、验收与记录方式；**先预注册，后跑实验**。
> **目标读者**：实验执行者、指标官、Lead、后续复现者。
> **关联**：[`experiment-log.md`](experiment-log.md) EXP-001、[`../../benchmarks/n1/README.md`](../../benchmarks/n1/README.md)（基准集）、[`../../.chorus/runtime.json`](../../.chorus/runtime.json)（资源档位）、[`../../.chorus/metrics.yaml`](../../.chorus/metrics.yaml)（G28–G32）、[`../design/0004-cluster-native-orchestrator.md`](../design/0004-cluster-native-orchestrator.md)。

## 1. 目标与边界

**目标**：验证 N1 垂直切片成立——orchestrator 能调度 3–5 个 DSH session agent，任务无需 Lead 指派即可认领，完成时带证据，事件链可重算指标。

**边界**：

- 本次是 **baseline 测量**，不改变任何机制（M1/M3/M4/M5/M6 全 `off`，M2 只采集）；不得声称机制收益；
- 不做 UI、不接 Covenant/AOCI/XERJ；
- integration 档的真实模型结果只作参考，不作放行/冻结依据。

## 2. 环境记录（每次运行必须记录）

| 字段 | 说明 |
|---|---|
| `run_id` | 时间 + 档位 + 短随机后缀 |
| `commit` | `git rev-parse HEAD`（工作区必须干净；脏则拒跑） |
| `os` / `node` / `pnpm` | `win32`/`24.x`/`11.x` 等精确版本 |
| `dsh_version` / `dsh_commit` | `@deepseek-ai/dsh` 与参考源码 commit |
| `profile` | `.chorus/runtime.json` 的档位名 |
| `worker` | `fake` / `dsh` |
| `model` / `reasoning_effort` / `max_output_tokens` | 实际路由与上限 |
| `agents` / `concurrency` | 并发 worker 数 |
| `seed` | orchestration 档固定 seed |
| `tasks` | 任务 id 列表（integration 档必须与预注册一致） |
| `token_budget` | 本次允许的最大估算 token |
| `started_at` / `ended_at` | 含时区 |

## 3. 资源档位（`.chorus/runtime.json`）

| 档位 | worker | agents | reasoning | max output | 用途 | 预算 |
|---|---|---|---|---|---|---|
| `orchestration` | fake | 3 | off | — | 确定性验证调度/任务板/事件/指标 | 0 token；seed 固定 |
| `integration_smoke` | dsh | 3 | off | 512 | 3 个代表任务（DOC-01/CS-01/RV-01） | 30k token、5 min |
| `integration_baseline` | dsh | 3 | low | 1024 | 12 任务全量（若预算允许） | 200k token、30 min |

**全局上限**：`max_agents=6`、`max_concurrent_turns=3`、`max_total_tokens=200000`、`max_wall_time_ms=1800000`；超限即中止并记录，不得裁剪任务后继续统计。

**省资源设置**：默认 `reasoning_effort=off`、`max_output_tokens=1024`、单任务最多 2 轮 / 4 次工具调用；prompt 自包含、短上下文（预算 12k 输入 token）；真实 token 只有代理估算（G32 experimental），不当作账单。

## 4. 基准集

[`benchmarks/n1/tasks.jsonl`](../../benchmarks/n1/tasks.jsonl)：12 任务，五类；orchestration 档由 fake worker 按 `scenario` 模拟，integration 档真实执行。任务、验收与 `expected_events` 已冻结，跑前不得改。

## 5. 指标与判定

**主指标（记录基线，stable）**：G28 唤醒延迟、G29 认领时延、G30 事件完整率、G31 任务板一致性、G02 返工率、G03 证据覆盖率、G05 写域冲突、G08 周期时间。

**辅助（experimental，仅观测）**：G32 每任务 token 估算、G01（只按 reopen 口径）、G07 任务饿死率（integration 档）。

**N1 功能验收**（全部满足才进入下一阶段）：

1. 3 个 agent 在 orchestration 档完成 ≥10/12 任务，0 任务板一致性违规（G31=0）；
2. orchestration 同 seed 重跑 3 次，事件序列除时间戳外一致；
3. G30 ≥ 95%、G03 = 100%（orchestration 档由 fake 证据验证）；
4. integration_smoke 3 个任务全部完成且证据可打开；
5. 事件日志能重算 G28/G29/G30/G31，且结果与 runner 汇总一致。

> 未达项标 `inconclusive`，不得写成「通过」；任何改动任务集/预算/代码后的数据另开 run，不与旧数据合并。

## 6. 复现性与防作弊

- orchestration 档：固定 seed、fake worker 延迟表固定、事件按逻辑顺序；两次运行 `events.jsonl` 去掉 `ts` 后逐字节一致；
- integration 档：工作区干净（`git status --porcelain` 为空）才允许开跑；记录模型与版本；同一档位不得中途改 prompt/agent 数；
- 首跑有效：gate/验收只认首跑；重跑至绿不算通过；
- 证据=真实路径：完成必须引用 workspace 相对路径且文件存在，空文件/无关文件算失败；
- 禁止事后挑指标：指标与阈值以 EXP-001 预注册为准；
- 失败可见：任何被 catch 的错误必须写进 `run.json.errors`，不得静默忽略。

## 7. 运行顺序

1. **O0**：orchestration 档，1 次（调试 runner；不计入结果）；
2. **O1**：orchestration 档，3 次（seed 固定；检查复现性）；
3. **I1**：integration_smoke（3 任务）；
4. **I2**：integration_baseline（12 任务，仅当 I1 通过且预算允许）；
5. 结果归档：`benchmarks/n1/results/<run_id>/`，`run.json` + `events.jsonl` + `summary.json`；
6. 在 `experiment-log.md` EXP-001 下填结果与结论（accept/reject/inconclusive）；不改预注册字段。

## 8. 结果模板

```json
{
  "run_id": "2026-11-16-orchestration-01-ab12",
  "commit": "<sha>",
  "profile": "orchestration",
  "worker": "fake",
  "seed": 20261116,
  "tasks": ["DOC-01"],
  "metrics": { "G28": {"p50": null, "p90": null}, "G29": {}, "G30": null, "G31": null, "G02": null, "G03": null, "G05": null, "G08": null, "G32": null },
  "acceptance": { "completed": null, "evidence_ok": null, "reproduced": null },
  "errors": []
}
```

## 9. 中止条件（kill）

- token/墙钟预算超限；
- 发现任务板一致性违规（重复 claim / owner 覆盖）→ 立即停，保留现场事件；
- 证据无法验证（路径不存在 / 与声明不符）；
- 运行中代码或配置被修改（`git status` 非空）→ 本次作废并重跑。

## 10. 当前状态

- 协议已预注册；基准集已冻结；
- orchestration runner 已实现并跑通 O1（3 runs 复现；completed 11/12；G31=0）；结果见 `benchmarks/n1/results/2026-11-16-orchestration-o1/`；
- integration_smoke 已于 2026-11-17 跑通：3/3 任务完成、证据可验证、acceptance 全 true；结果见 `benchmarks/n1/results/2026-11-17T12-29-39-314Z-integration-smoke/`；
- EXP-001 判定：N1 垂直切片 accept；integration_baseline（12 任务真实基线）未跑，团队真实 baseline 仍为 `null`。
