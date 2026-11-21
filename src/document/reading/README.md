# reading —— Markdown 阅读增强（S1a）

## 职责

- [`frontmatter-block.ts`](frontmatter-block.ts)：YAML frontmatter 原始块 → `frontmatter` AST（只保留原文，阅读隐藏）。
- [`table-block.ts`](table-block.ts)：GFM 表格 raw cell → `table` AST（header/rows/alignments + 保真 raw）。
- [`list-block.ts`](list-block.ts)：按缩进构造嵌套 list/listItem，识别 GFM task list 状态。

## 边界

- 只扩展阅读所需 AST 构造；基础 AST 类型/工厂仍在 `../ast/`，不重写内核。
- 不做 DOM、不做 HTML 渲染（渲染在 `../render/`），不做源码生成（`../formats/markdown/source-gen/`）。
- 不解析图片、数学、Mermaid；这些仍按 S1b 待拍板。

## 依赖

- `../ast/types.js` / `../ast/reading-types.js` / `../ast/create.js`；
- `../formats/markdown/lexer/raw-types.js` 的 raw 切片；
- `../formats/markdown/parser/context.js` 与 inline parser。

## 设计取舍

- 新增节点放独立 `reading-types.ts`，避免冻结的 `ast/types.ts` 增长；通过类型联合引入。
- 表格/列表的保真字段留在新模块，旧 parser 只做 dispatch；源码生成在 reading 实现中统一处理。
- 嵌套列表采用缩进栈构建，item id 全局唯一；task 状态只在识别到 `[ ]`/`[x]` 前缀时存在。

## 约束

- 源码 ≤300 行/文件；不新增第三方依赖；所有 raw 内容不丢、不做 HTML 注入。
