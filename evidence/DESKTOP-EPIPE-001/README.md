# DESKTOP-EPIPE-001 — Electron 主进程 EPIPE 崩溃登记

> **用途**：登记用户截图中的主进程未捕获异常，先保留事实，不在本证据中实施修复。
> **目标读者**：用户、Lead、dev-implementer、dev-reviewer。
> **关联文档**：[`../../todo/decisions.md`](../../todo/decisions.md) D-197、[`../../src/desktop/main.ts`](../../src/desktop/main.ts)、[`../../src/desktop/app/startup-navigation.ts`](../../src/desktop/app/startup-navigation.ts)。
> **状态**：open / registered，created 2026-11-24。

## 职责

- `incident.json`：原始错误、源码映射、风险与下一步；
- 本 README：索引。

## 边界

本证据只登记，不声称已修复；修复须另建 dev-implementer 任务并经 dev-reviewer 评审。

## 依赖

Electron 主进程 stdout/stderr 管道、`console.log` 调用点、startup navigation diagnostics。

## 设计取舍

先固化用户截图事实与源码映射，避免后续修复时把“崩溃原因”猜成 UI 或 daemon 问题。

## 约束

append-only；不记录用户无关数据；不把修复动作写进本登记。
