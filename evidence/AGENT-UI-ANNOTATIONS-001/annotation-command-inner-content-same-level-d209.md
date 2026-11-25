# D-209 — 命令详情内部内容与输入框同层

> **用途**：记录用户新批注与返工任务。
> **用户原话**：`我希望这个内部的内容改到和输入框同层`。
> **批注指向**：`article.agent-command` / `data-testid=agent-command-detail`。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-209。
> **任务**：T-0011，owner `dev-implementer`。

## 职责

取消 article.agent-command 包装，把命令详情的可见内容节点直接放在 section.agent-session 下，与 form.lead-composer 同级。

## 边界

D-206 只做到 article 与 composer 同层；用户现在要求 article 内部内容也同层，说明包装节点本身不合格。T-0010 验收不覆盖本条。

## 依赖

`agent-detail-content.js`、`shell.css`、`tests/unit`、ADR-0024 D-209。

## 设计取舍

按用户明确要求“内部内容同层、不要包装节点”；Markdown 渲染、过程时间线、点击切换必须保留。

## 约束

保留 D-204~D-208 中仍有效约束；重新 dev/design/visual 评审；L5/L6 后关闭；Lead 不改产品代码。
