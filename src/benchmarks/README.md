# src/benchmarks/ — N1 基准 harness

> **用途**：加载 N1 基准任务、跑确定性 orchestration 模拟、从事件日志重算指标；为 EXP-001 提供 runner 与结果产物。
> **目标读者**：实验执行者、指标官、N1 实现者。
> **状态**：orchestration 档已实现（fake worker + 虚拟时钟）；integration 档待 `src/runtime/` 的 DSH worker。

## 职责

- `tasks.ts`：读取并校验 `benchmarks/n1/tasks.jsonl`；
- `runner.ts`：确定性模拟（3 agents、任务板、写域串行化、事件日志、虚拟时钟），输出 `run.json` / `events.jsonl` / `summary.json`；
- `metrics.ts`：从事件重算 G02/G03/G05/G08/G28–G31；
- 不调用模型、不访问网络；同一 seed 两次运行事件序列应一致。

## 边界

- 不替代 `src/tasks/` 的任务板与 `src/metrics/` 的事件日志（复用之）；
- 不在 fake 档执行真实 acceptance 检查（只模拟完成态）；真实验收在 integration 档；
- 不写 `.chorus/metrics/events.jsonl`（实验产物写 `benchmarks/n1/results/`）。

## 依赖

- 上游：`src/config/`（档位）、`src/metrics/event-log.ts`、`src/tasks/task-board.ts`；
- 下游：`src/cli/` 的 `chorus bench` 命令。

## 设计取舍

- 虚拟时钟而非真实定时器：保证同 seed 下事件顺序可复现；
- 写域重叠由调度方串行化（先告警后排队），不假装是锁；
- fake 档只验证 orchestration 逻辑，不产生模型质量结论。

## 约束

- 任务集、预算、验收字段改动必须同步实验协议与 EXP 预注册；
- 结果目录只放小体积 JSON/JSONL；大日志放 `artifacts/`；
- 源码文件 ≤300 行（当前已接近上限，再拆模块）。
