# ann-mwvo1ryu-622d5565 — D-203 tabs 下方历史栏

> **用途**：记录用户新批注与返工任务。
> **用户原话**：`历史记录下拉列表做在这个栏下方的一个栏`。
> **批注指向**：`agent-detail-tabs`（概览 / 会话 / 文件引用）。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-203。
> **任务**：T-0007，owner `dev-implementer`。

## 职责

把历史记录下拉入口从 Session 内部顶栏移到 Agent 详情页 tabs 下方的独立栏，位于 tabs 与内容区之间。

## 边界

T-0006 的顶栏实现位置被 D-203 覆盖；其评审不能用于关闭本批注。

## 依赖

`agent-detail-content.js`、`shell.css`、`tests/unit`、ADR-0024 D-203 修订。

## 设计取舍

按用户明确位置：tabs 下方独立一栏；保留圆角矩形按钮、点击下拉、历史行切换详情与一屏一命令。

## 约束

重新评审、L5/L6 后关闭；Lead 不改产品代码。
