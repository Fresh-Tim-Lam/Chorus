# source-gen —— AST → Markdown 源码

## 职责

- `index.ts`：`generateDocument(ast)` 编排（block 间空行 `gapBefore`/`gapText`、文末 `trailingText`、换行符风格）；
- `block.ts`：单块生成（heading/paragraph/code/quote/list/thematic），按 AST 保真字段还原原文前缀；canonical 围栏按代码内容选择足够长度；
- `inline.ts`：行内节点生成（text 的 `raw`、各类 delimiter、code span、link），跨行换行按 `ctx.lineEnding` 输出。

## 边界

- **不**解析、**不**渲染、**不**做编辑语义；
- 不保证「任意手写 AST」都能生成可再解析的 Markdown（见约束）；parse→generate 的逐字节往返是 P0 的硬契约（LF / 统一 CRLF）。

## 依赖

- 上游：`ast/`（节点类型）、`contract/`；
- 下游：`validate/`（顶层 block 字节重建比对）、未来编辑层（P1 增量回写）、测试。

## 设计取舍

- **优先保真字段，其次规范形式**：parser 填了 `raw`/`delimiter`/`fence`/`closingFence`/`codeLines`/`prefixes`/`marker`/`gapText`/`trailingText` 时逐字节还原；字段缺省（编辑后的新节点）时输出规范 Markdown——两条路径都测试，避免「只靠 raw 回显」的假 round-trip。
- **canonical code block 不是作弊路径**：删除围栏保真字段后，按代码内容最长反引号串 +1 选择围栏，保留 `closed` 语义（`closed === false` 则不补闭合围栏），保证「生成→重解析」代码内容与闭合状态语义等价。
- 空行不建 block：`gapBefore`/`gapText`/`trailingText` 逐字节还原（含仅空白字符的空行）；`trailingText` 缺失的旧 AST 退回 `trailingNewlines` 计数。
- 围栏/引用/列表跨行内容统一用 `lineEnding` 拼接，CRLF 文档输出 `\r\n`。
- 规范形式下 text 会转义行内特殊字符；「行首块级标记」的再解析风险属 P1 编辑层职责，本层声明为已知限制。

## 约束

- 文件 ≤300 行（L12），本目录每文件目标 ≤120 行；
- 新语法必须同时补 `parser/` 与 round-trip/canonical 测试；生成失败/丢内容必须让测试红，不静默返回空串；
- 不得引入依赖；不 import DOM/Node 内置。

## 阅读增强（task-196 S1a）
- table/frontmatter 有 `raw` 时逐字节还原原文；编辑后无 raw 时按结构化 cell 生成 canonical 表格。
- nested list 按 item.children 递归生成；task list 在 marker 后补 `[ ] ` / `[x] `。
