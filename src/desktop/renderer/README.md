# src/desktop/renderer/ — Chorus 最小壳（UI-25/124）+ 旧屏历史模块

> **用途**：Chorus 桌面壳前端。**UI-25/124/126 当前只挂载最小壳**：48px activity bar（Workspace / Agent Architecture，显式状态）、Workspace 左栏 Agent/Files 页签（UI-26 列表/树）、Architecture 左栏工作区列表（P0 仅 Chorus）、可手动折叠双模式侧栏、双独立 region A/B（每个是单一类型浏览器：architecture/agent/file；视图内导航跨 region）、Agent 架构声明式占位（节点 popover 仅详情）、File 只读内容、Agent detail；**Lead Session 展示真实 `/api/commands` 记录并可用 composer 发送 runtime 消息，其他 Agent 保留 P1 提示**；旧六屏代码保留为历史（不挂载、不删除 API/数据），旧 hash 只做重定向/一次性提示。
> **目标读者**：UI 实现者、验收者、后续维护者。
> **状态**：UI-25 壳 + UI-26 Workspace 左栏 + UI-27 动态 tabs + UI-28 架构占位 + UI-29 旧页面退场 + UI-30 tab 内容 + **UI-30 ShellState 单源状态** + UI-31 三视图/workspace 绑定 + **UI-32 Activity/双模式左栏** + UI-33 pane 状态 + **UI-34 旧规则退场** + UI-35 双独立 region + **UI-124 单类型 region 浏览器**（task-107..124，2026-11-20）；旧 7 nav/fixed pages 已退场；F12/主题 token/批注注入保留。

## 职责

- [`index.html`](index.html)：UI-25/35 最小壳 DOM——activity bar 两入口、Workspace 侧栏 Agent/Files、Architecture 工作区列表、region A/B tab 条 + 空态；无旧 nav/footer/brand 侧栏、无可见 split 按钮；
- [`app.js`](app.js)：只 import [`shell/shell.js`](shell/shell.js)；旧屏编排不再加载；
- [`shell/README.md`](shell/README.md)：**UI-25/35/124/126/40 最小壳/左栏/双 region/架构占位/内容/MainState 核心**（activity bar/侧栏折叠/Agent 两组列表/Files 树/ShellState/tabs-view/tab-context-menu/`architecture/`/`content/`/`main-state/`）；文件 `shell.js`、`shell.css`、`agent-catalog.js`、`agent-list.js`、`tab-model.js`（兼容层，不挂载）、`tabs-view.js`、`tab-context-menu.js`、`state/`、`main-state/`、`architecture/`、`content/`；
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

- UI-25/35/124/126 做壳/左栏/双 region tabs/架构占位 + File/Agent detail；Lead Session 使用真实 commands/result 与 composer，其他 Agent P1；tab/active/activeRegion/selection/workspace/agentContext 只有 ShellState 一份，tabs-view/agent-list 只 dispatch/渲染；无全局 split；节点 popover 入口跨 region；非上下文入口 activeRegion；无全局聊天面板；
- UI-34/35 已断挂旧路径：全局 architecture singleton、activity 随 tab 自动变、Agent→conversation、无 workspace 的 `file:<path>`、全局 splitMove/activePane；旧 hash 仍只做重定向；
- Agent 是 P0 declared catalog（不接 `/api/team`、不伪造 live 状态）；Files 复用现有 `ui/files-tree.js`/API；
- 动态 tab 每 region≤10、**每 region 单一 kind（异 kind 整区替换）**、跨 region 可重复、architecture 每 region 每 ws singleton、file tree workspace 跟随 agentContext；P0 不持久化、不做自由停靠/同步滚动；
- 无底部 status/footer、无默认 dashboard、无旧 7 nav；旧 hash 只做重定向/瞬态提示；
- 旧屏代码（views/decisions/files/sessions 等）保留为历史，不 import/不渲染（P1 再处理）；
- 不引入框架/打包器/新依赖；不出现外部 harness 品牌；
- 不负责 daemon 数据语义：接口契约以 `src/daemon/README.md` 为准。

## 依赖

- 上游：`src/daemon/http/server.ts`（提供 `/api/*` 与静态资源、注入 `window.__CHORUS_STATE__`）；`src/desktop/preload.ts`（`window.chorus.desktop` 只读信息）；task-69 `GET /api/workspace/tree|file`；`src/document` 浏览器 ESM `/document/index.js`；
- 下游：UI-26 Workspace 左栏 Agent/Files 列表、UI-27 动态 tabs、UI-28 架构声明式占位、UI-29 旧页面退场、UI-30 tab 内容、UI-31 三视图/workspace 绑定、UI-32 Activity/双模式左栏、UI-33 pane 状态、UI-34 旧规则退场、UI-35 双独立 region；F12/主题/批注注入保持。

## 设计取舍

- 最小壳 hash：`#/workspace` 与 `#/architecture` 两个模式；旧 `#/decisions|team|tasks|timeline|sessions|command|files` 只映射到 Workspace/侧栏并给瞬态提示，不挂载旧 UI；
- 主区无默认 tab：Workspace 空态一行“从左侧选择 Agent 或文件”，Architecture 空态一行“选择工作区查看 Agent 团队架构”；Architecture 侧栏 P0 仅工作区列表，点 Chorus 才开/聚焦 `architecture:chorus`（source=declared，无 Fit/缩放）；activity 显式、不随 tab 自动变；无全局 split；region A/B 各自单一类型 tabs；架构节点先开 popover，仅【详情】入口跨 region 开 agent tab；
- 原生 ES module，无构建链；壳文件放 `shell/` 子目录，避免 renderer 根直接源码增长；
- 旧屏模块作为历史代码保留但不 import；主题 token `ui/tokens.css`/`ui/base.css` 继续加载，F12 由 main 保持。

## 约束

- 新文件源码 ≤300 行；壳选择器：`[data-activity]` 2 个、`[data-sidebar-tab]` 2 个、`[data-testid="empty-state"]`、`[data-testid="screen-root"]`；不再有 `[data-nav]`/`[data-testid="shell-footer"]`；
- 分屏/region：最多 2 region（A 必有，B 空折叠）、每 region≤10、**每 region 单一类型，绝不混排**；没有全局 splitMove；非上下文入口 activeRegion，视图内导航跨另一 region；<900px 禁建 B/降级同区，缩窄同 type merge≤10 否则保留、异 type 保留 active 侧；无可见 split 按钮；tab bar 溢出 wheel deltaY 横滚、2px 滚动条、active scrollIntoView；
- 页面无外部 harness 名称/图标/字样；F12/devtools、主题 token、批注注入不回归；
- 已知限制：UI-28 架构图是静态 declared 占位（8 节点/10 边，非真实注册表/消息流；无 Fit/缩放）；File 为只读（binary/too-large 状态）；Agent detail 为 declared；**Lead Session 的真实 runtime 结果依赖本机 runtime native binding（本环境探测为 failed，UI 如实展示错误）**，其他 Agent P1；无全局聊天面板、无多工作区切换（Architecture 列表仅 Chorus 占位）；无持久化/自由停靠/同步滚动；旧屏代码保留但不挂载，P1 再处理；真实视觉与截图验收交 Lead/用户。
