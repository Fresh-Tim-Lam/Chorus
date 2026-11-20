# src/desktop/renderer/shell/state/bridge/ — UI-43 旧 UI ↔ MainState 桥

> **状态**：UI-43（task-132）纯桥层；现有 UI 仍 dispatch 旧 action 名，shell 启动后进入 `mainStateAuthoritative`，由本桥把旧动作路由到 UI-41 Trigger Engine / UI-42 Lifecycle / UI-40 MainState。无 DOM/API。

## 职责

- `page-actions.js`：`reducePageAction(state, action)`：
  - `page/enable`：启用 authoritative 模式并保留当前 MainState；
  - `view/open`、`region/navigate` → `applyTrigger`（sidebar-to-page / architecture-to-agent / agent-to-file）；source 由 MainState active Page 决定，source 永不替换；
  - `view/activate`、`view/close`、`view/close-others`、`view/close-right-tabs`、`region/focus`、`region/merge` → MainState tabs/activeSide/关闭/窄窗收敛；
  - `page/trigger`、`page/advance`、`page/mark-restore`、`page/finish-restore`、`page/update-scene`、`page/collapse`：Trigger/Lifecycle/场景桥接；
  - 返回 `{state,result}` 给 ShellState reducer；state 仍是旧 UI 读取的 `regions/activeRegion` 派生视图。
- ShellState authoritative normalize 分支用 `legacyFromMainState` 派生 DOM 视图；旧 UI 不需要重写 tabs-view 数据读取。
- scene archive 保存在 ShellState 内存 `sceneArchive`，不持久化。

## 边界

- 只做旧 action 到 MainState 的适配；真正页面语义在 MainState/Trigger/Lifecycle，不在 bridge 重复实现。
- Activity/sidebar/selection 等非页面 action 不拦截；Activity 只由旧 reducer 改 sidebar activity，绝不触发页面。
- 不把 API 响应/HTML/DOM/文件内容/命令结果写入 scene；bridge 只调 `setScene`/`savePageScene`。
- 不改变 MainState 顶层 union；不新增后端、不写 localStorage、不迁移 UI 组件。
- 旧 state 非 authoritative 时 bridge 返回 null，保持旧单测/旧路径兼容。

## 依赖

- `../../main-state/index.js`：Trigger Engine、Lifecycle、Page/Scene/legacy adapter；
- `../shell-state.js` 调用 `reducePageAction` 并 normalize；bridge 不反向 import shell-state，避免循环；
- 测试：`tests/unit/main-state-bridge.test.ts`；运行验证：Electron UI-43 全场景。

## 设计取舍

- 用旧 action 名做兼容入口，避免一次性重写 tabs-view/agent-list/file-tree；authoritative 开关由 shell 启动时显式打开，未打开时保持 UI-40 前的行为。
- `regions/activeRegion` 仅作为 DOM 派生视图，真正的 activeSide 在 MainState；旧 `activeRegion` 不再决定页面替换语义。
- 关闭目标页前保存 scene；replacement 前 Trigger Engine 保存目标 scene；restore Page 以 `restoring` 进入 UI 骨架，由 content 的 ready/error 回调 finishRestore。
- 窄窗：Single 异类型 → narrow；Dual 缩窄 → collapse 到 active Page 并保存另一侧 scene。

## 约束

- 新文件源码 ≤300 行；文件夹 README 五段语料；不修改 MainState 字段。
- authoritative 模式下旧 `view/region` 页面动作必须由 bridge 处理，否则回落旧 activeRegion 路径（禁止）。
- `applyTrigger` 未知意图/非法 payload 必须 no-op；Activity 必须 no-op sidebarOnly。
- scene 只能通过 scene API 保存/恢复；失败/超时不渲染旧数据。
