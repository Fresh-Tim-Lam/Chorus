# src/desktop/renderer/shell/ — UI-25/26 最小壳与 Workspace 左栏

> **状态**：UI-25 壳 + UI-26 Agent/Files 左栏（task-107/108）；旧 7 nav/固定页面不挂载，旧模块保留待 UI-29 清理。

## 职责

- `shell.js`：activity bar 两入口、Workspace 左栏展开/折叠、Agent/Files 页签、主区动态 tab 占位与空态、Architecture 空页、旧 hash 重定向提示；提供 `chorus:open-tab` / `window.__CHORUS_SHELL__.open` 钩子；
- `shell.css`：最小壳与左栏列表布局（48px activity bar、240–320 侧栏、34px tab 条）；
- `agent-catalog.js`：P0 declared Agent family 静态 catalog（shared/workspace 两组，不接 `/api/team`、不伪造 live 状态）；
- `agent-list.js`：Agent 左栏列表（组折叠、选中、键盘、loading/empty/error/retry、点击 conversation 钩子）；
- Files 页复用 [`../ui/files-tree.js`](../ui/files-tree.js) 的现有树/API，不复制到主区。

## 边界

- 不实现主区 tab 管理器/分屏（UI-27）或架构图（UI-28）；Agent 点击只发 open 钩子，不替 UI-27 建 tab；
- Agent catalog 是声明式 P0，不消费 `/api/team`（开发团队 roster 语义不同）、不显示假绿点/实时状态；
- 不接管 F12/devtools、主题 token、批注注入（由 main/index 保留）；不新增旧 7 nav。

## 依赖

- `../ui/primitives.js` 图标、`../ui/files-tree.js` 文件树（`api.getWorkspaceTree`）、`../ui/tokens.css`/`base.css` token/base；
- 浏览器 DOM/History API；无第三方框架。

## 设计取舍

- 用 48px activity bar + 单层 Workspace 侧栏替代旧 7 nav；主区无默认 tab，避免“打开即有 dashboard”；
- Agent 列表数据与 DOM 渲染拆成 catalog/list 两文件，方便 UI-27/28 复用；Files 直接用现有 `mountFileTree`，避免第二套树；
- 旧路由只做 hash 映射/瞬态 toast，不保留旧 DOM；文件拆到 `shell/` 子目录，避免 renderer 根直接源码增长。

## 约束

- 新文件源码 ≤300 行；无默认装饰/底部 status/footer；空态只一行“从左侧选择”；
- Agent 点击事件 detail 为 `{kind:'conversation', id:'conversation:<id>', agentId, title, scope, workspaceId}`；文件为 `{kind:'file', id:'file:<path>', path, title}`；
- 不打印 secret；F12/主题/批注不回归；旧页面在 UI-29 前不挂载。
