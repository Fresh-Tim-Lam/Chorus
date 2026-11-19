# position —— source ↔ AST ↔ rendered 三坐标映射

## 职责

- `source.ts`：源码坐标换算（绝对 offset ↔ `{line, column}`）；
- `ast.ts`：AST 位置索引（block/inline range 查询；`blockById` **递归**包含嵌套 block）；
- `rendered-text.ts`：block/item 的预览纯文本（与 DOM `textContent` 口径对齐）；
- `rendered.ts`：rendered 偏移 ↔ source 偏移双向映射；
- `structure.ts`：**无需源码**的结构合法性检查（range 有序、父子包含、兄弟不重叠、raw 长度一致），供映射前置守卫与 `validate/` 复用；
- `index.ts`：文档级双向映射便利 API。

## 边界

- **不做** DOM 操作：tsconfig 的 `lib` 无 DOM 类型；DOM 侧通过 renderer 输出的 `data-block-id` / `data-src-*-offset` 锚点 + `renderedTextForBlock()` 自行取偏移后调用本模块。
- **不做**解析/渲染；不校验源码内容（那是 `validate/` 的职责，需要 source）。
- 不处理绕过 AST 的「裸文本编辑」。

## 依赖

- 上游：`contract/range.ts`、`ast/`（节点类型与遍历）；
- 下游：`compiler/readonly.ts`、`validate/`、未来桌面适配层。

## 设计取舍

- **range 是唯一位置事实源**：映射退化为查找/线性扫描，节点类型增减不影响位置公式。
- **越界一律 `undefined`（不 clamp）——仅限 source/rendered 换算函数**：`renderedToSourceOffset` / `sourceToRenderedOffset` / `renderedOffsetToSource` 对超出 `[0, renderedLength]` / `[block.range.startOffset, block.range.endOffset]` 的入参返回 `undefined`；结构非法（缺 range、start>end、父子越界、兄弟重叠、raw 长度不符）同样返回 `undefined`，由 `validateDocumentRanges(ast, source)` 报告具体问题。
- **结构索引查询不做结构守卫（M4-R4 裁决 B）**：`buildPositionIndex(...).blockAtOffset/blockAtLine/inlineAtOffset/blockById/inlineEntriesForBlock` 是**结构查询**而非坐标换算，命中即返回（不校验结构、不返回 undefined）。使用方若需要「结构非法 ⇒ 不算数」，必须先跑 `validateDocumentRanges`；本模块不把索引变成 validator。
- **不声称能凭空检测篡改**：无源码的映射只能发现**结构非法**；「range 与源码字节不一致」必须由 `validate/` 拿 source 校验。
- rendered 偏移采用纯文本口径（lineBreak 计 0 字符；列表项/引用子块之间不插分隔符）；渲染坐标不表示 Markdown 定界符 ⇒ `rendered → source → rendered` 恒等（含转义文本），`source → rendered → source` 在内容字符上恒等（含被转义字符：`a \*q` 的 offset 3='*' → rendered 2='*'）。反斜杠本身是「一对二」边界：映射到它转义的 rendered 字符，但不承诺在反斜杠位置 `source→rendered→source` 恒等。
- 嵌套 block 递归进 `blockById`：renderer/source-map/position 三方对嵌套 block id 的契约一致（映射以各自 block 容器为坐标系）。
- 列表项边界（rendered 偏移等于上一项末尾）优先归属**下一项开头**。

## 约束

- 文件 ≤300 行（L12）；本目录单文件目标 ≤200 行；
- **所有 source/rendered 坐标换算函数**（`renderedToSourceOffset` / `sourceToRenderedOffset` / `renderedOffsetToSource`）对越界/结构非法必须返回 `undefined`，不得返回近似值；**结构索引查询**（`blockAtOffset` / `blockAtLine` / `inlineAtOffset` / `blockById` / `inlineEntriesForBlock`）按 M4-R4 裁决 B 命中即返回，结构校验由 `validateDocumentRanges` 负责——两类 API 的承诺不同，不得混用验收口径；
- 任何映射语义变化必须同步本 README、`validate/` 与测试。
