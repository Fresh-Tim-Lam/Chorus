# src/desktop/renderer/shell/ — UI-25 最小壳

> **状态**：UI-25 实现中（task-107）；旧 7 nav/固定页面不挂载，旧模块保留待 UI-29 清理。

## 职责

- `shell.js`：activity bar 两入口、Workspace 左栏展开/折叠、Agent/Files 页签、主区动态 tab 占位与空态、Architecture 空页、旧 hash 重定向提示；
- `shell.css`：最小壳布局（48px activity bar、240–320 侧栏、34px tab 条），不承载旧屏样式。

## 边界

- 不实现主区对话/文件/架构图内容（UI-26/27/28）；不调用 daemon API；不加载旧 views/decisions/sessions/files 屏；
- 不接管 F12/devtools、主题 token、批注注入（由 main/index 保留）；不新增旧 7 nav。

## 依赖

- `../ui/primitives.js` 的图标工厂、`../ui/tokens.css`/`base.css` 的 token/base；
- 浏览器 DOM/History API；无第三方框架。

## 设计取舍

- 用 48px activity bar + 单层 Workspace 侧栏替代旧 7 nav；主区无默认 tab，避免“打开即有 dashboard”；
- 旧路由只做 hash 映射/瞬态 toast，不保留旧 DOM；文件拆到 `shell/` 子目录，避免 renderer 根直接源码增长。

## 约束

- 新文件源码 ≤300 行；无默认装饰/底部 status/footer；空态只一行“从左侧选择”；
- 不打印 secret；F12/主题/批注不回归；旧页面在 UI-29 前不挂载。
