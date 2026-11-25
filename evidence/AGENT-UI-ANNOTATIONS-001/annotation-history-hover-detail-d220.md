# D-220 — 历史下拉项 hover 详情

> **用途**：记录用户新批注与返工任务。
> **用户原话**：`要求下拉后在选项悬停能够看到悬浮小窗显示各种详细的信息（具体看类的设计……）`。
> **对象**：历史下拉按钮/选项（`agent-command-history-button`）。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-220。
> **任务**：T-0023，owner `dev-implementer`。

## 职责

历史下拉打开后，鼠标悬停某个历史选项应弹出只读详情悬浮小窗，显示该命令可证字段。

## 边界

数据只能来自现有 `CommandRecord` / `CommandResult`：id、status、时间、actor、命令文本摘要、结果摘要、错误类别等。不得伪造模型思考链、工具调用或未记录状态。

## 依赖

`agent-detail-content.js`、`shell.css`、`tests/unit`、现有 `/api/commands` 数据模型。

## 设计取舍

用户把内部实现留给我们决定，但明确要求“hover 小窗 + 详细信息”；实现前必须在证据里列出字段映射。

## 约束

保留 D-204~D-219 中仍有效约束；重新 dev/design/visual 评审；L5/L6 后关闭；Lead 不改产品代码。
