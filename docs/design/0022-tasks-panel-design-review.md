# 0022 — Tasks 面板设计评审门禁

> **状态**：待 design-lead / visual-designer 评审（未批准；`approval: pending`）
> **日期**：2026-11-24
> **背景**：A1 为让任务执行 CLI 可达，由 Lead 直接在 Workspace 侧栏加了一个 Tasks tab。用户指出样式未受设计管控、交互不可用；该入口没有经过 design-lead / visual-designer 评审，属于治理错误。
> **关联**：[`README.md`](README.md)、[`brand/README.md`](brand/README.md)、[`brand/frontend-system.md`](brand/frontend-system.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-165、`scripts/check-shared-navigation.mjs` NAV8。

## 决策

1. 立即从用户可见 UI 撤回 Tasks tab/panel，保留 HTTP/CLI/shared executor；
2. 重新上线前必须完成本文的设计评审，并满足下列清单；
3. `scripts/check-shared-navigation.mjs` 的 NAV8 在未批准状态下禁止 `data-sidebar-tab="tasks"` 出现；
4. 设计 owner：design-lead 负责交互与文案，visual-designer 负责样式与状态；Lead 不得单独批准。

## 评审清单（重新上线前）

| 项 | 交付物 | 通过标准 |
|---|---|---|
| 信息架构 | 侧栏 tab 或主区页面的位置说明 | 与现有 Activity/Sidebar 所有权一致，不破坏 6 个 Activity |
| 线框 | 空 / loading / 有任务 / 执行中 / 成功 / 失败 6 态 | 每态可读，不靠 toast 承担全部状态 |
| 视觉规范 | 使用 `ui/tokens.css` / controls / panels 的映射表 | 不自造颜色、间距、圆角、按钮样式 |
| 交互规范 | 单任务执行、批量调度、角色选择、刷新、失败重试 | 所有可见按钮都有明确结果与禁用/错误态 |
| 无障碍 | 键盘路径、role/name、focus 顺序 | 可键盘完成刷新/选择/执行 |
| 真机证据 | CDP 截图 + DOM 断言 | design-lead 与 visual-designer 各自留 verdict |
| 文案 | 中文短句、错误文案、空态文案 | 不出现误导性“成功”或空白状态 |

## 后果

- 正面：用户可见 UI 重新回到设计治理内；不会再有用 Lead 临时手搓的控件进入产品。
- 负面：Tasks 入口暂时不可见；CLI/HTTP 仍可用。
- 约束：设计评审完成前，任何 agent 不得把 tab 加回 `index.html`。

## 替代方案

1. 只保留 CLI/HTTP，不做 GUI（当前临时状态）；
2. 新开独立 Operation 页面而非侧栏 tab（需另写 ADR）；
3. 把任务执行并入现有 Command 入口（需 design-lead 裁决）。

## 开放问题

- Tasks 应属于 Workspace 侧栏、独立 Activity，还是 Command 面板的一部分？
- 任务创建是否进入 GUI，还是继续保持 CLI-only？

## 重新上线条件

本文件头部状态改为：

```text
> **状态**：approved（design-lead + visual-designer verdict 链接：...）
```

并含机器可读批准标记（字段 `approval`，值为 `approved`；正式恢复时由 Lead 写入本文件头部）。NAV8 只在读到该标记后放行；当前文件状态为 pending，不含该标记。
