# D28-L5 amendment v0.3 — 真实 DSH 六角色池并发冒烟

> **用途**：在 v0.2 三角色证据上扩展到冻结 roster 的全部六角色，记录真实 DSH SDK 并发只读会话结果。
> **目标读者**：用户、Lead、评审员。
> **关联**：[`../../README.md`](../../README.md)、[`../v0.2/role-pool.json`](../v0.2/role-pool.json)、`src/runtime/pool/`、D-143。
> **状态**：append-only 补充，不修改 v0.1/v0.2；written 2026-11-24。

## 职责

- `role-pool.json`：六角色并发结果；
- `amendment.json`：supersedes/relation 与源脚本 sha；
- 本 README：索引。

## 边界

只证明六角色真实 SDK 会话可并发完成且 read-only；不证明 GUI、任务调度、团队自举或 L6。

## 依赖

角色 id 来自冻结 roster；provider/model 来自 `.chorus/runtime.json`；凭据来自 `.env`（仅记录来源）；临时 workspace/dshHome 在 os.tmpdir，运行后清理。

## 设计取舍

六个短提示并发调用，记录各自独立 sessionId 与 durationMs；不记录正文/密钥，不写真实 `.chorus/runtime/` 角色 session。

## 约束

append-only；复核需按 amendment.json 的 sha256 重算源脚本；不得把本证据表述为 L6 通过或团队自举完成。
