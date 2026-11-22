# memoria-preview —— B1 vendor 阅读骨架

## 职责

- EXP-002/B1 实验阅读引擎：把 Memoria `markdown-preview.js` 的**标题/段落/代码/列表**基础骨架拆成 ≤300 行/文件的 ESM 模块。
- 与 S1a 并存：默认 `reading.engine=s1a`；只有实验开关显式开启时，FilePage 才按需加载本目录构建产物。

## 边界

- 本切片不加载 MathJax/Mermaid/图片/高亮，不含 mapper/edit-handler/app.js。
- 不替换 `compileDocument` 契约；sourceMap 只做 block 级 bridge（`data-chorus-block-id`/`data-src-start-line`），精确选区 B3 再做。
- 不改 Chorus CSP、不写内联脚本、不引 CDN。

## 依赖

- 浏览器全局 `marked` v15.0.12，由 [`src/desktop/renderer/reading/memoria-preview/loader.js`](../../../desktop/renderer/reading/memoria-preview/loader.js) 从 `/assets/reading/vendor/marked.min.js` 按需加载。
- 由 `/document/vendor/memoria-preview/index.js` 构建路由动态 import；不进入 `/document/index.js` 默认加载。

## 设计取舍

- 按 Memoria `splitSourceBlocks → renderBlock → attachLineAttrs` 流程保留 block 级结构，但用 Chorus 安全 renderer 清洗 raw HTML/URL。
- 上游原文件 2544 行不整体搬运；本切片只取基础骨架，Math/Mermaid 留给 B2。
- 许可/来源逐文件头 + `UPSTREAM.md` + AGPL/MIT NOTICE，用户 D-107 已接受 AGPL 风险。

## 约束

- 新源码 ≤300 行/文件；不得手改 marked 产物；安全一票否决（XSS/executable=0）。

- [2/README.md](b2/README.md)：MathJax/Mermaid/highlight/normalize 的 B2 模块。
