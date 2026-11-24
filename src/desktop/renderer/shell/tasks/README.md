# shell/tasks/ — 最小任务执行入口

> **用途**：Workspace 侧栏 Tasks tab，让用户能刷新任务、选角色执行单个 ready 任务或批量调度 ready 任务。
> **目标读者**：用户、Lead、renderer 维护者。
> **关联文档**：[`../README.md`](../README.md)、[`../../../../todo/plan.md`](../../../../todo/plan.md) A1、`src/daemon/http/task-execution-routes.ts`。
> **状态**：已实现但**未挂载**（D-165）；用户可见入口已撤回，等待 `docs/design/0022-tasks-panel-design-review.md` 的设计评审通过后再恢复。

## 职责

- 列出任务与冻结 roster 角色；
- 调用共享 HTTP `runTask` / `scheduleTasks`；
- 把成功/失败如实显示在状态行。

## 边界

不实现任务状态机、不选择角色策略、不直接访问任务板文件或 daemon 内部；CLI 与 daemon 共享执行器仍是唯一权威。

## 依赖

`api.js`（getTasks/getRoles/runTask/scheduleTasks）、`render-utils.js`、daemon task execution routes。

## 设计取舍

放在侧栏 tab 而不是新增 Activity，避免改动 6 个 Activity 的既有语义与启动自检；只露出一个可执行任务列表，足够完成 A1 验收。

## 约束

所有网络调用必须经 `api.js`；任何失败必须可见，不得静默清空列表或伪造完成。
