# src/desktop/renderer/shell/ — UI-25/34 最小壳、左栏、动态页签与内容

> **状态**：UI-25 壳 + UI-26 Agent/Files 左栏 + UI-27 动态 tabs/双 pane + UI-28 架构占位 + UI-29 旧页面退场 + UI-30 tab 内容 + UI-30 ShellState 单源状态 + UI-31 三视图/workspace 绑定 + UI-32 Activity/双模式左栏 + **UI-33 pane/tab/分屏状态机** + **UI-34 旧规则退场/最终验收**（task-107..120）；旧 7 nav/固定页面不挂载，旧代码保留但不加载（P1 再处理）。

## 职责

- `shell.js`：activity bar 两入口（显式状态，不随 tab 自动变）、Workspace / Architecture 双模式侧栏、手动折叠、hash 重定向、ShellState store 注入与单实例；Architecture 侧栏为 P0 工作区列表（仅当前 Chorus 占位），点条目才开/聚焦 `architecture:<ws>`；workspace 列表支持 active/aria/键盘移动；
- `shell.css`：最小壳/左栏/工作区列表/双 pane/tabs 布局（48px activity bar、240–320 侧栏、34px tab 条、横向滚动）+ 右键菜单/节点 popover；
- `agent-catalog.js`：P0 declared Agent family 静态 catalog（shared/workspace 两组，不接 `/api/team`、不伪造 live 状态）；
- `agent-list.js`：Agent 左栏列表（组折叠、选中/键盘、loading/empty/error/retry；selection 从 ShellState getter/action 读写；点击开 `agent:<id>` 详情）；
- `tab-model.js`：UI-27 纯页签兼容层（保留给旧单测；运行时由 [`state/README.md`](state/README.md) 的 ShellState 接管）；
- `tabs-view.js`：tab 条/内容 DOM、关闭/中键/键盘/空态、右键菜单动作、UI-30 内容缓存（pane:tab）；只读 store/发 action，不存 tabs；分屏移动 active tab、合并/容量、窄窗 resize；
- `tab-context-menu.js`：UI-33 页签右键菜单（在右侧分栏=移动 active tab/关闭右侧分栏=合并≤10/关闭/关闭其他/关闭右侧页签；窄窗禁用+tooltip；Esc/外部/键盘关闭）；
- [`state/README.md`](state/README.md)：UI-30 ShellState 单源状态机（activity/sidebar/pane/tab/selection/agentContext/fileTree/contextMenu + selectors/actions/store）；
- [`architecture/README.md`](architecture/README.md)：UI-28/31 架构占位（declared 8 节点/10 边、固定分层自动适配、节点 popover 仅【详情】，无 Fit/缩放）；
- [`content/README.md`](content/README.md)：UI-30/31 tab 只读内容（File / Agent detail；简单缓存不重复请求）；
- Files 页复用 [`../ui/files-tree.js`](../ui/files-tree.js) 的现有树/API，不复制到主区。

## 边界

- 不实现真实架构数据管道/实时状态（UI-28 P0 用 declared 静态占位；P1 再接）；File 只读；P0 无 conversation view，Agent 详情替代；
- UI-27 tabs/双 pane 的 split 操作走 UI-31 右键菜单（移动 active tab）；不做持久化、自由停靠、同步滚动/编辑；P0 刷新清空；
- Agent catalog 是声明式 P0，不消费 `/api/team`（开发团队 roster 语义不同）、不显示假绿点/实时状态；
- 不接管 F12/devtools、主题 token、批注注入（由 main/index 保留）；不新增旧 7 nav。

## 依赖

- `../ui/primitives.js` 图标、`../ui/files-tree.js` 文件树（`api.getWorkspaceTree`）、`../ui/tokens.css`/`base.css` token/base；
- 浏览器 DOM/History API；无第三方框架。

## 设计取舍

- 用 48px activity bar + 单层 Workspace 侧栏替代旧 7 nav；主区无默认 tab，避免“打开即有 dashboard”；无可见 split 按钮，分屏只从 tab 右键菜单进入；
- 页签/active/selection/agentContext 统一放 ShellState；tabs-view 只 dispatch/渲染；旧 `tab-model` 仅兼容旧单测；
- 三种 tab 身份：`agent:<id>` / `architecture:<ws>` / `file:<ws>:<path>`；同 item 全局唯一，architecture 按 workspace singleton，file 绑定打开时 workspace；
- pane 固定 ≤2；右键“在右侧分栏”移动 active tab，左 pane 取邻居；关闭右侧分栏把右 tabs append 回左（>10 禁用/提示且不丢 tabs）；关闭右最后自动合；关闭 active 激活右邻居，否则左邻居；split=false 时 activePane=left；
- <900px 新分屏禁用（菜单 disabled+tooltip）；已分屏缩窄自动尝试合并，失败保留 split + toast（不丢 tabs）；窗口变宽不自动 split；
- 右键菜单为 ShellState contextMenu 单开；Esc、外部 pointerdown、resize 关闭；↑↓/Home/End 移动菜单焦点；
- activity 只由 activity bar 显式改变，tab 激活不改 activity/sidebar；Architecture 只切侧栏、不自动开图、不自动收；点工作区条目才开/聚焦；侧栏可手动折叠，architecture 模式可展开；
- activity bar 支持 ↑/↓/Home/End 移动 + Enter/Space 切换；workspace 列表支持键盘移动/active aria；切模式时若焦点在侧栏内，移到对应 active 控件；
- 主区无 tab 空态：Workspace 显示“从左侧选择 Agent 或文件”，Architecture 显示“选择工作区查看 Agent 团队架构”；
- Files 直接用现有 `mountFileTree`；fileTree.workspaceId 只由 `agentContext?.workspaceId ?? currentWorkspaceId` 派生；切 Agent 详情刷新树但不关闭 file tabs；
- 旧路由只做 hash 映射/瞬态 toast，不保留旧 DOM；文件拆到 `shell/` 子目录，避免 renderer 根直接源码增长。

## 约束

- 新文件源码 ≤300 行；无默认装饰/底部 status/footer；空态只一行；
- 每 pane≤10 tabs，超限 toast 不淘汰；关闭 active 取右邻居再左邻居；关闭右最后自动 split=false；合并总数≤10 否则禁用/toast；<900px 禁新分屏且缩窄尝试合并；P0 不持久化；
- Agent 点击事件 detail 为 `{kind:'agent', id:'agent:<id>', agentId, title, scope, workspaceId}`；文件为 `{kind:'file', workspaceId, path, title}`；architecture 为 `{kind:'architecture', workspaceId, title}`；
- 不打印 secret；F12/主题/批注不回归；旧页面已退场（旧代码保留但不挂载，P1 再处理）。
