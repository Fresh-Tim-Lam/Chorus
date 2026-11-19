# validate —— 文档 range / 源码一致性校验

## 职责

- `ranges.ts` / `index.ts`：`validateDocumentRanges(ast, source)` —— 纯校验 API，返回 `RangeValidationIssue[]`（空数组 = 通过）：
  - 结构：缺 range、start>end、offset/行越界、兄弟重叠、父子越界、block 顺序、block id 与 **list item id** 重复；
  - 源码一致：text/inlineCode/link/lineBreak 的 range 切片必须等于 `raw`/`value`；顶层 block 的切片必须等于 source-gen 生成的字节（含围栏/标题/分隔线保真）；文档尾部 `trailingText` 必须与 source 一致；
  - 文档元数据：**document root `range`** 必须是整个源码（`[0, source.length]`、行 `1..max(1,lineCount)`；parser 总填充，缺失/非法/不一致都报）；每个顶层 block 的 **`gapBefore`/`gapText`** 必须与源码里的块间空行一致（`a\n\nb\n` 篡改 gap 会被报）。

## 边界

- **只读**：不改 AST、不改源码、不抛错（非法入参除外）；
- **不渲染、不映射**：位置映射在 `position/`；本层只回答「AST 与源码是否自洽」；
- **不是 POSITION 索引的守卫**：`buildPositionIndex` 的查询接口按结构命中返回（M4-R4 裁决 B）；需要结构非法即不算数时，先调用本 API；
- **不声称**能检测所有篡改：只覆盖已实现的确定性检查；「同时改写 raw+range+value」的语义篡改不在能力内。

## 依赖

- 上游：`ast/`、`contract/`、`position/{source,structure}`（结构检查复用）、`formats/markdown/source-gen/block`（顶层 block 字节重建比对）；
- 下游：`src/document/index.ts`（公共导出）、测试、未来编辑层保存前自检。

## 设计取舍

- 分成「结构检查（无需 source）」「源码一致检查」「文档元数据检查」三层：结构检查同时被 `position/` 用作映射前置守卫（结构非法 ⇒ 映射返回 `undefined`），避免两套判定；
- 顶层 block 用 **source-gen 输出 vs 源码切片**比对，是最高性价比的「AST 与字节自洽」证据：range 被篡改、字段被改、节点被删都会让两边不等；
- 嵌套 block / inline 的字节一致性通过「叶子节点 raw/value 切片比对 + 父子包含」覆盖，不重复为每种块写自定义比较器；
- gap 校验按「空白行原文 + EOL」重建块间区域并与源码切片比较，比较前把 `\r\n` 归一为 `\n`——混合换行属能力矩阵声明的降级，不升级为错误；
- root range 属新不变量（所有 AST 节点都有源码范围）：parser 总是填充，validator 把缺失也当问题；手写 AST 若需通过校验必须自行补 root range；
- 非目标（README 明示）：list item id 重复本轮**已实现**（低成本），但 item id 的 renderer/source-map 语义一致性属后续；未覆盖 raw+range+value 同时改写；不校验 mixed EOL。

## 约束

- 文件 ≤300 行（L12）；本目录单文件目标 ≤300 行；
- 新增 issue code 必须补负例测试（篡改/缺 range/越界/根 range/gap 各自至少一条）；
- 不 import DOM/Node 内置；不引入依赖。
