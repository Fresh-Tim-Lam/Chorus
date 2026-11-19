# Markdown 适配器（MVP 子集）

## 职责

- `lexer.ts`：源码行扫描为带范围 RawBlock（标题/段落/围栏代码/引用/列表/分隔线）；
- `parser.ts`：RawBlock + 行内标记 → 带 block id/源码范围的 `DocumentAst`；
- `index.ts`：格式元数据、支持语法清单、`parseMarkdownDocument()` 适配入口。

## 边界

- 只覆盖 `MARKDOWN_SYNTAX.supported`；不支持 raw HTML/图片/表格/嵌套列表/缩进代码块/setext/reference links/autolinks/公式/Mermaid；
- 不做 AST→Markdown 回写（MVP 不编辑回写）；source-gen 的源码范围思想由 `source-map/` 承担；
- 行内 node 不单独带范围（MVP 只承诺 block 行范围）。

## 依赖

- `../../types`；`lexer.ts` 与 `parser.ts` 相互独立，`index.ts` 汇总；
- 参考 Memoria 的 lexer/parser 块级设计（见 [`../../UPSTREAM.md`](../../UPSTREAM.md)）。

## 设计取舍

- 行号 1-based、offset 0-based；block range 包含首行到末行内容（不含分隔空行）；
- 未闭合 fence 视为到文末的 code block，不抛错；坏 Markdown 尽量降级为 paragraph；
- 列表只做扁平；引用只做一层且内部按 paragraph 呈现。

## 约束

- 不 import Node 内置；新语法必须同步 `MARKDOWN_SYNTAX`、测试和本 README；
- 文件保持 ≤300 行；不从 Memoria 复制整个文件。
