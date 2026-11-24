# D28-L5 amendment v0.9 — 运行时收尾正式证据

> **用途**：记录运行时收尾 R1–R4 的实现、真实验证与门禁状态。
> **目标读者**：用户、Lead、评审员。
> **关联**：[`../../README.md`](../../README.md)、[`../../../todo/plan.md`](../../../todo/plan.md) 运行时收尾计划、D-167/D-168/D-169/D-170。
> **状态**：append-only，written 2026-11-24。

## 职责

- `runtime-closure.json`：R1–R4 产物哈希、真实验证与边界；
- `amendment.json`：supersedes 与源哈希；
- 本 README：索引。

## 边界

只证明运行时收尾中已完成的四项；不证明用户 L6、团队 active、EXP-003 或未来新增 SDB 清零。

## 依赖

`pnpm test` / `check` / `build`、真实 stale daemon 升级输出、一键重启旧壳停止验证。

## 设计取舍

R4 中 A4/A5 明确 skipped，不把“无远端/未实现机器检查”写成已通过；状态源对齐优先于表面全绿。

## 约束

append-only；哈希可复核；不得把本证据表述为整个项目完工。
