# reading —— 阅读引擎适配层

## 职责

- `memoria-preview/`：EXP-002 B1 引擎的 feature flag、按需加载器与 FilePage 适配；默认 `memoria-vendor`，`s1a` 为显式回滚。

## 边界

- 不拥有预览渲染实现（在 `src/document/vendor/memoria-preview/`）；只做加载/开关/回退。
- 默认 vendor；显式 `s1a` 回滚时不加载 vendor/MathJax/Mermaid；不改 CSP。

## 依赖

- `src/document/vendor/memoria-preview/`（构建后 `/document/vendor/memoria-preview/index.js`）；
- `src/desktop/assets/reading/vendor/marked.min.js`（`/assets/reading/...` 只读路由）。

## 设计取舍

- 按需加载：默认 vendor 首次打开 Markdown 才加载 marked/入口；显式 s1a 时 loader 完全不执行。
- 失败回退：标记缺失/超时/加载失败 → FilePage 保留 S1a 结果，不白屏。

## 约束

- 所有外部 URL 必须过本地白名单；禁止内联脚本/eval/unsafe-inline 新增。

- [memoria-preview/README.md](memoria-preview/README.md)：flag/按需加载/回退。
