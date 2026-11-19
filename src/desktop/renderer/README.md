# src/desktop/renderer/ — Chorus 五屏 MVP UI（S2-2 + S3-3c 最小运行时 UI）

> **用途**：Chorus 桌面壳里的五屏 UI（Workspace / Team / Tasks / Command / Timeline），消费 daemon API，纯 HTML/CSS/ES module（无框架、无构建步骤）；S3-3c Command 屏接入「发送到运行时」队列。
> **目标读者**：UI 实现者、验收者、S3 迁移者。
> **状态**：MVP（S2-2）+ S3-3c 队列/慢 leader 最小 UI + S3-3d Decision Inbox 最小面板（2026-11-19）。Command 可发到单 worker 队列/仅记录，并展示待决决策卡；视觉体系化布局交给设计团队。

## 职责

- [`index.html`](index.html)：壳骨架——品牌侧栏（`[data-testid=brand-icon]`、`MVP 常驻工作区 chorus`、5 个 `[data-nav]`）+ topbar + 屏幕容器 + `[data-testid=shell-footer]`；
- [`app.js`](app.js)：hash 路由（`#/workspace` `#/team` `#/tasks` `#/command` `#/timeline`）、每屏数据加载、三态切换、Command 屏进入时刷新队列、Workspace 屏挂载文档预览；设置 S1 smoke 依赖的 `window.__CHORUS_RENDERER_READY__`；
- [`api.js`](api.js)：同源 `/api/*` fetch 封装（超时/错误归一化）；含 `postRuntimeMessage` / `getRuntimeQueue` / `getDecisions` / `resolveDecision`；
- [`views.js`](views.js)：纯渲染函数（输入 API 数据 → HTML 字符串），所有动态内容经 `escapeHtml` 转义；
- [`command-view.js`](command-view.js)：Command 屏视图——运行时队列 banner、命令行（channel/route/status、慢 leader 最小 badge：已审查/有异议/失败/未触发）、「发送到运行时」/「仅记录」按钮、Decision Inbox 占位；
- [`runtime-ui.js`](runtime-ui.js)：Command 屏交互——发送到运行时/仅记录、轮询结果、刷新队列、runtime 失败人工重试；
- [`decisions-view.js`](decisions-view.js)：**S3-3d Decisions Inbox 最小视图**——pending 数量、决策卡（选项/推荐/风险/证据/历史）、用户 action 按钮；纯渲染、可被设计团队替换；
- [`decisions-ui.js`](decisions-ui.js)：Decisions Inbox 交互——刷新面板、用户 approve/reject/choose/request_changes（actor=user），点击后局部刷新、不重复通知；
- [`document-preview.js`](document-preview.js)：**S3-3e 文档预览最小面板**——Workspace 屏内挂载；选择本地 `.md`/粘贴文本 → `/document/index.js` 浏览器编译 → 安全 HTML；显示每块源码行范围（`data-src-start/end`）并可点击定位；按 task-60 token 使用现有变量，不接管全局布局；
- [`render-utils.js`](render-utils.js)：escapeHtml/formatTime/状态 badge 公共工具（避免视图模块循环 import）；
- [`styles.css`](styles.css)：品牌色板（#10201d / #f6ede1 / #e4572e / #f2a93b）与五屏/队列/Decision/文档预览最小样式。

## 边界

- Command 屏只负责发送/记录/展示：真实执行由 daemon runtime 队列完成；UI 不猜测结果、不伪造 completed；
- 「发送到运行时」→ `POST /api/runtime/messages`（channel=runtime 自动排队）；「仅记录」→ 旧 `POST /api/commands`（legacy，不自动执行）；旧「派发到 Lead」按钮保留可回退；
- 不改任务状态（Tasks 只读；详情通过 `GET /api/tasks/:id` 拉取）；
- 不引入框架/打包器/新依赖；不出现外部 harness 品牌；
- 不负责 daemon 数据语义：接口契约以 `src/daemon/README.md` 为准。

## 依赖

- 上游：`src/desktop/dev-server.ts`（提供 `/api/*` 与静态资源、注入 `window.__CHORUS_STATE__`）；`src/desktop/preload.ts`（`window.chorus.desktop` 只读信息）；
- 下游：S2 验收（S1 13 项 smoke + 五屏）；S3 队列/manual 派发验收。

## 设计取舍

- hash 路由：刷新/深链保持、无需服务端配合；`[data-nav]` 仍由 index.html 静态渲染，保证 S1 smoke 的 navCount/navLabels 不回归；
- 原生 ES module：`<script type="module" src="/app.js">`，浏览器直接加载，无构建链；
- 所有屏幕渲染为字符串，由 app.js 挂载；三态统一 loading/error/empty，API 失败不白屏；
- S3-3c 拆分 `command-view.js` / `runtime-ui.js` / `render-utils.js`，保持 `views.js`/`app.js` ≤300 行；Command 屏提交成功后局部刷新命令列表 + 队列 banner，不猜测执行结果。

## 约束

- 新文件源码 ≤300 行；保持 S1 选择器（`[data-nav]`、`[data-testid=brand-icon]`、`[data-testid=shell-footer]`、`MVP 常驻工作区 chorus`、`localhost:<port>` 页脚）；
- 页面无外部 harness 名称/图标/字样；不改 `main.ts`/`dev-server.ts`/`daemon`（本目录之外的写域）；
- 已知限制：无分页（任务/命令全量）、无搜索/排序、无浏览器自动化测试（静态测试断言 S1 契约/API 路径/队列 UI 结构）；失败重试为“重发新 runtime 命令”，不是原命令自动重试。
