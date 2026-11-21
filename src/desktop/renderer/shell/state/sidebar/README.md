# src/desktop/renderer/shell/state/sidebar/ — UI-57 Activity/Sidebar 所有权

## 职责

- `owner.js`：ActivityId/SidebarOwner 归一化；每 Activity 一份可序列化 `view`（workspace tab、architecture filter/scroll、intent selected/scroll 等）；
- `switchSidebar` 保存旧 Activity view 并加载目标 Activity 自己的 view；`normalizeSidebar` 保证 `sidebar.owner === activity`；
- 不渲染、不发 action；仅纯状态。

## 边界

- 不包含 Activity→MainState 触发（Activity 不触发页面）；不决定 Contract surface（由 ShellState 的 surface/previous 负责）；
- 不改产品 Page/状态机；P0 view 只内存，不跨重启。

## 依赖

ShellState reducer（调用方）、旧 legacy `sidebar.tab` 兼容字段；无 DOM/API/存储依赖。

## 设计取舍

- 保留 `sidebar.tab` 作为 workspace 兼容镜像，同时维护 `view`/`views` 满足 v0.9 每 Activity 独立 view；
- IC 的 `view` 只保留契约列表选中项/滚动占位，不做新建入口；具体列表由 IC 侧栏渲染层消费。

## 约束

- 新文件 ≤300 行；纯函数；不串台、不把上一 Activity view 带入目标 Activity；不伪造契约/模型数据。
