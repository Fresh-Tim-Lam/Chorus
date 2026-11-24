# src/daemon/http/tasks/ — 任务执行 HTTP 路由

> **用途**：提供 `GET /api/roles`、`POST /api/tasks/:id/run`、`POST /api/tasks/schedule`，把桌面入口接到共享任务执行器。
> **目标读者**：renderer 维护者、Lead、评审员。
> **关联文档**：[`../README.md`](../README.md)、[`../../../../todo/plan.md`](../../../../todo/plan.md) A1、`src/daemon/commands/task-orchestrator.ts`。
> **状态**：已实现最小入口；GUI 不做任务创建。

## 职责

- 校验角色来自冻结 roster、校验 timeout/limit；
- 调用 `runTaskWithRole` / `scheduleReadyTasks`；
- 原样返回执行结果与失败原因。

## 边界

不实现任务状态机、不选择角色策略、不直接写任务板；CLI 与 GUI 共用同一执行器。

## 依赖

`slice-factories`、`task-orchestrator`、`task-scheduler`、`runtime/pool/roles`、`api-http`。

## 设计取舍

放在 `tasks/` 子目录满足 HTTP 根目录文件数棘轮；路由只做参数与响应映射，避免第二套调度语义。

## 约束

draining 期间拒绝写操作；执行失败以 422 返回且任务状态仍可见；不得打印凭据。
