# render —— AST → 安全 HTML

## 职责

- `sanitize.ts`：URL 白名单（http(s)/mailto/相对/fragment；拒绝 javascript:/data:/vbscript: 与未知 scheme）；
- `inline.ts`：行内节点 → 转义 HTML；可选输出行内源码锚点（`data-src-start-offset`）；
- `block.ts`：block → HTML，输出 `data-block-id` / `data-src-start` / `data-src-end`（+ offset）作为预览↔源码映射锚点；
- `html.ts`：兼容 facade（旧 import 路径 `render/html.js` 的导出保持不变）。

## 边界

- **不做** DOM 操作（无 DOM 类型，纯字符串）；不执行脚本、不内联事件属性、不渲染 raw HTML；
- 不做 Markdown 解析（AST 是输入）；不做位置换算（`position/` 的职责，锚点只是数据）。

## 依赖

- 上游：`ast/`（节点类型）、`contract/`；
- 下游：`compiler/`（compileDocument 的 html 字段）、桌面 renderer（`/document/index.js`）。

## 设计取舍

- **默认不输出行内锚点**：既有多处 HTML 断言（`<strong>粗体</strong>`）依赖精确字符串；行内锚点由 `{ inlineAnchors: true }` 显式开启，供编辑/同步层使用，避免默认输出膨胀。
- 块级锚点始终输出（既有契约）：`data-block-id` + `data-src-start/end` 行号 + `data-src-start/end-offset` 绝对偏移，后者追加在行号之后，不破坏旧的精确子串断言。
- 白名单宁可少渲染：不安全链接只渲染文本，不渲染 `<a>`；raw HTML 一律转义为文本。
- 列表项的 `<li>` 也带 item 锚点（item id + 行范围），供列表内光标映射。

## 约束

- 文件 ≤300 行（L12），本目录每文件目标 ≤100 行；
- 任何新 HTML 输出必须经 `escapeHtml`/`sanitizeHref`，测试需含 XSS 变体（现有 `document-render.test.ts` 为回归基线）；
- 不 import DOM/Node 内置；不同步修改桌面 DOM 代码（跨域由 Lead 协调）。
