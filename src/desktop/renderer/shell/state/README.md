# src/desktop/renderer/shell/state/ — UI-30 ShellState 单源状态

> **状态**：UI-30 纯状态层（task-116）；UI-31..33 的视图/侧栏/分屏继续在此扩展；UI-33 收紧 pane/tab/分屏转换。

## 职责

- `shell-state.js`：`createShellState` 与纯 `reduceShellState`；持有 activity/sidebar/workspace/pane/tab/selection/agentContext/fileTree/contextMenu，并在每次转换后维护不变量；
- `tab-id.js`：`agent:<id>` / `architecture:<workspaceId>` / `file:<workspaceId>:<path>` 的构造、旧 UI-25..31 item 规范化与身份比较；
- `actions.js`：全部可 dispatch 的 action creators；
- `selectors.js`：active tab/pane、全局身份、architecture per workspace、file tree workspace、last workspace、分屏能力等派生值；
- `store.js`：唯一 store（getState/subscribe/dispatch）；dispatch 返回 `{status,...}` 结果，视图据此提示 limit/invalid。

## 边界

- 不碰 DOM/网络/localStorage，不持久化 tabs/selection/context（刷新清空）；
- 不实现业务内容（agent detail/file content/architecture 仍由 `content/`、`architecture/` 渲染）；
- 不复制 tab 列表/active/selection/workspace 到 view；允许的局部状态只有滚动、hover、popover 坐标、输入草稿、焦点；
- 不把不同 workspace 的 architecture/file 混成同一 id；不静默淘汰 tab。

## 依赖

- `tab-id.js` 的 canonical id；`shell.js` 创建 store 并注入 `tabs-view`/`agent-list`；
- `shell/state/` 无第三方依赖；测试在 `tests/unit/shell-state.test.ts`。

## 设计取舍

- **单一可变 store + 纯 reducer**：视图每次从 `getState()` 取快照，dispatch 后重新渲染；避免 views 各自维护 tabs/active；
- **全局唯一身份**：agent/file 用 canonical id，architecture 用 `architecture:<workspaceId>` 身份；重复打开只聚焦，不跨 pane 复制；
- **pane 固定 2 个**：split=false 时右 pane 必须空且 activePane=left；关闭右最后一个自动合回左；关闭 active 优先右邻居、否则左邻居；关闭分屏把右 tabs append 回左，总数>10 拒绝且不丢 tabs；
- **split 移动/容量**：仅 !split 且 active tab 存在时可 split；移动 active tab 到右、左 pane active 取邻居；窄窗 splitMove 返回 narrow；
- **agentContext 是粘性上下文**：只有激活 `agent:*` tab 才更新；file/architecture 激活不清空；无 agent tab 时为 null；
- **fileTree 由 selector/reducer 派生**：`agentContext?.workspaceId ?? currentWorkspaceId`，file tree 本身不能写 workspace；
- 旧 `tab-model.js` 保留为 UI-27 纯函数兼容层，运行时 tabs-view 已改走本 store。

## 约束

- 不变量：pane 数 ≤2；tab 全局唯一；architecture 每 workspace 至多一个；agent/file 全局唯一；每 pane ≤10；split=false→activePane=left；无 agent tab→agentContext=null；fileTree.workspaceId 只能按规则派生；
- 新文件源码 ≤300 行；新增测试 ≤400 行；运行 `pnpm check` 的 G1–G9；
- 动作/选择器命名稳定，后续 UI-31..33 只扩展字段/转换，不把状态拆回 view。
