# ann-mwvj9rxt-126a894a — 历史列表置顶与下拉按钮

> **用途**：登记用户新批注与执行任务。
> **批注原话**：`这个列表做到这个区域的顶部，一个按钮下拉`。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-199。
> **设计更新**：[`../../docs/design/0024-agent-session-detail.md`](../../docs/design/0024-agent-session-detail.md)。
> **任务**：T-0004，owner `dev-implementer`。

## 职责

历史命令列表应位于 `agent-command-list` 区域顶部，默认收起，由一个按钮展开。

## 边界

点击历史行仍切换当前命令详情；一屏一命令语义不变；用户可见 UI 仍需设计门禁。

## 依赖

`agent-detail-content.js`、`shell.css`、D-196 已实现的一屏一命令结构。

## 设计取舍

用户明确指定“顶部 + 一个按钮下拉”，不另造复杂导航。

## 约束

不扩大写域；dev-reviewer 验收后关闭；未实现前批注保持 open。
