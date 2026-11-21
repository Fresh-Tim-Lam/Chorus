# lexer —— Markdown 词法：行切分、块扫描、行内 token

## 职责

- `lines.ts`：源码 → `SourceLine[]`（1-based 行号、精确 offset、剥离 `\r`），换行符风格/尾部换行计数；
- `raw-types.ts`：块级扫描产物契约（带 `gapBefore/gapText`、围栏/前缀/标记等保真字段；含旧名 `RawListItem` 别名）；
- `block.ts`：块级扫描编排（空行 gap 原文、heading/fence/quote/list/hr 分派、paragraph 聚合、文件尾 `trailingText`）；
- `block-scanners.ts`：围栏代码（opener/closing 原文）、引用（逐行前缀）、列表（标记/缩进/序号/懒惰续行）扫描；
- `inline.ts`：行内 token 化（text / escape / lineBreak / code / link / delimiter），保留 `raw` 与绝对 offset/行号；跨行 token 的换行按文档 `lineEnding` 输出真实 `\r\n` 或 `\n`。

## 边界

- **不**构造 AST（`parser/`）、**不**生成源码（`source-gen/`）、**不**渲染；
- 不做完整 CommonMark（表格、图片、嵌套列表、setext、引用式链接、HTML 块等由能力矩阵声明为 degraded/unsupported）；
- 不 import DOM/Node 内置。

## 依赖

- 上游：`contract/range.ts`、`ast/{document,text}.js`；
- 下游：`parser/`、测试。

## 设计取舍

- **块级扫描产出「保真原始数据」而不是 AST**：每行保留 `RawSegment{text,line,startOffset,endOffset}`，让 parser 不重新拼串即可给 inline 节点写绝对 offset——双向映射精度的前提。
- **CRLF 真值**：换行 token 的 `raw`/range 使用真实换行符（`\r\n` 长度 2），文档尾部用 `source.slice(lastBlockEnd)` 原样保存（含空白空行），避免「只数 `\n`」导致的尾随空行丢失。
- 围栏代码保存 opener 与 closing 的**原文整行**与代码行数组（`[]` ≠ 一行空行），空围栏不靠拼接猜测。
- inline token 化与 AST 构造分离：token 只表达词法结构，delimiter 配对在 `parser/inline/emphasis.ts`。
- 不闭合并围栏按「到文末均为代码」处理（不抛错），其尾部空行伪影剥离后交给 `document.trailingText`。

## 约束

- 文件 ≤300 行（L12），本目录单文件目标 ≤200 行；
- 所有 offset 均为**原始 source 的 UTF-16 绝对偏移**；CRLF 的 `\r` 计入行尾、不计入内容；
- 新增词法结构必须同步 `capabilities/`、`source-gen/`，并补 round-trip 测试（含 CRLF/空行变体）。

## 阅读增强（task-196 S1a）
- [`reading-scanners.ts`](reading-scanners.ts)：识别文件头 YAML frontmatter 与 GFM 表格；table 只产出原始 cell 文本/offset 与对齐，不构造 AST。
- frontmatter 仅在文件第一行 `---` 且存在闭合 `---`/`...` 时生效；未闭合时按原文普通块保留（不静默吞内容）。
- 表格数据行遇到空行/无管道行即结束；单元格内联仍交给 parser。
