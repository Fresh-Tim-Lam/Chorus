# source-gen —— AST → Markdown 源码

## 职责

- `index.ts`：`generateDocument(ast)` 编排（block 间空行 `gapBefore`、文末 `trailingNewlines`、换行符风格）；
- `block.ts`：单块生成（heading/paragraph/code/quote/list/thematic），按 AST 保真字段还原原文前缀；
- `inline.ts`：行内节点生成（text 的 `raw`、各类 delimiter、code span、link）。

## 边界

- **不**解析、**不**渲染、**不**做编辑语义；
- 不保证「任意手写 AST」都能生成可再解析的 Markdown（见约束）；parse→generate 的逐字节往返是 P0 的硬契约。

## 依赖

- 上游：`ast/`（节点类型）、`contract/`；
- 下游：未来编辑层（P1 增量回写）、测试（round-trip）。

## 设计取舍

- **优先保真字段，其次规范形式**：parser 填了 `raw`/`delimiter`/`fence`/`prefixes`/`marker` 时逐字节还原；字段缺省（编辑后的新节点）时输出规范 Markdown——两条路径都测试，避免「只靠 raw 回显」的假 round-trip。
- 空行不建 block：用 `gapBefore`/`trailingNewlines` 逐字节还原，因此 `generate(parse(src)) === src`（能力矩阵内、LF/统一 CRLF）。
- 代码块用 `lineEnding` 拼接而不是硬编码 `\n`；未闭合围栏不补闭合（保留作者原文）。
- 规范形式下 text 会转义行内特殊字符；「行首块级标记」的再解析风险属 P1 编辑层职责，本层声明为已知限制。

## 约束

- 文件 ≤300 行（L12），本目录每文件目标 ≤120 行；
- 新语法必须同时补 `parser/` 与 round-trip 测试；生成失败/丢内容必须让测试红，不静默返回空串；
- 不得引入依赖；不 import DOM/Node 内置。
