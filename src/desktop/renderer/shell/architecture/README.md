# src/desktop/renderer/shell/architecture/ — UI-28 Agent family 架构占位

> **状态**：UI-28 P0 占位页（task-110）；declared 静态 catalog，真实注册表/数据管道未接入，P1。

## 职责

- `architecture-catalog.js`：全族 8 节点 / 10 边的静态声明（Family → Shared → Workspace → Runtime P1）；
- `architecture-page.js`：固定分层 SVG + 节点卡片、Fit/100%、当前工作区高亮、节点点击打开 `agent:<id>` 详情钩子；
- 页头标 `source=declared · 示意，未接真实注册表`；无数据时显示“Agent family 目录未接入”。

## 边界

- 不接 `.chorus/workspace.json`/board/dispatch-log 或 0016/Covenant 数据管道（P1）；不伪造 live 状态/绿点/消息/真实架构；
- 不做自由拖拽、缩放动画、节点编辑；P0 固定布局 + Fit/100%；
- 不是当前工作区团队 roster；workspace 层只作为当前 workspace 实例高亮。

## 依赖

- `../../render-utils.js` escape；`../tab-model.js` 的 `agent:<id>` tab 由 tabs-view 提供；
- 浏览器 DOM/SVG；无第三方图库。

## 设计取舍

- 静态声明式 catalog 让 P0 可验收且不误导；节点/边为示例，真实数据 P1 再接；
- 固定坐标布局避免自动布局算法依赖；Fit 只做整体 transform，100% 可滚动查看；
- Fit 默认按 pane 尺寸适配，并在分屏/侧栏/窗口尺寸变化时重算；scaled wrapper 控制滚动尺寸，避免横向溢出；
- shared 节点始终显示，workspace 节点标记 current workspace；runtime 节点明确 `P1 未接入`。

## 约束

- 8 节点/10 边；边类型覆盖 command/delegate/review/result/decision/scope/data；
- 不显示 live 绿色状态、消息或未提供字段；无数据不画假节点；
- Architecture active/节点详情期间侧栏保持 collapsed；只有 Workspace 入口展开侧栏；
- 新文件源码 ≤300 行；点击只调用 `onOpenAgent({kind:'agent', id:'agent:<id>'})`，不自行建 tab。
