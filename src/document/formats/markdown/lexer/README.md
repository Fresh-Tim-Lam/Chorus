# lexer —— Markdown 词法：行切分、块扫描、行内 token

## 职责

- `lines.ts`：源码 → `SourceLine[]`（1-based 行号、精确 offset、剥离 `\r`），并检测换行符风格与尾部换行数；
- `raw-types.ts`：块级扫描产物 `RawBlock` / `RawSegment` 契约（带 `gapBefore`、前缀、围栏、标记等保真字段）；
- `block.ts`：块级扫描编排（空行 gap、heading/fence/quote/list/hr 分派、paragraph 聚合）；
- `block-scanners.ts`：围栏代码、引用、列表三类「多行块」的扫描细节；
- `inline.ts`：行内 token 化（text / escape / lineBreak / code / link / delimiter），保留 `raw` 与绝对 offset。

## 边界

- **不**构造 AST（`parser/` 的职责）、**不**生成源码、**不**做渲染；
- 不做完整 CommonMark（表格、图片、嵌套列表、setext、引用式链接、HTML 块等由能力矩阵声明为 unsupported/degraded）；
- 不 import DOM/Node 内置。

## 依赖

- 上游：`contract/range.ts`（`SourceRange`）、`ast/text.ts`（转义字符集）；
- 下游：`parser/`、`source-gen/`（仅类型）、测试。

## 设计取舍

- **块级扫描产出「保真原始数据」而不是 AST**：每行都保留 `RawSegment{text,startOffset,endOffset}`，让 parser/inline 能在**不重新拼字符串**的前提下给每个 inline 节点写绝对 offset——这是双向映射精度的前提。
- inline token 化与 AST 构造分离：token 只表达「这里有什么词法结构」，delimiter 配对留给 parser（`inline/emphasis.ts`），避免把语义判断塞进词法层。
- 空行不产生 token/块：`gapBefore` 由块扫描器累计，交给 AST 的 block 字段。
- 不闭合并围栏按「到文末均为代码」处理（与现有行为一致，不抛错）。

## 约束

- 文件 ≤300 行（L12），本目录单文件目标 ≤200 行；
- 所有 offset 均为**原始 source 的 UTF-16 绝对偏移**；CRLF 的 `\r` 计入行尾、不计入内容；
- 新增词法结构必须同步 `capabilities/` 矩阵与 `source-gen/`，并补 round-trip 测试。
