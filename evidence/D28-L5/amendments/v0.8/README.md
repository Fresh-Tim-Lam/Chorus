# D28-L5 amendment v0.8 — 自主计划 A1–A3 集成证据

> **用途**：记录 2026-11-24 自主推进计划 A1（GUI 任务执行入口）、A2（有界并发调度）、A3（非 renderer SDB 首批收口）的代码、门禁与检查证据。
> **目标读者**：用户、Lead、评审员。
> **关联**：[`../../README.md`](../../README.md)、[`../../../todo/plan.md`](../../../todo/plan.md) A1–A3、D-160/D-161/D-162。
> **状态**：append-only，written 2026-11-24。

## 职责

- `integration.json`：A1–A3 产物哈希与门禁结果；
- `amendment.json`：supersedes 与源哈希；
- 本 README：索引。

## 边界

只证明计划中 A1–A3 的开发与机器门禁；不证明 L6、用户拍板项或全部未来 SDB 已清零。

## 依赖

`pnpm test`、`pnpm check`、`pnpm build`、`check-shared-navigation.mjs --selftest`；真实 DSH 证据见 v0.6/v0.7。

## 设计取舍

A1 只做最小侧栏入口，A2 保持默认串行，A3 只收口已发现的装配/校验重复；不为了“看起来完整”扩大范围。

## 约束

append-only；证据中的哈希可复核；不得把该证据表述为整个长任务完成。
