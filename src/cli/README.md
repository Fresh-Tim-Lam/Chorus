# src/cli/ — 命令行入口（骨架）

> **用途**：`chorus` 命令的参数解析、命令分发、输出格式；所有用户可执行动作的唯一入口。
> **目标读者**：CLI owner、需要运行 Chorus 的用户与 Agent。
> **状态**：部分实现。`main.ts` 已提供 `chorus bench ...`（fake worker 基准）与 `chorus task ...`（持久任务板，见 `task-command.ts`）；其余命令未实现。

## 职责

- 解析参数与配置（优先读 `.chorus/metrics.yaml` 的路径约定）；
- 命令分发：任务、团队、指标、机制状态、痕迹、评审、实验；
- 输出：人类可读 + `--json` 机器可读；失败给非零退出码与可执行错误信息；
- 命令必须诚实报告能力状态（未实现 / 实验性 / 已启用）。

## 边界

- 不实现业务逻辑（调用各模块）；
- 不直接写事件日志（经 `src/metrics/`）；
- 不提供隐藏后门绕过机制开关；
- 不在未实现时伪造成功输出。

## 依赖

- 下游：`src/team/`、`src/tasks/`、`src/mechanisms/`、`src/metrics/`、`src/traces/`、`src/review/`、`src/policy/`。

## 设计取舍

- 命令面优先覆盖治理最小集（P0-6）：任务、成员、指标、机制、实验；
- 人类可读输出优先；`--json` 供后续自动化；
- 所有「未实现」命令返回明确错误，不静默降级。

## 约束

- 退出码语义稳定：0 成功、1 业务拒绝（未知任务/重复认领/完成被拒）、2 用法或参数错误；脚本可依赖；
- 不把敏感信息写进 stdout / 日志；
- 命令帮助必须写明当前能力状态（off / measure / shadow / active）。


- [pre-read/README.md](pre-read/README.md): owner-only summary CLI (A3).
- [args/README.md](args/README.md): bench/report flags parser.
- [evidence/README.md](evidence/README.md): D-138 `chorus evidence rebind` 程序化重绑命令。
- [decision/command.ts](decision/command.ts): D-114/D-140 `chorus decision create --file <decision.json>`，复用 contracts 校验，拒绝无 location 的产品证据。
- [`task/README.md`](task/README.md): D-149 `chorus task run` 显式角色任务执行。
