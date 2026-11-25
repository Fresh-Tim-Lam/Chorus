# D-219 — 整页签滚动与回复自然铺开

> **用途**：记录用户对 T-0017 结果带的再次否决与新要求。
> **用户原话**：`还是没做到我的要求，我的要求是这整个页签可以上下滚动，agent的回复直接铺开在页面`。
> **批注对象**：窗格级 `div.agent-command-result.is-markdown`。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-219。
> **任务**：T-0021，owner `dev-implementer`。

## 职责

取消结果内容内部 `max-height:160px; overflow:auto` 的有界滚动；让 agent 回复在内容窗格中自然铺开；由整个页签/内容窗格承载上下滚动。

## 边界

D-219 覆盖 D-210/D-214 中关于结果带内部有界滚动的部分；结果可保留窗格根层与会话页签作用域，但不得再用结果框内滚动模拟层级。T-0017 当前形态不合格，不关闭。

## 依赖

`agent-detail-content.js`、`shell.css`、`tests/unit`、ADR-0025、T-0017 证据。

## 设计取舍

按用户原话选择“自然铺开 + 整页签滚动”，不保留局部滚动容器作为折中。

## 约束

保留 Markdown 渲染、data-command-id、历史切换/轮询同步、D-204~D-209 中仍有效约束；重新 dev/design/visual 评审；L5/L6 后关闭；Lead 不改产品代码。
