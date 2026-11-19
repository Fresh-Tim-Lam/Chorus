# src/desktop/renderer/ — Chorus 六屏 MVP UI（S2-2 + S3-3c/d/e + P0 UI-1..9）

> **用途**：Chorus 桌面壳里的六屏 UI（Workspace / Decisions / Team / Tasks / Command / Timeline），消费 daemon API，纯 HTML/CSS/ES module（无框架、无构建步骤）。
> **目标读者**：UI 实现者、验收者、S3 迁移者。
> **状态**：MVP（S2-2）+ S3-3c 队列/慢 leader + S3-3d Decision Inbox + S3-3e 文档预览 + **P0-B UI-6..9**（Decisions 独立屏、6 nav、layout localStorage、Command 工厂迁移；2026-11-19；真实视觉 L6 交设计组/用户）。

## 职责

- [`index.html`](index.html)：壳骨架——品牌侧栏（`[data-testid=brand-icon]`、`MVP 常驻工作区 chorus`、**6 个 `[data-nav]`**、Decisions pending badge）+ topbar（侧栏折叠/布局重置）+ 屏幕容器 + `[data-testid=shell-footer]`；
- [`app.js`](app.js)：六屏 hash 路由（`#/workspace` `#/decisions[/:id]` `#/team` `#/tasks` `#/command` `#/timeline`）、每屏数据加载、三态切换、布局恢复、Decisions badge 同步、Command 队列刷新、Workspace 文档预览；
- [`api.js`](api.js)：同源 `/api/*` fetch 封装（超时/错误归一化）；含 `postRuntimeMessage` / `getRuntimeQueue` / `getDecisions` / `resolveDecision`；
- [`views.js`](views.js)：Workspace/Team/Tasks/Timeline 四屏纯渲染函数；已迁移到 `ui/` 工厂；Tasks 使用可拖拽分栏；
- [`ui/`](ui/README.md)：**设计 token/base + 控件工厂 + 图标/layout/decisions 样式**——`tokens.css`/`base.css`/`controls.css`/`panels.css`/`layout.css`/`decisions.css`、`html.js`/`primitives.js`/`feedback.js`/`panels.js`/`status.js`/`icons.js`/`layout.js`/`layout-ui.js`；旧 class 别名保留到收尾任务；
- [`command-view.js`](command-view.js)：Command 屏视图——运行时队列 banner、命令行（channel/route/status、慢 leader/截断 badge）、发送/仅记录按钮；**仅保留 Decisions 紧凑入口**，不再重复 Inbox；
- [`runtime-ui.js`](runtime-ui.js)：Command 屏交互——发送到运行时/仅记录、轮询结果、刷新队列、runtime 失败人工重试；
- [`decisions-view.js`](decisions-view.js)：**独立 Decisions 屏（UI-6）**——待决列表/详情/历史、选项/推荐/风险/不可逆/证据、用户 action（approve/reject/choose/request_changes + resolution.note）；
- [`decisions-ui.js`](decisions-ui.js)：Decisions 交互——加载/刷新、用户决议、不可逆原生 dialog 确认、pending badge；无轮询/不重复提醒；
- [`document-preview.js`](document-preview.js)：**S3-3e 文档预览最小面板**——Workspace 屏内挂载；选择本地 `.md`/粘贴文本 → `/document/index.js` 浏览器编译 → 安全 HTML；显示每块源码行范围并可点击定位；
- [`render-utils.js`](render-utils.js)：escapeHtml/formatTime/状态 badge 兼容导出；escape 与 DTF-01 状态映射统一来自 `ui/html.js`/`ui/status.js`；
- [`styles.css`](styles.css)：迁移期屏幕/遗留组件样式；语义 token 在 [`ui/tokens.css`](ui/tokens.css)，brand hex 只允许出现在 tokens；P0-B 已删除旧 Decisions 样式与未用 `.split-tasks`。

## 边界

- Command 屏只负责发送/记录/展示：真实执行由 daemon runtime 队列完成；UI 不猜测结果、不伪造 completed；
- 「发送到运行时」→ `POST /api/runtime/messages`（channel=runtime 自动排队）；「仅记录」→ 旧 `POST /api/commands`（legacy，不自动执行）；旧「派发到 Lead」按钮保留可回退；
- 不改任务状态（Tasks 只读；详情通过 `GET /api/tasks/:id` 拉取）；
- 不引入框架/打包器/新依赖；不出现外部 harness 品牌；
- 不负责 daemon 数据语义：接口契约以 `src/daemon/README.md` 为准。

## 依赖

- 上游：`src/desktop/dev-server.ts`（提供 `/api/*` 与静态资源、注入 `window.__CHORUS_STATE__`）；`src/desktop/preload.ts`（`window.chorus.desktop` 只读信息）；
- 下游：S2 验收（S1 smoke 改为 6 nav、六屏）；S3 队列/manual 派发验收；布局 localStorage 属本地 UI 状态，不新增 daemon API。

## 设计取舍

- hash 路由：刷新/深链保持、无需服务端配合；`[data-nav]` 仍由 index.html 静态渲染，保证 S1 smoke 的 navCount/navLabels 不回归；
- 原生 ES module：`<script type="module" src="/app.js">`，浏览器直接加载，无构建链；
- 所有屏幕渲染为字符串，由 app.js 挂载；三态统一 loading/error/empty，API 失败不白屏；
- P0-B：Decisions 独立为第 2 导航，Command 仅保紧凑入口避免双 Inbox；布局 key `chorus.layout.v1` 只存侧栏宽/折叠/分栏，损坏值回退默认；折叠用 opacity/translate 不用 width/height 动画；
- 图标来自 visual manifest 内联 `ui/icons.js`；插画放 `src/desktop/assets/ui/`；旧 Command 选择器/行为保留，工厂只改外观结构。

## 约束

- 新文件源码 ≤300 行；保持 S1 选择器（`[data-nav]`、`[data-testid=brand-icon]`、`[data-testid=shell-footer]`、`MVP 常驻工作区 chorus`、`localhost:<port>` 页脚）；
- 页面无外部 harness 名称/图标/字样；`main.ts` 只更新 navCount/expectedNav，不改 daemon；
- 已知限制：无分页/搜索/排序/浏览器自动化测试；Task/Decisions 详情为只读+用户决议，不提供 agent cancel；真实视觉与截图验收未做（L6 交用户/设计组）。
