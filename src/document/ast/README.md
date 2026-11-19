# ast —— 与格式无关的 AST 契约与遍历

## 职责

- 定义文档 AST 的 block/inline 节点类型（`types.ts`）、文档根与换行符契约（`document.ts`）；
- 提供节点工厂（`create.ts`）、转义/偏移换算（`text.ts`：`ESCAPABLE_CHARS`、raw↔value 偏移）与遍历/取文本/按路径取节点工具（`visit.ts`）；
- 每个 block 与每个 inline 节点都**可携带 `range`**：parser 总是填充，这是双向同步（source↔AST↔rendered）的唯一位置事实源。

## 边界

- **不**解析任何 Markdown 语法（那是 `formats/markdown/parser/` 的职责）；
- **不**渲染 HTML、**不**做字节/行号换算（分别属于 `render/`、`position/`）；
- 不持有原始 source 字符串：需要源码切片时由调用方传 source + range。

## 依赖

- 上游：`contract/range.ts`（`SourceRange`）、`contract/formats.ts`（`DocumentFormat`）；
- 下游：`formats/markdown/parser`、`source-gen`、`position`、`render`、`source-map`、`compiler`。

## 设计取舍

- **range 放在节点上**，而不是 Memoria 式「按节点类型推导前缀/后缀长度」：映射退化为查找，编辑后重解析也不会因格式公式漏项而漂移。
- **保真字段全部可选**（`delimiter`、`raw`、`marker`、`prefixes`…）：parser 填充 → source-gen 逐字节还原；编辑/手写 AST 缺省 → source-gen 输出规范形式。这样 AST 既保真又不过度绑死历史字节。
- **不新增 blankLine block**：空行用 block 的 `gapBefore` + document 的 `trailingNewlines` 表达，保持既有 `blocks.length` 契约与 block id 稳定。
- inline 节点 `range` 可选：手写 AST（测试/编辑构造）允许缺省，mapper 将其视为「不可映射」而不是伪造位置。

## 约束

- 文件 ≤300 行（L12），本目录单文件目标 ≤120 行；
- 节点类型名与字段是外部契约：只增不改名；删除/改语义必须走版本级决策；
- 不 import DOM/Node 内置；纯数据 + 纯函数，可在浏览器与 Node 运行。
