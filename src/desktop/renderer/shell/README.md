# src/desktop/renderer/shell/ — UI-57 最小壳、Surface 与 Activity/Sidebar 所有权

> **状态**：UI-25…UI-52 + **UI-57 v0.9 Activity/Sidebar 所有权** + **task-155 去 Agent/Architecture 页头与点选修复** + **task-156 文件树隐藏根行 / Agent 按 workspace 分组 / folder 图标** + **task-178 UI-64 Activity 拍板 + DecisionPage + task-183 UI-64b 单选/自由填写 composer**（task-107..178）；Intent Contract 占满主区（不是 Page/抽屉），IC 有专属契约列表/空态左栏并与 Contract surface 同步；每个 Activity 独立 sidebar view；Contract 返回恢复 previous Activity/sidebar/MainState；A6 打开 Contract 时点其他 Activity 先回 pages 再切换；pane tabbar 无 `main-sidebar-toggle`；AgentPage 全局一个 agent + 详情页签（概览/会话/文件引用），FilePage 全局一个页 + 多文件 tabs，ArchitecturePage 全局一个页；双页只能两个不同类型，第三类型替换对侧；旧 `activeRegion` 不存顶层。

## 职责

- `shell.js`：activity bar 六入口（Workspace / 拍板 / Agent Architecture / 数据 / 模型 / Intent）+ 拍板决策侧栏 与 IC Contract 入口、Workspace / 拍板 / Architecture / 数据空态 / 模型占位 / 契约侧栏、手动折叠、hash 重定向、ShellState store 注入与单实例；Architecture 侧栏为 P0 工作区列表，点条目经 Trigger；Agent/Files/工作区列表支持 aria/键盘移动；Activity 只切 sidebar，数据/模型无主区 Page/API；
- `shell.css`：最小壳/左栏/工作区列表/region A-B 布局（48px activity bar、240–320 侧栏、34px tab 条、每区最小 320px）+ 右键菜单/节点 popover/agent session；
- [`decisions/README.md`](decisions/README.md)：UI-64 Activity `拍板` 左栏（22 待决/13 阻塞 badge、筛选、键盘）与 `decision` PageType DecisionPage（多 D tabs、选项+自由文本+单提交 composer）；
- [`tasks/README.md`](tasks/README.md)：D-160 Tasks 侧栏原型（D-165 因未过设计评审从用户可见 UI 撤回；仅保留实现与设计评审材料）；
- `agent-catalog.js`：P0 declared Agent family 静态 catalog（shared + 每个 workspaceId 一组，含 Chorus/Atlas workspace；不接 `/api/team`、不伪造 live 状态）；
- `agent-list.js`：Agent 左栏列表（按 workspace 分组、folder/folder-open 组图标、组折叠、选中/键盘、loading/empty/error/retry；点击经 Trigger 打开/聚焦对应 AgentPage，不替换 source）；
- `tab-model.js`：UI-27 纯页签兼容层（保留给旧单测；运行时由 [`state/README.md`](state/README.md) 的 MainState/bridge 接管）；
- `tabs-view.js`：Empty/Single/Dual 主区 DOM、两个 Page 各自 tab 条/内容、activeSide、关闭/中键/键盘/空态、右键三项、restoring/transition overlay；AgentPage 单 agent tab + 页内详情页签（概览/会话/文件引用），FilePage 同 workspace 多文件 tabs；只读 store/发 `page/*` action；页面内导航经 Trigger；
- `tab-context-menu.js`：UI-35 页签右键菜单（关闭/关闭其他/关闭右侧页签；Esc/外部/键盘关闭；无分屏/移动项）；
- [`main-state/README.md`](main-state/README.md)：UI-40 MainState 纯状态层（Empty/Single/Dual、Page/PageScene/Transition、scene LRU、旧 ShellState 薄适配）；UI-41 Trigger Engine 在 [`main-state/trigger/README.md`](main-state/trigger/README.md)（有向触发图、Activity 不触发页面、archive save/restore）；UI-42 生命周期在 [`main-state/lifecycle/README.md`](main-state/lifecycle/README.md)；UI-43 通过 [`state/bridge/README.md`](state/bridge/README.md) 接真实 UI；
- [`runtime/README.md`](runtime/README.md)：UI-43/45 tabs 页面运行时（scene 捕获/恢复、content ready、replacement 驱动、多 tab 逐 tab 懒恢复）；
- [`surface/README.md`](surface/README.md)：UI-47 外层 Surface / Intent Contract 全主区占位（不是 Page/抽屉；业务未实现，不伪造确认/评论）；
- [`state/README.md`](state/README.md)：ShellState 保留 activity/sidebar/selection/agentContext/fileTree/contextMenu 等上下文；页面状态在 MainState；`regions` 只是 MainState 的 DOM 派生，`activeRegion` 不存顶层；
- [`architecture/README.md`](architecture/README.md)：UI-28/31 架构占位（declared 8 节点/10 边、固定分层自动适配、节点 popover 仅【详情】，无 Fit/缩放）；
- [`content/README.md`](content/README.md)：UI-35 tab 只读内容（File / Agent detail+session；简单缓存不重复请求）；
- [`attention/README.md`](attention/README.md)：D-302 包 3 通知/拍板 + comment MVP（AttentionItem 父类 + Notice/DecisionRequest 子类、comment 聚合为单个 CommentBatchEvent、ownerAgentId 必填否则 `UNROUTED_ATTENTION`、拖拽锚点 `start/end/quote`；纯文本，只做通知/拍板范围）；
- Files 页复用 [`../ui/files-tree.js`](../ui/files-tree.js) 的现有树/API，不复制到主区。

