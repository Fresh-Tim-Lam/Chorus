# parser —— RawBlock/inline token → AST

## 职责

- `index.ts`：`parseMarkdown(source)` 编排（lexer → block → DocumentAst，含 `gapBefore/gapText`/`trailingText`/`lineEnding`）与 `parseInlineMarkdown` 兼容入口；
- `context.ts`：block id 分配器 + 文档 `lineEnding`（跨行 inline 的换行 raw/range 需要）；
- `block/`：块级 AST 构造，按块类型一文件（heading/paragraph/code/quote/list/thematic）；
- `inline/`：行内 AST 构造——delimiter 配对（emphasis）、文本合并（text）、链接子节点（link）。

## 边界

- **不**切分源码/识别块边界（`lexer/`）；**不**生成源码（`source-gen/`）、**不**渲染；
- 只覆盖能力矩阵 `capabilities/` 声明的语法；未支持语法按原文降级为 text，不静默丢内容。

## 依赖

- 上游：`lexer/`（RawBlock/inline token）、`ast/`（节点工厂 + 转义解码）、`contract/`；
- 下游：`source-gen/`、`position/`、`validate/`、`compiler/`、测试。

## 设计取舍

- **parser 只做「token → 节点 + 写 range」**：所有位置信息来自 lexer 的绝对 offset/行号，parser 不做字符串查找或重新拼接。
- delimiter 配对用「同 marker 栈式最近配对」而非复杂 CommonMark 规则；未配对标记降级为 text。
- 图片等未支持语法在 lexer 层整体降级为 text（原文可见），parser 不凭空造节点。
- `.lineEnding` 透传到 inline 解析/生成：CRLF 文档的跨行段落/引用/列表的 lineBreak raw/range 与源码一致。
- block id 分配顺序与旧实现保持一致（`b1…`；list 先分配块 id 再逐项分配 item 段落 id），保证既有 `data-block-id` 断言不回归。

## 约束

- 文件 ≤300 行（L12），本目录单文件目标 ≤120 行；
- 每个 block/inline 节点**必须**填 `range`（parser 产出不变量）；缺 range 只允许出现在手写 AST；
- 新增语法必须同时补 `capabilities/`、`source-gen/` 生成与 round-trip 测试。
