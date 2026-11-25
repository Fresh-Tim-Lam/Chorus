# D-213 设计解读短注 — Agent 概览先显示可调用 Tools

> **用途**：为 D-213 批注的设计解读留痕，指向 ADR 0027。
> **用户原话**：`增加一个显示，显示这个agent在chorus能够调用的所有tools、使用的所有协议啊这些，我不清楚，我感觉有点乱，暂时先只显示tools，然后我们后面尝试显示最小的一个含协议的测试团队架构，看看效果`（`ann-mwvum7bs-91805632`，指向 `agent-detail-content`，2026-11-25 16:15）。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-213；**设计**：[`../../docs/design/0027-agent-tools-display.md`](../../docs/design/0027-agent-tools-display.md)。

## 职责

把方向性原话拆成两期：本期只在 Agent 概览显示「该 Agent 声明的可调用 tools」（名称 + 数量），四态语义为有工具 / 明确无 / unknown / 失败-加载；含协议的最小测试团队架构另立 ADR、后置实现。

## 边界

只设计、不实现；未改产品代码 / CSS / 测试 / 其它 ADR / todo / 任务状态 / 索引。不展示协议、协议类型、团队架构图或工具调用过程；不复用 D-212 未澄清的边；`unknown ≠ none`、`failure ≠ empty`，不伪造 tools。

## 设计取舍

数据源固定为 declared 只读接口 `tools?: string[]`（当前仓库无 tools 数据源，权威源归属为开放问题 Q1）；位置在概览 `.detail-fields` 之后、`.detail-edges` 之前，不新增顶层页签；超阈值折叠、复用既有 chip/subhead 样式以避免「有点乱」。弃选：runtime 事件反推、源码/MCP 自动抓取、新增 API。

## 依赖

`buildAgentDetail()` / `agent-catalog.js` / `architecture-catalog.js` 的 declared 合并路径；`agent-detail-content.js` 概览面板与 `shell.css` 既有样式；design-lead + visual-designer 双评审与 L5/L6 点检；D-212/D-213 决策登记。

## 约束

本注 append-only，不覆盖 `user-annotations-2026-11-25-1608.md` 已登记原话；P2 协议团队架构不得以顺手方式并入 P1；Q1 未拍板前所有 Agent 显示 `unknown`，不猜写；实现前后均须重新评审，L5/L6 通过后才由 Lead 关闭批注。
