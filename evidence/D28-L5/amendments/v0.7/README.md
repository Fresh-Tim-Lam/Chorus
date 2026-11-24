# D28-L5 amendment v0.7 — 真实 DSH 有界并发调度

> **用途**：记录 `--concurrency 2` 下两个不同角色、写域不相交的任务在真实 DSH SDK 中并发完成的实测结果。
> **目标读者**：用户、Lead、评审员。
> **关联**：[`../../README.md`](../../README.md)、[`../v0.6/schedule.json`](../v0.6/schedule.json)、D-161。
> **状态**：append-only 补充，written 2026-11-24。

## 职责

- `schedule.json`：并发波次、角色、会话与结果摘要；
- `amendment.json`：源哈希与 supersedes；
- 本 README：索引。

## 边界

只证明两个不同角色、写域不相交任务的并发闭环；不证明大量并发、同角色并发、写域重叠并发安全或 L6。

## 依赖

冻结 roster、runtime.json、`.env`（仅来源）、隔离 workspace 的 `.chorus/tasks/board.jsonl`。

## 设计取舍

默认并发仍为 1；只有显式 `--concurrency 2` 且写域不相交、角色不同才同波。结果按原任务顺序返回。

## 约束

append-only；不得表述为全局并发能力已全面验证；同角色/重叠写域必须排队。
