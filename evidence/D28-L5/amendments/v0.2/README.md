# D28-L5 amendment v0.2 — 真实 DSH 三角色池并发冒烟

> **用途**：在 v0.1 单会话 resume 证据之上，补充真实 DSH SDK 通过冻结 roster 的角色池并发启动 lead / dev-implementer / dev-reviewer 三个只读会话的实测结果。
> **目标读者**：用户、Lead、评审员。
> **关联**：[`../../README.md`](../../README.md)、[`../../result.json`](../../result.json)、`src/runtime/pool/`、D-143。
> **状态**：append-only 补充，不修改 v0.1；written 2026-11-24。

## 职责

- `role-pool.json`：三角色并发结果；
- `amendment.json`：supersedes/relation 与源脚本 sha；
- 本 README：索引。

## 边界

只证明三角色真实 SDK 会话可并发完成且 read-only；不证明六角色全量、Electron GUI、任务调度或 L6。

## 依赖

provider/model 来自 `.chorus/runtime.json`；凭据来自 `.env`，仅记录来源；临时 workspace 与 dshHome 在 os.tmpdir，运行后清理。

## 设计取舍

用三个短提示并行调用，记录独立 sessionId 与 durationMs；不记录正文/密钥，不写真实 `.chorus/runtime/` 角色 session。

## 约束

append-only；复核需按 amendment.json 的 sha256 重算源脚本；不得把本证据表述为团队自举完成。
