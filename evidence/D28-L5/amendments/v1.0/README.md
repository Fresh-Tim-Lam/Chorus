# D28-L5 amendment v1.0 — L6 用户点检状态落盘

> **用途**：记录用户对既有 L6 项已多次口头确认通过，并要求停止重复索要已通过状态。
> **目标读者**：用户、Lead、评审员。
> **关联**：[`../../README.md`](../../README.md)、[`../../../AGENTS.md`](../../../AGENTS.md) §4、`../../../todo/decisions.md` D-171。
> **状态**：append-only，written 2026-11-24。

## 职责

- `user-l6.json`：L6 通过状态与边界；
- `amendment.json`：supersedes；
- 本 README：索引。

## 边界

只覆盖用户已口头通过的既有 L6 项；新增或改变用户可见行为时必须重新点检。不覆盖 EXP-003、团队 active 或产品拍板。

## 依赖

用户明确反馈；`AGENTS.md` §4 验收阶梯；`todo/plan.md` A5。

## 设计取舍

口头通过必须落盘，否则状态源长期显示“未开始”，导致反复索要确认。

## 约束

不得把未来新增 UI 也写成已通过；L6 只能由用户确认，Agent 不得代替。
