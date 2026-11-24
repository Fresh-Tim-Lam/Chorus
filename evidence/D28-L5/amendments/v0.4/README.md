# D28-L5 amendment v0.4 — 真实 DSH 显式角色任务执行

> **用途**：记录 `chorus task run` 在隔离 workspace 中把任务板任务交给 dev-implementer 角色，由真实 DSH SDK 执行并把任务完成到 completed 的实测结果。
> **目标读者**：用户、Lead、评审员。
> **关联**：[`../../README.md`](../../README.md)、[`../v0.3/role-pool.json`](../v0.3/role-pool.json)、D-149、`src/cli/task/run.ts`。
> **状态**：append-only 补充，written 2026-11-24。

## 职责

- `task-run.json`：CLI → 角色 runtime → task completed 的实测摘要；
- `amendment.json`：源哈希与 supersedes；
- 本 README：索引。

## 边界

只证明一个显式角色任务在真实 DSH 下完成；不证明 UI、自动选人、并发任务调度或 L6。

## 依赖

临时 workspace 含冻结 roster/manifest、runtime.json 与 .env（不外泄）；执行证据写入临时 workspace 的 artifacts/runtime-tasks/。

## 设计取舍

命令行输出 JSON 可直接机器核对；正式证据只保留状态、sessionId、durationMs、结果 SHA，不复制长正文。

## 约束

append-only；不得把本证据表述为“团队自举完成”或“L6 已通过”。 FIPS/合规敏感场景不得把 .env 复制进临时目录。
