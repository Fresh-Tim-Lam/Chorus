# src/tasks/ — 任务板与认领（骨架）

> **用途**：任务创建、就绪判定、CAS 认领、写域与证据校验、完成与重开；任务状态变化产生事件。
> **目标读者**：Lead、tasks owner、所有执行成员。
> **状态**：骨架，未实现。任务生命周期见 [`../../docs/guides/collaboration.md`](../../docs/guides/collaboration.md)。

## 职责

- 任务模型：id、subject、description、class、domain、write_scopes、owner、status、revision；
- 就绪：`blocked_by` 清零才算就绪；
- 认领：域匹配 + 写域不重叠 + CAS（`expected_revision` 冲突则重读）；
- 完成：必须有 evidence（workspace 相对路径）；无产物需 `no_artifact_reason`；
- 重开：记录 `reopen`，计入 G02 返工率。

## 边界

- 不做调度与自动派发（Lead 决策）；
- 不计算指标（只产生事件）；
- 不实现评审流程（归 `src/review/`）；
- 不把「任务板」当消息系统。

## 依赖

- 上游：`src/team/`（写域/成员）、`src/metrics/`（事件）、`src/policy/`（派发策略）；
- 下游：`src/review/`（评审任务）、`src/mechanisms/`（指标与状态消费）。

## 设计取舍

- 状态机显式，所有转换写事件；便于重算 G 指标与审计；
- CAS 用 revision 而非锁，符合多会话并发现实；
- 写域只告警不阻塞（平台限制），由 Lead 派发时保证不重叠。

## 约束

- 任务必须带 task class（五类之一）与 write_scopes；
- 未指派任务需写 `unassigned_reason`，否则拒绝创建；
- 事件追加不改写；任务 id 不复用。
