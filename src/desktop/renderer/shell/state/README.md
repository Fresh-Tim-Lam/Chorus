# src/desktop/renderer/shell/state/ — UI-124 ShellState（UI-40 薄适配）

> **状态**：UI-30 纯状态层（task-116）；UI-31..34 扩展 activity/sidebar/三视图/旧规则退场；UI-35 改为 region A/B；task-124 region 为单一类型浏览器；**task-129 起维护 `mainState`；task-132 UI-43 起真实 UI 启动即 `page/enable`，页面动作经 `bridge/` 走 MainState authoritative，`regions/activeRegion` 仅作 DOM 派生视图；未 enable 的旧单测保持旧语义；task-154 UI-57 起 `uiV09` 模式维护 Activity/Sidebar ownership（owner==activity、每 Activity view、Contract previous 恢复/A6）**。

## 职责

- `shell-state.js`：`createShellState` 与纯 `reduceShellState`；持有 activity/sidebar/workspace/regions/activeRegion/selection/agentContext/fileTree/contextMenu，并在每次转换后维护不变量；**region 是单一类型浏览器**（`type: architecture|agent|file|null`），同 region tabs 必须同 kind；UI-40 起 `mainState` 由 [`../main-state/index.js`](../main-state/index.js) 的 `mainStateFromLegacy` 派生（只读镜像，不参与现有 UI）；
- `tab-id.js`：`agent:<id>` / `architecture:<workspaceId>` / `file:<workspaceId>:<path>` 的构造、旧 UI-25..31 item 规范化与身份比较；
- `actions.js`：全部可 dispatch 的 action creators（openView/activateTab/close*/navigateView/focusRegion/mergeRegions）；
- `surface`：UI-47 外层 `pages | contract`；contract 占满主区并保存 `returnTo` MainState，页面导航 action 自动先回 pages（A6）；
- `selectors.js`：region/activeTabFor/activeTab/visibleTabs/tabForIdentity/architectureViewFor/file tree/last workspace/canCreateRegion/canMergeRegions；UI-44 起 authoritative state 无 `activeRegion` 顶层，`activeRegion(state)` 从 `MainState.activeSide` 派生；UI-47 v0.7 文件树 workspace 只跟 active Agent，离开 Agent 即回 current；
- `store.js`：唯一 store（getState/subscribe/dispatch）；dispatch 返回 `{status,...}` 结果，视图据此提示 limit/invalid。
- [`bridge/README.md`](bridge/README.md)：UI-43 旧 action ↔ MainState/Trigger/Lifecycle 桥；`page/enable` 后旧 UI 页面动作改由 MainState authoritative，`regions` 只是 MainState 的 DOM 派生视图。
- [`sidebar/README.md`](sidebar/README.md)：UI-57 v0.9 Activity/Sidebar 所有权（每 Activity 独立 view、owner==activity、切换保存/恢复）。

## 边界

- 不碰 DOM/网络/localStorage，不持久化 regions/tabs/selection/context（刷新清空）；
- 不实现业务内容（agent detail+session/file content/architecture 仍由 `content/`、`architecture/` 渲染）；
- 不复制 tab 列表/active/activeRegion/selection/workspace 到 view；允许的局部状态只有滚动、hover、popover 坐标、输入草稿、焦点；
- 不把不同 workspace 的 architecture/file 混成同一 id；不静默淘汰 tab。

## 依赖

- `tab-id.js` 的 canonical id；`shell.js` 创建 store 并注入 `tabs-view`/`agent-list`；
- `shell/state/` 无第三方依赖；测试在 `tests/unit/shell-state.test.ts`。

## 设计取舍

> 以下 region/openInRegion 语义仅适用于 **未启用 page mode 的 legacy reducer/单测**；真实 UI 启动即 authoritative，页面动作全部由 MainState/Trigger 决定。

- **单一可变 store + 纯 reducer**：视图每次从 `getState()` 取快照，dispatch 后重新渲染；避免 views 各自维护 tabs/active；
- **per-region 身份**：agent/file 用 canonical id，architecture 用 `architecture:<workspaceId>`；**同 region 唯一、跨 region 可重复**；打开/聚焦只在目标 region 查找；
- **legacy region A/B**：仅在非 authoritative 旧测试模式；真实 UI 无 `activeRegion` 顶层，`regions` 由 MainState 派生；
- **legacy 单一类型**：旧 `openInRegion` 的异 kind 替换只保留为 backstop；真实 UI 的 type 替换走 Trigger 的 source/target 保护；
- **视图内导航**：`region/navigate` 从 sourceRegion 到另一 region；只有 A 时创建 B；目标已有聚焦；目标满 10 返回 limit 且状态不变；源 region active 保留；<900px 返回 degraded 并在 source region 开启/替换；
- **非上下文入口**：`view/open` 只写 activeRegion，异 kind 整区替换；
- **merge**：同 type 把 B tabs append 回 A，B active 成为 A active；异 type 按 activeRegion 保留一侧（activeRegion=B 时 B 替换 A，否则丢弃 B），返回 replaced；同 type 总数>10 返回 limit 且保留 B；
- **关闭**：关闭 active 取右邻居再左邻居；关闭 B 最后自动折叠；关闭 A 最后 activeRegion 切 B；
- **agentContext 是粘性上下文**：只有激活 `agent:*` tab 才更新；file/architecture 激活不清空；无 agent tab 时为 null；关闭 agent 后从两个 region 仍开的 agent 恢复；
- **fileTree 由 selector/reducer 派生**：`agentContext?.workspaceId ?? currentWorkspaceId`，file tree 本身不能写 workspace；
- 旧 `tab-model.js` 保留为 UI-27 纯函数兼容层，运行时 tabs-view 已改走本 store。

## 约束

- 不变量：region 1–2 且 A 必有；B 空折叠；**每 region 单一 kind，tabs 全部等于 region.type**；同 region tab id 唯一、跨 region 可重复；architecture 每 region 每 ws 至多一个；每 region ≤10；activeTabId 属于 region；activeRegion 指向存在 region；无全局 split/activePane/splitMove；无 agent tab→agentContext=null；fileTree.workspaceId 只能按规则派生；
- 新文件源码 ≤300 行；新增测试 ≤400 行；运行 `pnpm check` 的 G1–G9；
- 动作/选择器命名稳定；UI-36+ 只扩展导航/视图，不把状态拆回 view。
