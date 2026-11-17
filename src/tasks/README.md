# src/tasks/ — 任务板与认领（骨架）

> **用途**：任务创建、认领、写域与证据校验、完成；状态变化产生事件；任务状态可跨进程持久。
> **目标读者**：Lead、tasks owner、所有执行成员。
> **状态**：部分实现。B0-1 子集 = `task-store`（JSONL 持久，供 `chorus task` CLI）+ `board-lock`（跨进程互斥）+ `workspace-path`（路径校验）；`task-board` 是 N1 基准的内存态 + 虚拟时钟版本；排期/租约/心跳/双模型收敛仍在后续（B0-3/B3）。

## 职责

- 持久任务模型（`task-store.ts` 的 `StoredTask`）：id、title、acceptance、writeScopes、evidence、status、revision、attempts、ownerId、时间戳；B0-1 未含 class/domain；
- 基准任务模型（`task-board.ts`，N1 内存态）：`TaskDefinition`（id/class/title/evidence/writeScopes/scenario）+ `TaskState`（status/revision/ownerId/attempts），不落盘；
- 认领：`ready` 且无 owner 才可认领；重复/已认领拒绝；写域冲突阻塞未实现；
- 完成：必须有 evidence（workspace 相对路径）；拒绝原因区分 not-owner / already-completed / not-in-progress；
- 重开：`task-board.ts` 有 reopen；持久板 B0-1 未提供，归 B0-1b/B0-3。

## 边界

- 不做调度与自动派发（Lead 决策）；
- 不计算指标（只产生事件）；
- 不实现评审流程（归 `src/review/`）；
- 不把「任务板」当消息系统；持久板不提供租约/心跳（B0-3）。

## 依赖

- 上游：`src/team/`（写域/成员）、`src/metrics/`（事件）、`src/policy/`（派发策略）；
- 下游：`src/review/`（评审任务）、`src/mechanisms/`（指标与状态消费）。

## 设计取舍

- 持久板用 JSONL 追加 + 快照回放；create/claim/complete 在 `.chorus/tasks/board.lock` 锁内**重读 board 再校验/写入**（F1：stale 实例不再 lost-update），seq 仅审计；
- 双模型并存是切片取舍：N1 基准要可复现（内存 + 虚拟时钟），B0-1 要跨进程（文件 + 真实时间）；收敛方向 B3 统一为一个模型（届时 task-board 退化为基准夹具）；
- 写域只告警不阻塞（平台限制），由 Lead 派发时保证不重叠。

## 约束

- B0-1 持久板暂未强制 task class / unassigned_reason（DSH 过渡任务板先行），归属见 `todo/plan.md`；
- 事件追加不改写；任务 id 不复用；锁只覆盖单机多进程，跨机器一致性不在 B0-1；
- 证据路径必须是 workspace 相对路径；绝对路径与 `..` 逃逸拒绝。
