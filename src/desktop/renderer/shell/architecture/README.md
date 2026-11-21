# src/desktop/renderer/shell/architecture/ — UI-28/31 Agent family 架构占位

> **状态**：UI-28 P0 占位页 + UI-31 节点详情入口（task-110/117）+ **task-155 移除 architecture-header，canvas/legend/popover 保留**；declared 静态 catalog，真实注册表/数据管道未接入，P1。

## 职责

- `architecture-catalog.js`：全族 8 节点 / 10 边的静态声明（Family → Shared → Workspace → Runtime P1）；
- `architecture-page.js`：固定分层 SVG + 节点卡片、自动适配 pane、当前工作区高亮、节点悬浮【详情】入口；
- 页头标 `source=declared · 示意，未接真实注册表`；无数据时显示“Agent family 目录未接入”。

## 边界

- 不接 `.chorus/workspace.json`/board/dispatch-log 或 0016/Covenant 数据管道（P1）；不伪造 live 状态/绿点/消息/真实架构；
- 不做自由拖拽、Fit/100/缩放等额外操作，不做 edge 点击/节点编辑；
- 不是当前工作区团队 roster；workspace 层只作为当前 workspace 实例高亮。

## 依赖

- `../../render-utils.js` escape；`../state/` 的 `agent:<id>` / `architecture:<ws>` tab 由 tabs-view 提供；
- 浏览器 DOM/SVG；无第三方图库。

## 设计取舍

- 静态声明式 catalog 让 P0 可验收且不误导；节点/边为示例，真实数据 P1 再接；
- 固定坐标布局避免自动布局算法依赖；仅做无按钮的自动适配，避免把占位图扩成图编辑器；
- 节点点击只弹悬浮入口，不直接开 tab；入口按钮才开 tab，且开在当前 active pane，不自动 split；
- shared 节点始终显示，workspace 节点标记 current workspace；runtime 节点明确 `P1 未接入`。

## 约束

- 8 节点/10 边；边类型覆盖 command/delegate/review/result/decision/scope/data；
- 不显示 live 绿色状态、消息或未提供字段；无数据不画假节点；
- Architecture active 时侧栏显示 workspace 列表（不强制收起）；节点 popover 点空白/Esc 关闭；
- 新文件源码 ≤300 行；点击节点不建 tab，只有【详情】入口调用回调；不保留会话入口。
