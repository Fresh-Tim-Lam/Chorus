# src/desktop/renderer/ — Chorus 最小壳（UI-25/124/126/40..57）+ 旧屏历史模块

> **用途**：Chorus 桌面壳前端。**当前真实 UI 已切到 MainState v0.9 Activity/Sidebar 所有权**：48px activity bar（Workspace / Agent Architecture / 数据 / 模型 / IC Intent Contract；每个 Activity 独占左栏 view，Activity 只切 sidebar，不触发页面；IC 同步 Contract surface 与专属契约列表/空态）、Workspace 左栏 Agent/Files、Architecture 工作区列表、Surface=pages|contract（Contract 全主区占位、关闭恢复 previous Activity/sidebar/returnTo）、Empty/Single/Dual 主区（每类 Page singleton；AgentPage 单 agent + 概览/会话/文件引用，FilePage 多文件 tabs，ArchitecturePage 单 workspace）、文件树按 active Agent workspace 优先；**Lead Session 展示真实 `/api/commands` 记录并可用 composer 发送 runtime 消息，其他 Agent 保留 P1 提示**；旧 `regions` 只作 DOM 派生视图，旧六屏代码保留为历史（不挂载、不删除 API/数据）。
> **目标读者**：UI 实现者、验收者、后续维护者。
> **状态**：UI-25…UI-57（task-128..154，2026-11-21）；UI-47 v0.7 Surface/Agent 单 agent/文件树上下文；UI-52 v0.8 singleton；UI-53 Activity 数据/模型占位；UI-57 v0.9 Activity/Sidebar 所有权、IC 契约左栏、A6/返回恢复、移除 pane toggle；F12/主题 token/批注注入保留。

## 职责

- [`index.html`](index.html)：UI-25/53 最小壳 DOM——activity bar 四入口（Workspace / Agent Architecture / 数据 / 模型）+ IC Contract、Workspace 侧栏 Agent/Files、Architecture 工作区列表、数据/模型空态、region A/B tab 条 + 空态；无旧 nav/footer/brand 侧栏、无可见 split 按钮；
- [`app.js`](app.js)：只 import [`shell/shell.js`](shell/shell.js)；旧屏编排不再加载；
- [`shell/README.md`](shell/README.md)：**UI-25/35/124/126/40..44 最小壳/左栏/MainState 真实 UI**（activity bar/侧栏折叠/Agent 两组列表/Files 树/MainState/trusted bridge/tabs-view/runtime/architecture/content）；文件 `shell.js`、`shell.css`、`agent-catalog.js`、`agent-list.js`、`tab-model.js`（兼容层，不挂载）、`tabs-view.js`、`tab-context-menu.js`、`state/`、`main-state/`、`architecture/`、`content/`、`runtime/`；
- [`api.js`](api.js)：同源 `/api/*` fetch 封装（超时/错误归一化）；含 `getWorkspaceTree` / `getWorkspaceFile` / `postRuntimeMessage` / `getRuntimeQueue` / `getDecisions` / `resolveDecision`；
- [`views.js`](views.js)：Workspace/Team/Tasks/Timeline 四屏纯渲染函数；Workspace 含 Overview/Files 模式条；Tasks 使用可拖拽分栏；
- [`files-screen.js`](files-screen.js)：**Workspace Files 模式壳（A-lite）**——Overview↔Files 头、Explorer toggle、当前文件、挂载 workbench；只读；
- [`files-workbench.js`](files-workbench.js)：**UI-13/14/15**——全高 Explorer+editor、多 tabs（≤10，持久化 path）、可点击 breadcrumb、Alt←/→ 会话 history、Markdown Preview/Source、空/错误/大文件状态；
- [`sessions-model.js`](sessions-model.js)：**Sessions 纯数据模型（UI-17..20）**——runtime-only run、五状态（active/waiting/needs-decision/done/failed）、筛选/selection/context、route/slow/worker 事后摘要；不伪造 streaming；
- [`sessions-view.js`](sessions-view.js)：**Sessions 纯渲染**——左 run 列表/筛选、主混合事件流、右 context、composer、Advanced；阶段卡统一“完成后摘要”，decision 只读链接；
- [`sessions-ui.js`](sessions-ui.js)：**Sessions 交互**——commands/queue/pending decisions 刷新与 1.5s 轮询、深链/筛选/选中、composer POST、context/list 折叠、Advanced legacy 表单；切换屏幕 abort timer/listeners；
- [`dev-annotator.js`](dev-annotator.js)：**task-78 dev-only 点选批注板**——shadow DOM 右下角可拖动面板、Alt+Shift+A、hover outline、marker/列表/编辑/resolve、Alt 点击复制 selector；自动 POST/PATCH `.chorus/dev-annotations.jsonl`，失败 localStorage outbox 自动重试；无导出按钮；仅 `__CHORUS_STATE__.dev` 注入；
- [`ui/`](ui/README.md)：**token/base + 控件工厂 + 图标/layout/decisions/files/sessions/dev-annotator**——`files.css`/`files-model.js`/`files-navigation.js`/`files-tree.js`/`files-viewer.js`、`sessions.css`、`dev-annotator-model.js`/`dev-annotator-style.js`/`dev-annotator-template.js`/`dev-annotator-drag.js`、`tokens.css`/`base.css`/`controls.css`/`panels.css`/`layout.css`/`decisions.css`、`html.js`/`primitives.js`/`feedback.js`/`panels.js`/`status.js`/`icons.js`/`layout.js`/`layout-ui.js`；
- [`command-view.js`](command-view.js)：**Advanced/legacy 视图**——运行时队列 banner、命令行（channel/route/status、慢 leader/截断 badge）、仅记录/派发；主 Sessions 不再使用旧整屏；
- [`runtime-ui.js`](runtime-ui.js)：**Advanced/legacy 交互**——仅记录、旧派发、轮询结果、队列刷新、runtime 失败人工重试；主 composer 在 sessions-ui；
- [`decisions-view.js`](decisions-view.js)：**独立 Decisions 屏（UI-6）**——待决列表/详情/历史、选项/推荐/风险/不可逆/证据、用户 action（approve/reject/choose/request_changes + resolution.note）；
- [`decisions-ui.js`](decisions-ui.js)：Decisions 交互——加载/刷新、用户决议、不可逆原生 dialog 确认、pending badge；无轮询/不重复提醒；
- [`render-utils.js`](render-utils.js)：escapeHtml/formatTime/状态 badge 兼容导出；escape 与 DTF-01 状态映射统一来自 `ui/html.js`/`ui/status.js`；
- [`styles.css`](styles.css)：迁移期屏幕/遗留组件样式；语义 token 在 [`ui/tokens.css`](ui/tokens.css)，brand hex 只允许出现在 tokens；P0-B/C/D 已删除旧 Decisions/文档预览样式与未用 `.split-tasks`。

