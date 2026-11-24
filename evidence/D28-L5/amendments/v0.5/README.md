# D28-L5 amendment v0.5 — 真实 DSH 确定性批量调度

> **用途**：记录 `chorus task schedule` 在隔离 workspace 中按 writeScopes 路由两个 ready 任务，并由真实 DSH SDK 的 dev-implementer / design-lead 角色执行完成的实测结果。
> **目标读者**：用户、Lead、评审员。
> **关联**：[`../../README.md`](../../README.md)、[`../v0.4/task-run.json`](../v0.4/task-run.json)、D-150、`src/daemon/commands/task-scheduler.ts`。
> **状态**：append-only 补充，written 2026-11-24。

## 职责

- `schedule.json`：两任务批量路由与执行摘要；
- `amendment.json`：源哈希、supersedes、HEAD；
- 本 README：索引。

## 边界

只证明两任务、两角色、真实 SDK、串行批量执行成功；不证明 GUI、并发批量、全角色任务执行或 L6。

## 依赖

冻结 roster、runtime.json provider/model、.env 凭据（仅来源）、隔离 workspace 的 `.chorus/tasks/board.jsonl`。

## 设计取舍

任务提示词限定最多 6 行，避免 1024 max_output_tokens 下 max-tokens 截断；结果仅记状态、sessionId、durationMs 与结果文件 SHA，不复制长正文。

## 约束

append-only；复核按 amendment.json SHA 重算；早期一次误在真实工作区执行的任务板写入已用 `git checkout -- .chorus/tasks/board.jsonl` 回滚并删除临时证据，正式结论以本隔离 workspace 证据为准。
