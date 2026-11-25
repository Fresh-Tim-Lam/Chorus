# D-210 设计解读短注 — 结果消息上提一层

> **用途**：为 D-210 批注的设计解读留痕，指向 ADR 0025。
> **用户原话**：`把这一段消息也解放出来到上一层ui结构`（`ann-mwvud58z-288d417a`，指向 `div.agent-command-result.is-markdown`，2026-11-25 16:08）。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-210；**设计**：[`../../docs/design/0025-agent-result-layer.md`](../../docs/design/0025-agent-result-layer.md)。

## 职责

把方向性原话解释成唯一可执行目标：`div.agent-command-result` 从 `section.agent-session` 的直接子节点**上提一层**，成为 `section.content-pane.agent-detail-content`（`data-testid="agent-detail"`）的直接子节点，作为窗格级「当前结果」带；`form.lead-composer` 与其它详情节点位置不变。

## 边界

只设计、不实现；未改产品代码 / CSS / 测试 / todo / 任务状态。D-209 已把结果放到会话区内与输入框同层，D-210 否定该归属；不得用 CSS 伪层级或新增 wrapper 蒙混。

## 设计取舍

推荐结果带位于详情头部（tabs + 历史栏）之后、面板之前，保留 `data-command-id` 与 `data-agent-command-part`、Markdown 渲染与有界滚动；跨页签常驻为推荐值，精确次序与跨页签可见性列为开放问题，须 L6 确认。

## 依赖

`/api/commands`、`renderMarkdownInto()`、`agent-detail-content.js` / `shell.css`、ADR-0024 与 D-194/D-204/D-205/D-206/D-208/D-209 既有约束。

## 约束

实现须重新 dev/design/visual 评审，L5 真实 GUI + L6 用户点检后由 Lead 关闭批注；本注 append-only，不覆盖已登记的四条批注原话。
