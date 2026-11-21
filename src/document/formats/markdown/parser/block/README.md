# parser/block —— 块级 AST 构造

## 职责

- 按 `RawBlock.kind` 把 lexer 的原始块数据构造成 `BlockNode`；
- 每个块一文件：`heading` / `paragraph` / `code` / `quote` / `list` / `thematic`；
- `index.ts` 只做分派；`../context.ts` 提供 block id 分配器。

## 边界

- 不做行内语法解析（调用 `../inline/index.ts` 的 `parseInlineSegments`）；
- 不做块边界识别（`lexer/`），不生成源码/HTML；
- 不处理未支持块（lexer 已降级为 paragraph/text）。

## 依赖

- 上游：`../../lexer/raw-types.js`、`../../../../ast/create.js`、`../inline/index.js`；
- 下游：`../index.ts`（parseMarkdown 编排）。

## 设计取舍

- 一种块一个文件：新增块类型只加文件 + 分派一行，索引维护在文件级；
- 保真字段（heading 的 `closingHashes`、code 的 `fence/info`、quote 的 `prefixes`、list item 的 `marker/markerSpace/number`）在构造时原样透传到 AST，source-gen 才能逐字节还原；
- quote 的 inner paragraph、list item 的 inner paragraph 都**分配独立 id**（与旧实现一致），其 range 收窄到内容本身（不含 `>`/`- ` 前缀），便于光标映射。

## 约束

- 文件 ≤300 行（L12），本目录每文件目标 ≤60 行；
- 每个块必须填 `id`、`range`、`gapBefore`（parser 产出不变量）；
- 新增块类型必须同步 `capabilities/`、`source-gen/block.ts`、`render/block.ts`、`source-map` 测试。

## 阅读增强（task-196 S1a）
- `../../../../reading/table-block.ts`：GFM 表格 → `table` block（header/rows/alignments + 保留原文 `raw`）；cell 内联由统一 inline parser 解析。
- `../../../../reading/frontmatter-block.ts`：YAML frontmatter → `frontmatter` block（只保留原文，阅读层隐藏）。
- `list.ts`（委托 `../../../../reading/list-block.ts`）：按缩进构造嵌套 list/listItem；`- [ ]` / `- [x]` 解析为 item.task；item id 全局唯一。
