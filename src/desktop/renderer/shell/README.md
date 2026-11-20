# src/desktop/renderer/shell/ — UI-124 最小壳、左栏、单类型 region 与内容

> **状态**：UI-25 壳 + UI-26 Agent/Files 左栏 + UI-27 动态 tabs + UI-28 架构占位 + UI-29 旧页面退场 + UI-30 tab 内容 + ShellState 单源 + UI-31 三视图/workspace 绑定 + UI-32 Activity/双模式左栏 + UI-33 pane 状态 + UI-34 旧规则退场 + UI-35 双独立 region + **UI-124 每 region 单一类型浏览器** + **UI-40 MainState 纯状态层/旧 ShellState 薄适配**（task-107..129）；旧 7 nav/固定页面不挂载，旧代码保留但不加载（P1 再处理）。

## 职责

- `shell.js`：activity bar 两入口（显式状态，不随 tab 自动变）、Workspace / Architecture 双模式侧栏、手动折叠、hash 重定向、ShellState store 注入与单实例；Architecture 侧栏为 P0 工作区列表（仅当前 Chorus 占位），点条目才开/聚焦 `architecture:<ws>`；workspace 列表支持 active/aria/键盘移动；
- `shell.css`：最小壳/左栏/工作区列表/region A-B 布局（48px activity bar、240–320 侧栏、34px tab 条、每区最小 320px）+ 右键菜单/节点 popover/agent session；
- `agent-catalog.js`：P0 declared Agent family 静态 catalog（shared/workspace 两组，不接 `/api/team`、不伪造 live 状态）；
- `agent-list.js`：Agent 左栏列表（组折叠、选中/键盘、loading/empty/error/retry；selection 从 ShellState getter/action 读写；点击开 `agent:<id>` 详情到 activeRegion）；
- `tab-model.js`：UI-27 纯页签兼容层（保留给旧单测；运行时由 [`state/README.md`](state/README.md) 的 ShellState 接管）；
- `tabs-view.js`：region A/B 各自 tab 条/内容 DOM、关闭/中键/键盘/空态、右键三项、UI-35 内容缓存（region:tab）；只读 store/发 action，不存 tabs；视图内导航跨另一 region，非上下文入口 activeRegion；tab bar 溢出时 wheel deltaY 横滚、active scrollIntoView；
- `tab-context-menu.js`：UI-35 页签右键菜单（关闭/关闭其他/关闭右侧页签；Esc/外部/键盘关闭；无分屏/移动项）；
- [`main-state/README.md`](main-state/README.md)：UI-40 MainState 纯状态层（Empty/Single/Dual、Page/PageScene/Transition、scene LRU、旧 ShellState 薄适配）；UI-41 Trigger Engine 在 [`main-state/trigger/README.md`](main-state/trigger/README.md)（有向触发图、Activity 不触发页面、archive save/restore）；UI-42 生命周期在 [`main-state/lifecycle/README.md`](main-state/lifecycle/README.md)；UI-43 通过 [`state/bridge/README.md`](state/bridge/README.md) 接真实 UI；
- [`runtime/README.md`](runtime/README.md)：UI-43 tabs 页面运行时（scene 捕获/恢复、content ready、replacement 驱动）；
- [`state/README.md`](state/README.md)：UI-35/124 ShellState 单源状态机（activity/sidebar/regions/activeRegion/selection/agentContext/fileTree/contextMenu + selectors/actions/store）；UI-40 起只维护 `mainState` 只读镜像；
- [`architecture/README.md`](architecture/README.md)：UI-28/31 架构占位（declared 8 节点/10 边、固定分层自动适配、节点 popover 仅【详情】，无 Fit/缩放）；
- [`content/README.md`](content/README.md)：UI-35 tab 只读内容（File / Agent detail+session；简单缓存不重复请求）；
- Files 页复用 [`../ui/files-tree.js`](../ui/files-tree.js) 的现有树/API，不复制到主区。

## 边界

