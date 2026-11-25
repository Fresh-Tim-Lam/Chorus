# DESKTOP-IME-001 — Windows 中文输入失效登记

> **用途**：登记用户确认的 Windows 中文输入问题：批注板输入框与 Agent 会话输入框无法输入中文。
> **目标读者**：用户、Lead、dev-implementer、dev-reviewer。
> **关联文档**：[`../../todo/decisions.md`](../../todo/decisions.md) D-198、[`../../src/desktop/renderer/ui/dev-annotator-template.js`](../../src/desktop/renderer/ui/dev-annotator-template.js)、[`../../src/desktop/renderer/shell/content/agent-detail-content.js`](../../src/desktop/renderer/shell/content/agent-detail-content.js)。
> **状态**：open / registered；T-0003 运行时复现 BLOCKED、静态与环境事实 PARTIAL（2026-11-25 dev-implementer 首轮），任务未关闭。

## 职责

- `report.json`：用户已确认事实、初查结果、诊断清单与边界（D-198 登记快照，未改写）；
- `findings.md`：dev-implementer 首轮诊断结论、精确 selector、环境事实、阻塞原因、缺失证据与真机复现协议；
- `ime-probe.js`：opt-in 控制台探针（非产品代码、非修复）；仅在调用 `__imeProbe.start()` 后采集 composition / beforeinput / input / isComposing 与 DOM 重建事件；
- 本 README：索引。

## 边界

本证据只登记和限定诊断范围，不声称已证明根因；外部 Chromium IME 报告只作为假设来源。

## 依赖

Windows IME、Electron 44.7.0 / Chromium 152（后者为 D-198 登记值，未独立复验）、批注板 shadow textarea、Agent 会话 composer textarea；真机复现另需 Microsoft Edge（已装）与 Google Chrome（本机未装）。

## 设计取舍

先按真机可证诊断收集输入框、输入法、首次 composition、事件日志与 Chrome/Edge 对照，再决定是否修。首轮只交付 opt-in 探针与静态事实，不改产品代码、不提未经证明的修复。

## 约束

L5 真机复现 + L6 用户点检不可由单测替代；不把静态代码检查写成根因证明；探针输出含用户键入文本，按敏感数据留存。
