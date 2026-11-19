# src/desktop/renderer/ — Chorus 六屏 MVP UI（S2-2 + S3-3c/d/e + P0 UI-1..15）

> **用途**：Chorus 桌面壳里的六屏 UI（Workspace / Decisions / Team / Tasks / Command / Timeline），消费 daemon API，纯 HTML/CSS/ES module（无框架、无构建步骤）。
> **目标读者**：UI 实现者、验收者、S3 迁移者。
> **状态**：MVP（S2-2）+ S3-3c 队列/慢 leader + S3-3d Decision Inbox + **P0-B/C/D UI-6..15**（Decisions、6 nav、layout localStorage、Command 工厂、Files A-lite tabs/breadcrumb/history/Preview-Source；2026-11-19；真实视觉 L6 交设计组/用户）+ **dev 批注板（task-78，dev-only shadow overlay）**。

## 职责

- [`index.html`](index.html)：壳骨架——品牌侧栏（`[data-testid=brand-icon]`、`MVP 常驻工作区 chorus`、**6 个 `[data-nav]`**、Decisions pending badge）+ topbar（侧栏折叠/布局重置）+ 屏幕容器 + `[data-testid=shell-footer]`；
- [`app.js`](app.js)：六屏 hash 路由（`#/workspace` `#/workspace/files` `#/decisions[/:id]` `#/team` `#/tasks` `#/command` `#/timeline`）、每屏数据加载、三态切换、布局恢复、Decisions badge 同步、Command 队列刷新；
- [`api.js`](api.js)：同源 `/api/*` fetch 封装（超时/错误归一化）；含 `getWorkspaceTree` / `getWorkspaceFile` / `postRuntimeMessage` / `getRuntimeQueue` / `getDecisions` / `resolveDecision`；
- [`views.js`](views.js)：Workspace/Team/Tasks/Timeline 四屏纯渲染函数；Workspace 含 Overview/Files 模式条；Tasks 使用可拖拽分栏；
- [`files-screen.js`](files-screen.js)：**Workspace Files 模式壳（A-lite）**——Overview↔Files 头、Explorer toggle、当前文件、挂载 workbench；只读；
- [`files-workbench.js`](files-workbench.js)：**UI-13/14/15**——全高 Explorer+editor、多 tabs（≤10，持久化 path）、可点击 breadcrumb、Alt←/→ 会话 history、Markdown Preview/Source、空/错误/大文件状态；
- [`dev-annotator.js`](dev-annotator.js)：**task-78 dev-only 点选批注板**——shadow DOM 右下角可拖动面板、Alt+Shift+A、hover outline、marker/列表/编辑/resolve、Alt 点击复制 selector；自动 POST/PATCH `.chorus/dev-annotations.jsonl`，失败 localStorage outbox 自动重试；无导出按钮；仅 `__CHORUS_STATE__.dev` 注入；
- [`ui/`](ui/README.md)：**token/base + 控件工厂 + 图标/layout/decisions/files/dev-annotator**——`files.css`/`files-model.js`/`files-navigation.js`/`files-tree.js`/`files-viewer.js`、`dev-annotator-model.js`/`dev-annotator-style.js`/`dev-annotator-template.js`/`dev-annotator-drag.js`、`tokens.css`/`base.css`/`controls.css`/`panels.css`/`layout.css`/`decisions.css`、`html.js`/`primitives.js`/`feedback.js`/`panels.js`/`status.js`/`icons.js`/`layout.js`/`layout-ui.js`；
- [`command-view.js`](command-view.js)：Command 屏视图——运行时队列 banner、命令行（channel/route/status、慢 leader/截断 badge）、发送/仅记录按钮；**仅保留 Decisions 紧凑入口**，不再重复 Inbox；
- [`runtime-ui.js`](runtime-ui.js)：Command 屏交互——发送到运行时/仅记录、轮询结果、刷新队列、runtime 失败人工重试；
- [`decisions-view.js`](decisions-view.js)：**独立 Decisions 屏（UI-6）**——待决列表/详情/历史、选项/推荐/风险/不可逆/证据、用户 action（approve/reject/choose/request_changes + resolution.note）；
- [`decisions-ui.js`](decisions-ui.js)：Decisions 交互——加载/刷新、用户决议、不可逆原生 dialog 确认、pending badge；无轮询/不重复提醒；
- [`render-utils.js`](render-utils.js)：escapeHtml/formatTime/状态 badge 兼容导出；escape 与 DTF-01 状态映射统一来自 `ui/html.js`/`ui/status.js`；
- [`styles.css`](styles.css)：迁移期屏幕/遗留组件样式；语义 token 在 [`ui/tokens.css`](ui/tokens.css)，brand hex 只允许出现在 tokens；P0-B/C/D 已删除旧 Decisions/文档预览样式与未用 `.split-tasks`。

