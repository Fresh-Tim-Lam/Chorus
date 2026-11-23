# memoria-preview —— FilePage 实验引擎适配

## 职责

- `flag.js`：解析 `reading.engine`（默认 `memoria-vendor`；`s1a` 为显式回滚）。
- `loader.js`：本地脚本白名单 + 按需加载 marked/entry + 超时/失败；无内联脚本、无 eval。

## 边界

- 不实现 HTML 渲染（vendor 入口在 `src/document/vendor/memoria-preview/`）。
- 不改 FilePage 的 compileDocument/sourceMap 契约；不碰 MathJax/Mermaid。

## 依赖

- `/assets/reading/vendor/marked.min.js`、`/document/vendor/memoria-preview/index.js`。

## 设计取舍

- 用 `script-src 'self'` 可覆盖的本地 `<script src>` 与动态 `import()`；不新增 CSP 放行。
- 加载器固定 URL/10s 超时；失败由 FilePage 回退 S1a。

## 约束

- 默认 vendor 按需加载；显式 `s1a` 不加载 vendor；加载/安全/性能失败回退 S1a。

- [3/README.md](b3/README.md)：B3 视图控制器（窗口化/Split/选区）。
