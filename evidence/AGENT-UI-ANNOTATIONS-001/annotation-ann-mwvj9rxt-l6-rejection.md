# ann-mwvj9rxt-126a894a — L6 否决与返工

> **用途**：记录用户对 T-0004 实现的 L6 否决，以及 D-201 返工任务。
> **用户原话**：`不合格，我要的是圆角矩形框按钮点击下拉列表`。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-201。
> **任务**：T-0005，owner `dev-implementer`。

## 职责

替换 `<details>/<summary>` 历史控件，改为显式圆角矩形框按钮；点击按钮展开历史命令下拉列表。

## 边界

旧的 dev-review / design-lead / visual-designer approve 对 T-0004 已实现形态不再有效，不得用于关闭 T-0005 或该批注。

## 依赖

`agent-detail-content.js`、`shell.css`、`tests/unit`、ADR-0024 D-201 修订。

## 设计取舍

用户明确指定控件形态与交互：圆角矩形框按钮 + 点击下拉列表。

## 约束

保持一屏一命令；点击历史行切换当前详情；重新评审；L5/L6 后关闭；Lead 不改产品代码。
