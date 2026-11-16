# src/mechanisms/ — 涌现机制状态机（骨架）

> **用途**：M1–M6 的统一表示：状态机、开关、失效条件、健康检查与 kill switch。
> **目标读者**：Lead、机制 owner（指标官/痕迹管理员/评审协调员/拓扑官）。
> **状态**：骨架，未实现。规则见 [`../../AGENTS.md`](../../AGENTS.md) §7。

## 职责

- 读取 `.chorus/metrics.yaml` 的 `mechanisms.*`，维护状态 `off → measure → shadow → active → frozen`；
- 校验状态迁移前置条件（例如无基线不得 `active`）；
- 提供统一接口：`evaluate(context)`、`apply()`（仅 active 允许）、`rollback()`；
- 健康检查：指标恶化、写域冲突、数据污染时触发回滚建议。

## 边界

- 不定义指标口径（归 `.chorus/metrics.yaml`）；
- 不实现具体机制的数据结构（痕迹在 `src/traces/`，评审在 `src/review/`，策略在 `src/policy/`）；
- 不在 `measure` 状态产生任何决策副作用；
- 不自动改配置：kill switch 由 Lead 执行。

## 依赖

- 上游：`src/metrics/`（指标）、配置（metrics.yaml）；
- 下游：`src/team/`、`src/tasks/`、`src/traces/`、`src/review/`、`src/policy/` 按状态消费。

## 设计取舍

- 机制作为插件式状态对象，统一生命周期，避免每个机制各写一套；
- 状态迁移显式记录事件，便于复盘；
- 默认全部关闭，M2 只采集——宁可少做，不做假涌现。

## 约束

- 状态只能是五个枚举值；kill switch 一律 `mechanisms.<id>.state: off`；
- 只有 `stable` 指标可用于迁移门禁；
- 切换状态必须走实验预注册（`docs/experiments/experiment-log.md`）。
