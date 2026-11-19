# parser/inline —— 行内 AST 构造

## 职责

- `index.ts`：token 序列 → `InlineNode[]` 的递归构造（合并 text/escape、处理 code/link/lineBreak、消费 delimiter 配对）；
- `emphasis.ts`：delimiter 栈式配对（`pairDelimiters`），输出「开 token 下标 → 闭 token 下标」；
- `text.ts`：连续 text/escape token 合并为单个 text 节点（保持既有 AST 行为：转义折入 text，不新增 escape 节点）；
- `link.ts`：链接 token → link 节点（子节点由调用方递归解析链接文本）。

## 边界

- 不做词法扫描（`lexer/inline.ts`）；不构造 block；不渲染/生成源码；
- 不实现完整 CommonMark emphasis 规则（如 intraword `_`、多重嵌套的精确 flanking）；边界行为由测试钉死，未配对标记降级为 text。

## 依赖

- 上游：`lexer/inline.js`（token）、`ast/create.js`（工厂）、`ast/text.js`（转义解码）；
- 下游：`parser/block/*`、`parser/index.ts`。

## 设计取舍

- **delimiter 配对放在 parser 而不是 lexer**：词法只回答「这是什么标记」，语义（配对/嵌套）在 AST 层，便于独立测试与后续替换配对策略。
- text/escape 合并保持既有外部契约（旧测试断言节点类型序列），同时用 `raw` 保留转义源码，position 层据此可逆换算 value↔raw 偏移。
- 链接文本走独立 token 化递归（`tokenizeInlineText`），支持链接内强调；图片被 lexer 整体降级为 text，不会在这里被误当链接。
- 未配对 delimiter 生成 text 节点（内容不丢），超过 3 个连续标记按 `***`/`**`/`*` 分块配对。

## 约束

- 文件 ≤300 行（L12），本目录每文件目标 ≤120 行；
- 产出的每个 inline 节点必须带 `range`（parser 不变量）；
- 新增行内语法必须同步 `lexer/inline.ts`、`capabilities/`、`source-gen/inline.ts`、`render/inline.ts` 与测试。
