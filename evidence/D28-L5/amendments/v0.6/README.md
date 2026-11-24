# D28-L5 amendment v0.6 — 真实 DSH 六角色调度全覆盖

> **用途**：记录 6 个 ready 任务通过冻结 roster 的显式角色 / writeScopes 路由，在真实 DSH SDK 下全部 completed 的实测结果。
> **目标读者**：用户、Lead、评审员。
> **关联**：[`../../README.md`](../../README.md)、[`../v0.5/schedule.json`](../v0.5/schedule.json)、D-157/D-158、`src/cli/task/create.ts`。
> **状态**：append-only 补充，written 2026-11-24。

## 职责

- `schedule.json`：六角色任务路由、会话、重试与结果摘要；
- `amendment.json`：源哈希与 supersedes；
- 本 README：索引。

## 边界

只证明六个短提示只读任务在隔离 workspace 中完成；不证明 GUI、团队自举、并发批量或 L6。

## 依赖

冻结 roster、runtime.json provider/model、`.env` 凭据（仅来源）；任务板位于临时 workspace，不写真实 `.chorus/tasks/board.jsonl`。

## 设计取舍

显式 `assigneeRole` 用 CLI 新参数创建；其余按 writeScopes 路由。max-tokens 空输出做一次短提示重试（D-158），重试标记保留在结果中，不隐藏首次失败。

## 约束

append-only；复核按 amendment.json 的 sha256 重算源；不得把本证据表述为团队自举或用户 L6 完成。