## 边界

- 不实现真实架构数据管道/实时状态（P0 declared 静态占位；P1 再接）；File 只读；Agent 详情+session 同页：Lead 读取真实 `/api/commands` 并可 composer 发送 runtime 消息，其他 Agent 明确 P1 无 composer；
- 主区为 Empty/Single/Dual 的 MainState，不再是两个可写 region；不做全局 tab 栏、splitMove、跨 Page 移动 tab、自由停靠、持久化、同步滚动/编辑；刷新回空态；
- Agent catalog 是声明式 P0，不消费 `/api/team`（开发团队 roster 语义不同）、不显示假绿点/实时状态；
- 不接管 F12/devtools、主题 token、批注注入（由 main/index 保留）；不新增旧 7 nav。

## 依赖

- `../ui/primitives.js` 图标、`../ui/files-tree.js` 文件树（`api.getWorkspaceTree`）、`../ui/tokens.css`/`base.css` token/base；
- 浏览器 DOM/History API；无第三方框架。

## 设计取舍

- 用 48px activity bar + 单层 Workspace 侧栏替代旧 7 nav；主区无默认 Page，避免“打开即有 dashboard”；无可见分屏按钮；
- MainState 是页面布局/替换唯一状态；ShellState 只保留 activity/sidebar/selection/agentContext/fileTree/contextMenu 等上下文；tabs-view 只 dispatch `page/*`/渲染；旧 `tab-model` 仅兼容旧单测；
- 三种 PageTab 身份：`agent:<id>` / `architecture:<ws>` / `file:<ws>:<path>`；**每个 Page 单一类型**：同 type 加/聚焦，异 type 只能通过 Trigger 到另一 Page/新建；同 type 多 tab 保留；Page 间可重复；
- Empty→Single→Dual；Dual 两个 Page 各自≤10 tabs、各自 activeTab；关闭 active tab 取右邻居再左邻居；关闭最后 tab：Dual→Single→Empty；
- Activity 只切 sidebar，不触发页面；Workspace/Architecture 侧栏条目、Agent/Files、架构 popover→Agent、Agent 文件引用→File 全部走 Trigger；source=active Page，target=另一侧/新建；source 永不替换；同 type 目标加/聚焦，target 另一侧异 type 走 cooling/saved/exiting/replaced；数据/模型只换左栏空态，不产生 Page；
- <900px canFitDual=false：no-op+toast，不替换 source；已有 Dual 缩窄 collapse 到 active Page（保存另一侧 scene）；
- 主区没有全局 tab 栏；每个 Page 一条 tab 条；activeSide 视觉由 tab 激活/点击区分；tab bar 溢出时 wheel deltaY 横滚且不滚页面/不切 active，active scrollIntoView；横向滚动条仅 tab bar、2px；
- 右键菜单为 ShellState contextMenu 单开，仅关闭/关闭其他/关闭右侧；Esc、外部 pointerdown、resize 关闭；↑↓/Home/End 移动菜单焦点；
- activity 只由 activity bar 显式改变，tab 激活不改 activity/sidebar；Architecture 只切侧栏、不自动开图、不自动收；点工作区条目才经 Trigger 打开；侧栏可手动折叠；
- activity bar 支持 ↑/↓/Home/End 移动 + Enter/Space 切换；workspace 列表支持键盘移动/active aria；切模式时若焦点在侧栏内，移到对应 active 控件；
- 主区无 tab 空态：Workspace 显示“从左侧选择 Agent 或文件”，Architecture 显示“选择工作区查看 Agent 团队架构”；
- Files 直接用现有 `mountFileTree`；fileTree.workspaceId 只由 `agentContext?.workspaceId ?? currentWorkspaceId` 派生；切 Agent 详情刷新树但不关闭 file tabs；
- 旧路由只做 hash 映射/瞬态 toast，不保留旧 DOM；文件拆到 `shell/` 子目录，避免 renderer 根直接源码增长。

## 约束

- 新文件源码 ≤300 行；无默认装饰/底部 status/footer；空态只一行；
- Empty/Single/Dual；Dual 两 Page 各自≤10 tabs、各自单一类型；关闭 active 取右邻居再左邻居；窄窗 canFitDual=false no-op+toast，Dual 缩窄 collapse 到 active Page；P0 不持久化；
- Agent 点击事件 detail 为 `{kind:'agent', id:'agent:<id>', agentId, title, scope, workspaceId}`；文件为 `{kind:'file', workspaceId, path, title}`；architecture 为 `{kind:'architecture', workspaceId, title}`；
- 不打印 secret；F12/主题/批注不回归；旧页面已退场（旧代码保留但不挂载，P1 再处理）。

## task-192 追加（UI-68）

- [sidebar-toggle.js](sidebar-toggle.js)：Activity bar 顶部唯一左栏展缩按钮；用户偏好只进 ShellState，窄窗 (<900) forced 只派生 DOM。
- 自定义 tooltip 在 [../ui/tooltip/](../ui/tooltip/README.md)，data-tooltip 统一 hover/focus 展示，禁止原生 title。
