# D-206 — 命令详情与输入框同层

> **用途**：记录用户新批注与待实施结构约束。
> **用户原话**：`把这个做到和输入框同层，不要再外包`。
> **批注指向**：`article.agent-command`，当前位于 `.agent-command-shell > .agent-command-list` 内。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-206。
> **状态**：registered / 待 T-0008 收口后建返工任务。

## 职责

命令详情节点应与 `form.lead-composer` 同处 `section.agent-session` 层级；去除当前 `.agent-command-shell` / `.agent-command-list` 的额外外包结构。

## 边界

本批注指向命令详情容器层级，不是历史按钮外观。D-204（会话页签作用域）与 D-205（覆盖式下拉浮层）仍独立有效。

## 依赖

`agent-detail-content.js`、`shell.css`、`tests/unit`、ADR-0024 D-206 修订。

## 设计取舍

按用户要求“同层、不再外包”；具体滚动与定位实现需在返工任务中给出，不得用新 wrapper 变相恢复旧结构。

## 约束

T-0008 正在处理会话页签作用域，写域重叠，D-206 实现需排队；Lead 不改产品代码；重新评审、L5/L6 后关闭。