## 边界

- **MainState 是唯一页面布局/替换状态**：Empty/Single/Dual；Activity 只切 sidebar，sidebar 条目/页面内导航走 Trigger；source=active Page，target=另一侧/新建，source 永不替换；旧 `activeRegion` 不存顶层（selector 从 MainState.activeSide 派生），`regions` 只作 DOM 派生视图，不再可写；
- 页面内 tabs 只允许同类型；Dual 两 Page 各有自己的 tabs；关闭最后 tab：Dual→Single→Empty；窄窗 canFitDual=false 时 no-op+toast，Dual 缩窄 collapse 到 active Page；
- UI-34/35 已断挂旧路径：全局 architecture singleton、activity 随 tab 自动变、Agent→conversation、无 workspace 的 `file:<path>`、全局 splitMove/activePane；旧 hash 仍只做重定向；UI-43/44 后旧 `view/open|navigate|close|focus|merge` action 仅保留为未启用的 legacy 单测/兼容 backstop，真实 tabs-view 只 dispatch `page/*`；
- Agent 是 P0 declared catalog（不接 `/api/team`、不伪造 live 状态）；Files 复用现有 `ui/files-tree.js`/API；
- 动态 tab 每个 Page≤10、**每个 Page 单一 kind**、同类型 tab；Dual 两 Page 独立；architecture 每 Page 每 ws singleton；file tree workspace 跟随 agentContext；P0 不持久化、不做自由停靠/同步滚动；
- scene 只存 Page identity/tabs identities/order/activeTab/scroll/selection/draft/selectedNode/popover；不存 API/HTML/DOM/文件内容/命令结果/图片；restore 先 loading/restoring，内容 ready 后再 finishRestore；失败丢弃 scene、不渲染旧数据；scene archive 只在本会话内（LRU≤8/8KB/64KB）；
- 无底部 status/footer、无默认 dashboard、无旧 7 nav；旧 hash 只做重定向/瞬态提示；
- 旧屏代码（views/decisions/files/sessions 等）保留为历史，不 import/不渲染（P1 再处理）；
- 不引入框架/打包器/新依赖；不出现外部 harness 品牌；
- 不负责 daemon 数据语义：接口契约以 `src/daemon/README.md` 为准。