- 不实现真实架构数据管道/实时状态（P0 declared 静态占位；P1 再接）；File 只读；Agent 详情+session 同页：Lead 读取真实 `/api/commands` 并可 composer 发送 runtime 消息，其他 Agent 明确 P1 无 composer；
- 主区最多 A/B 两个独立 region；不做全局 tab 栏、splitMove、跨 region 移动 tab、自由停靠、持久化、同步滚动/编辑；刷新回单 region 空态；
- Agent catalog 是声明式 P0，不消费 `/api/team`（开发团队 roster 语义不同）、不显示假绿点/实时状态；
- 不接管 F12/devtools、主题 token、批注注入（由 main/index 保留）；不新增旧 7 nav。

## 依赖

- `../ui/primitives.js` 图标、`../ui/files-tree.js` 文件树（`api.getWorkspaceTree`）、`../ui/tokens.css`/`base.css` token/base；
- 浏览器 DOM/History API；无第三方框架。

## 设计取舍

- 用 48px activity bar + 单层 Workspace 侧栏替代旧 7 nav；主区无默认 tab，避免“打开即有 dashboard”；无可见分屏按钮；
- 页签/active/activeRegion/selection/agentContext 统一放 ShellState；tabs-view 只 dispatch/渲染；旧 `tab-model` 仅兼容旧单测；
- 三种 tab 身份：`agent:<id>` / `architecture:<ws>` / `file:<ws>:<path>`；**region 是单一类型浏览器**：同 type 加/聚焦，异 type 整区替换；同 type 多 tab 保留；跨 region 可重复；
- region A 必有，B 由视图内导航创建；B 空自动折叠；每 region≤10；关闭 active 取右邻居再左邻居；关闭 B 最后自动折叠；
- 非上下文入口（左栏 Agent/Files、架构侧栏工作区）→ activeRegion；同 type 加/聚焦，异 type 替换 activeRegion；视图内导航（架构节点 popover→Agent、Agent session 文件引用→file）→ **另一半 region**；只有 A 时创建 B；B 同 type 加/聚焦、异 type 整个替换；目标已开聚焦；目标满 10 toast 且状态不变；源 region 原 active 保留；
- <900px 禁创建 B，视图内导航降级 source region（异 type 替换、同 type 添加）；已有两区缩窄自动 merge：同 type 合并（≤10，否则保留两区+toast），异 type 按 activeRegion 保留一侧并 toast；窗口变宽不自动建 B；
- 主区没有全局 tab 栏；每个 region 一条 tab 条；activeRegion 视觉由 tab 激活/点击区分；tab bar 溢出时 wheel deltaY 横滚且不滚页面/不切 active，active scrollIntoView；横向滚动条仅 tab bar、2px；
- 右键菜单为 ShellState contextMenu 单开，仅关闭/关闭其他/关闭右侧；Esc、外部 pointerdown、resize 关闭；↑↓/Home/End 移动菜单焦点；
- activity 只由 activity bar 显式改变，tab 激活不改 activity/sidebar；Architecture 只切侧栏、不自动开图、不自动收；点工作区条目才开/聚焦；侧栏可手动折叠；
- activity bar 支持 ↑/↓/Home/End 移动 + Enter/Space 切换；workspace 列表支持键盘移动/active aria；切模式时若焦点在侧栏内，移到对应 active 控件；
- 主区无 tab 空态：Workspace 显示“从左侧选择 Agent 或文件”，Architecture 显示“选择工作区查看 Agent 团队架构”；
- Files 直接用现有 `mountFileTree`；fileTree.workspaceId 只由 `agentContext?.workspaceId ?? currentWorkspaceId` 派生；切 Agent 详情刷新树但不关闭 file tabs；
- 旧路由只做 hash 映射/瞬态 toast，不保留旧 DOM；文件拆到 `shell/` 子目录，避免 renderer 根直接源码增长。

## 约束

- 新文件源码 ≤300 行；无默认装饰/底部 status/footer；空态只一行；
- region A 必有，B 空折叠，最多 2；每 region≤10；**每 region 单一 type，绝不混排**；关闭 active 取右邻居再左邻居；窄窗禁 B/降级、缩窄同 type merge≤10 否则保留、异 type 保留 active 侧并 toast；P0 不持久化；
- Agent 点击事件 detail 为 `{kind:'agent', id:'agent:<id>', agentId, title, scope, workspaceId}`；文件为 `{kind:'file', workspaceId, path, title}`；architecture 为 `{kind:'architecture', workspaceId, title}`；
- 不打印 secret；F12/主题/批注不回归；旧页面已退场（旧代码保留但不挂载，P1 再处理）。
