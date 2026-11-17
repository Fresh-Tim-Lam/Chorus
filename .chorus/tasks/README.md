# .chorus/tasks/ — 持久任务板数据

> **用途**：`chorus task` CLI 的持久化任务板（B0-1）；任务创建 / 认领 / 完成的状态在此落盘，跨进程与跨 session 恢复。
> **目标读者**：Lead、执行成员、审计者。
> **关联**：[`../../src/tasks/task-store.ts`](../../src/tasks/task-store.ts)（读写实现）、[`../../src/tasks/board-lock.ts`](../../src/tasks/board-lock.ts)（互斥锁）、[`../../src/cli/task-command.ts`](../../src/cli/task-command.ts)（CLI）、[`../metrics/events.jsonl`](../metrics/events.jsonl)（状态事件流）。

## 职责

- [`board.jsonl`](board.jsonl)：append-only 任务日志，一行一条 `chorus/task-record/v1` 快照记录；
- [`board.lock`](board.lock)：跨进程写互斥锁（内容含 pid/ts/token）；create/claim/complete 在锁内**重读 board** 再校验/写入；
- 回放规则：每个 `task.id` 取最后一条快照，`seq` 仅用于审计；写入方只有 `TaskStore`，人工不手改。

## 边界

- 不存指标口径与机制开关（唯一事实源是 [`../metrics.yaml`](../metrics.yaml)）；
- 不存成员 roster、评审 verdict 与派发记录（分别在 `team/` 与 `.chorus/reviews/`）；
- 不是消息系统，也不是 DSH 任务板的镜像；锁只覆盖单机多进程，不覆盖跨机器。

## 依赖

- 上游：`src/tasks/`（状态机、锁、路径校验）、`src/metrics/`（事件日志）；
- 下游：后续 `chorus report` 的开发任务视图（未实现）。

## 设计取舍

- JSONL 追加 + last-write-wins 快照：不引入数据库依赖，跨进程读取只需重放；
- 写路径用 advisory lock 串行化（F1 修复）：锁内重载，避免 stale 实例覆盖或丢任务；崩溃残留锁 mtime 超阈值自动清理；
- 状态变更同时写 `task.*` 事件到 `../metrics/events.jsonl`，指标可从事件重算；时间戳用真实时间（`Date.now`），与 N1 基准的虚拟时钟隔离。

## 约束

- 只追加、不改写、不删除；遇到坏行 `TaskStore` 显式报错（fail closed），不静默跳过；
- `evidence` 必须是 workspace 相对路径；绝对路径与 `..` 逃逸在 complete 时拒绝并记事件；
- 本目录数据由 CLI 生成；一次性重放 / 评审夹具请放 `artifacts/`，不要混进来。
