# DESKTOP-IME-001 — Windows 中文输入失效登记

> **用途**：登记用户确认的 Windows 中文输入问题：批注板输入框与 Agent 会话输入框无法输入中文。
> **目标读者**：用户、Lead、dev-implementer、dev-reviewer。
> **关联文档**：[`../../todo/decisions.md`](../../todo/decisions.md) D-198、[`../../src/desktop/renderer/ui/dev-annotator-template.js`](../../src/desktop/renderer/ui/dev-annotator-template.js)、[`../../src/desktop/renderer/shell/content/agent-detail-content.js`](../../src/desktop/renderer/shell/content/agent-detail-content.js)。
> **状态**：open / registered，created 2026-11-25。

## 职责

- `report.json`：用户已确认事实、初查结果、诊断清单与边界；
- 本 README：索引。

## 边界

本证据只登记和限定诊断范围，不声称已证明根因；外部 Chromium IME 报告只作为假设来源。

## 依赖

Windows IME、Electron 44 / Chromium 152、批注板 shadow textarea、Agent 会话 composer textarea。

## 设计取舍

先按真机可证诊断收集输入框、输入法、首次 composition、事件日志与 Chrome/Edge 对照，再决定是否修。

## 约束

L5 真机复现 + L6 用户点检不可由单测替代；不把静态代码检查写成根因证明。
