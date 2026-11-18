# src/desktop/renderer/ — Chorus 五屏 MVP UI（S2-2）

> **用途**：Chorus 桌面壳里的五屏 UI（Workspace / Team / Tasks / Command / Timeline），消费 S2-1 daemon API，纯 HTML/CSS/ES module（无框架、无构建步骤）。
> **目标读者**：UI 实现者、验收者、S3 迁移者。
> **状态**：MVP（S2-2，2026-11-18）。只读展示 + 命令记录；不接真实 agent 调度。

## 职责

- [`index.html`](index.html)：壳骨架——品牌侧栏（`[data-testid=brand-icon]`、`MVP 常驻工作区 chorus`、5 个 `[data-nav]`）+ topbar + 屏幕容器 + `[data-testid=shell-footer]`；
- [`app.js`](app.js)：hash 路由（`#/workspace` `#/team` `#/tasks` `#/command` `#/timeline`）、每屏数据加载、三态切换、Command 提交与列表刷新；设置 S1 smoke 依赖的 `window.__CHORUS_RENDERER_READY__`；
- [`api.js`](api.js)：同源 `/api/*` fetch 封装（超时/错误归一化）；
- [`views.js`](views.js)：纯渲染函数（输入 API 数据 → HTML 字符串），所有动态内容经 `escapeHtml` 转义；
- [`styles.css`](styles.css)：品牌色板（#10201d / #f6ede1 / #e4572e / #f2a93b）与五屏样式。

## 边界

- 不实现调度/执行/审批：Command 只 POST 记录（pending），页面明确「只记录，待 S3 调度执行」；
- 不改任务状态（Tasks 只读；详情通过 `GET /api/tasks/:id` 拉取）；
- 不引入框架/打包器/新依赖；不出现外部 harness 品牌；
- 不负责 daemon 数据语义：接口契约以 `src/daemon/README.md` 为准。

## 依赖

- 上游：`src/desktop/dev-server.ts`（提供 `/api/*` 与静态资源、注入 `window.__CHORUS_STATE__`）；`src/desktop/preload.ts`（`window.chorus.desktop` 只读信息）；
- 下游：S2 验收（S1 13 项 smoke + 五屏）；S3 迁移后接入任务团队数据。

## 设计取舍

- hash 路由：刷新/深链保持、无需服务端配合；`[data-nav]` 仍由 index.html 静态渲染，保证 S1 smoke 的 navCount/navLabels 不回归；
- 原生 ES module：`<script type="module" src="/app.js">`，浏览器直接加载，无构建链；
- 所有屏幕渲染为字符串（`views.js`），由 app.js 挂载；三态统一 loading/error/empty，API 失败不白屏；
- Command 提交成功后只局部刷新命令列表 + 显示 `C-####`，不猜测执行结果。

## 约束

- 新文件源码 ≤300 行；保持 S1 选择器（`[data-nav]`、`[data-testid=brand-icon]`、`[data-testid=shell-footer]`、`MVP 常驻工作区 chorus`、`localhost:<port>` 页脚）；
- 页面无外部 harness 名称/图标/字样；不改 `main.ts`/`dev-server.ts`/`daemon`（本目录之外的写域）；
- 已知限制：无分页（任务/命令全量）、无搜索/排序、无浏览器自动化测试（静态测试断言 S1 契约与 API 路径）。