## 依赖

- 上游：`src/daemon/http/server.ts`（提供 `/api/*` 与静态资源、注入 `window.__CHORUS_STATE__`）；`src/desktop/preload.ts`（`window.chorus.desktop` 只读信息）；task-69 `GET /api/workspace/tree|file`；`src/document` 浏览器 ESM `/document/index.js`；
- 设计清单对齐：[`frontend-inventory.md`](../../../docs/design/brand/frontend-inventory.md) DTF-13 / LAY-12 / UI-40..44 与本文一致（设计文档归 design-lead，本任务不改设计正文）；UI-44 退场项见 inventory「UI-44」与 design §9 退场表；
- 下游：UI-26 Workspace 左栏 Agent/Files 列表、UI-27 动态 tabs、UI-28 架构声明式占位、UI-29 旧页面退场、UI-30 tab 内容、UI-31 三视图/workspace 绑定、UI-32 Activity/双模式左栏、UI-33 pane 状态、UI-34 旧规则退场、UI-35 双独立 region、UI-40..44 MainState/Trigger/Lifecycle/真实 UI/退场；F12/主题/批注注入保持。

## 设计取舍

- 最小壳 hash：`#/workspace` 与 `#/architecture` 两个模式；旧 `#/decisions|team|tasks|timeline|sessions|command|files` 只映射到 Workspace/侧栏并给瞬态提示，不挂载旧 UI；hash 的 activity 切换不再打开 Architecture 页面；
- 主区无默认 Page：Workspace 空态一行“从左侧选择 Agent 或文件”，Architecture 空态一行“选择工作区查看 Agent 团队架构”；Activity 只切左栏；点工作区才通过 Trigger 打开/聚焦 `architecture:chorus`（source=declared，无 Fit/缩放）；sidebar/工作区/文件引用/架构 popover→Agent 都走 Trigger；Dual 时目标固定另一侧，source 不动；关闭/窄窗/Dual 收敛由 MainState 决定；
- 原生 ES module，无构建链；壳文件放 `shell/` 子目录，避免 renderer 根直接源码增长；页面状态委托 `main-state/`，旧 ShellState 只保留 sidebar/activity/workspace/选择等上下文 + derived regions；
- 旧屏模块作为历史代码保留但不 import；主题 token `ui/tokens.css`/`ui/base.css` 继续加载，F12 由 main 保持。

## 约束

- 新文件源码 ≤300 行；壳选择器：`[data-activity]` 2 个、`[data-sidebar-tab]` 2 个、`[data-testid="empty-state"]`、`[data-testid="screen-root"]`、`[data-region-content]` A/B；不再有 `[data-nav]`/`[data-testid="shell-footer"]`；
- 页面：Empty/Single/Dual；Dual 两 Page 各自≤10 tabs、各自单一类型，绝不混排；无全局 splitMove；Activity 不触发页面；sidebar 条目/页面内导航均走 Trigger；source 永不替换；窄窗 `canFitDual=false` no-op+toast，Dual 缩窄 collapse 到 active Page；tab bar 溢出 wheel deltaY 横滚、2px 滚动条、active scrollIntoView；
- 页面无外部 harness 名称/图标/字样；F12/devtools、主题 token、批注注入不回归；
- 已知限制：UI-28 架构图是静态 declared 占位（8 节点/10 边，非真实注册表/消息流；无 Fit/缩放）；File 为只读（binary/too-large 状态）；Agent detail 为 declared；**Lead Session 的真实 runtime 结果依赖本机 runtime native binding（本环境探测为 failed，UI 如实展示错误）**，其他 Agent P1；无全局聊天面板、无多工作区切换（Architecture 列表仅 Chorus 占位）；无持久化/自由停靠/同步滚动；旧屏代码保留但不挂载，P1 再处理；**旧 `view/open|navigate|close|focus|merge` reducer 仅在未启用 page mode 的 legacy 测试/兼容 backstop 中存在，真实 UI 不写 activeRegion/type replacement**；真实视觉与截图验收交 Lead/用户。

- [`reading/README.md`](reading/README.md)：阅读引擎 feature flag 与 B1 vendor 按需加载适配。