## 边界

- Command 屏只负责发送/记录/展示：真实执行由 daemon runtime 队列完成；UI 不猜测结果、不伪造 completed；
- 「发送到运行时」→ `POST /api/runtime/messages`（channel=runtime 自动排队）；「仅记录」→ 旧 `POST /api/commands`（legacy，不自动执行）；旧「派发到 Lead」按钮保留可回退；
- Workspace Files 只读：不新建/重命名/删除/保存/上传；不执行文件内容或 HTML；不打开外部链接；系统文件选择器已移除；
- 不改任务状态（Tasks 只读；详情通过 `GET /api/tasks/:id` 拉取）；
- 不引入框架/打包器/新依赖；不出现外部 harness 品牌；
- 不负责 daemon 数据语义：接口契约以 `src/daemon/README.md` 为准。

## 依赖

- 上游：`src/desktop/dev-server.ts`（提供 `/api/*` 与静态资源、注入 `window.__CHORUS_STATE__`）；`src/desktop/preload.ts`（`window.chorus.desktop` 只读信息）；task-69 `GET /api/workspace/tree|file`；`src/document` 浏览器 ESM `/document/index.js`；
- 下游：S2 验收（S1 smoke 6 nav、六屏）；S3 队列/manual 派发验收；Files UI（UI-10..15）；布局 localStorage 属本地 UI 状态，不新增 daemon API。

## 设计取舍

- hash 路由：刷新/深链保持、无需服务端配合；`[data-nav]` 仍由 index.html 静态渲染，保证 S1 smoke 的 navCount/navLabels 不回归；Files 是 Workspace 内部模式（`#/workspace/files`），不新增第 7 nav；
- 原生 ES module：`<script type="module" src="/app.js">`，浏览器直接加载，无构建链；
- 所有屏幕渲染为字符串，由 app.js 挂载；三态统一 loading/error/empty，API 失败不白屏；Files Explorer 懒加载每目录 `depth=1`，空/加载/错误/500 截断在树内联展示；
- P0-B：Decisions 独立为第 2 导航，Command 仅保紧凑入口避免双 Inbox；布局 key `chorus.layout.v1` 存侧栏/分栏/files 字段，旧数据回退默认；折叠用 opacity/translate 不用 width/height 动画；
- P0-C Files：Viewer 只读等宽/Markdown 256 KiB 编译上限、512 KiB API 上限、源码范围保留 `data-doc-ranges`/`data-src-start/end`；
- P0-D A-lite：全高 workbench、tabs 只存 path（≤10）、breadcrumb 目录定位、Alt←/→ 会话 history（不持久化）、Preview/Source 只读，无编辑/保存/dirty；Explorer 200–320 默认 260；窄窗自动折叠 Explorer；
- 图标来自 visual manifest 内联 `ui/icons.js`；插画放 `src/desktop/assets/ui/`；旧 Command 选择器/行为保留，工厂只改外观结构。

## 约束

- 新文件源码 ≤300 行；保持 S1 选择器（`[data-nav]`、`[data-testid=brand-icon]`、`[data-testid=shell-footer]`、`MVP 常驻工作区 chorus`、`localhost:<port>` 页脚）；
- 页面无外部 harness 名称/图标/字样；`main.ts` 只更新 navCount/expectedNav，不改 daemon；
- 已知限制：无分页/搜索/排序/浏览器自动化测试；Task/Decisions 详情为只读+用户决议，不提供 agent cancel；Files 无编辑/监听/搜索/缩略图/分栏；真实视觉与截图验收未做（L6 交用户/设计组）。
