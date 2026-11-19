# document —— 文档编译/预览能力

## 职责

- 把文档源码编译为与格式无关的 AST、安全 HTML 与源码范围映射（source map）；
- 首版提供 Markdown 适配器（`formats/markdown/`），供桌面 renderer 预览与未来 IDE 源码↔预览同步；
- 每个 block 带 1-based 行号 + 0-based offset 范围，HTML 写入 `data-block-id`/`data-src-start`/`data-src-end`。

## 边界

- **不是** Markdown 全实现：首版支持标题/段落/强调/行内代码/链接/围栏代码/单层引用/扁平列表/分隔线；
- **不做** raw HTML、图片、表格、嵌套列表、缩进代码块、公式、Mermaid、图谱、FSRS、编辑回写；
- 不按语言建顶层目录；未来代码语言解析属于 `src/code-intel/languages/<lang>/`；
- 不碰 daemon/工作区持久化；纯函数、浏览器安全（不 import Node 内置）。

## 依赖

- 仅依赖本目录内的纯 TS/JS；不引入第三方解析器、不 import `node:fs`/`node:path`；
- renderer 通过构建产物 `/document/index.js` 使用（dev-server 只读静态路由）；
- 上游参考：Memoria 编译器子集（见 [`UPSTREAM.md`](UPSTREAM.md)）。

## 设计取舍

- **能力切分**而非格式/语言切分：`compiler/` 编排、`formats/markdown/` 适配、`render/` 安全输出、`source-map/` 定位；
- block/inline AST 保留稳定类型与 block id，先满足定位；不做完整 CommonMark；
- 所有 HTML 由转义字符串生成，链接做协议白名单，宁可少渲染也不放开 raw HTML；
- 大小上限默认 256 KiB，UTF-8 字节计；空输入返回空文档，坏输入不伪造成功。

## 约束

- 新文件 ≤300 行（L12）；修改既有文件遵守棘轮；
- 支持语法以 [`formats/markdown/index.ts`](formats/markdown/index.ts) 的 `MARKDOWN_SYNTAX` 为唯一清单，新增必须补测试/README；
- 移植/借鉴 Memoria 代码必须保留 [`UPSTREAM.md`](UPSTREAM.md) 的来源与 AGPL-3.0 许可说明。
