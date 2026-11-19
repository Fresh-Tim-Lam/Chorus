# source-map —— 源码范围与块映射（兼容层）

## 职责

- 把 AST block 展开为 `SourceMapEntry[]`（blockId / type / range / lineCount / 源码文本）；
- 提供按行、按 offset 的查询与源码切片（`findBlockAtLine` / `findBlockAtOffset` / `sourceForBlock` / `rangeLines`）；
- 是桌面预览范围面板与 `/document/index.js` 消费的稳定旧契约。

## 边界

- **不**维护独立位置数据：唯一事实源是 AST 节点上的 `range`（parser 填充）；本目录只是投影；
- **不做** source↔rendered 映射（那是 `position/` 的职责，能力更全）；不渲染 HTML。

## 依赖

- 上游：`ast/types.js`、`contract/range.js`；
- 下游：`compiler/index.ts`、桌面 renderer（`compiled.sourceMap.blocks`）。

## 设计取舍

- 保留旧 API 形状（`buildSourceMap(source, blocks, lineCount)`、`blocks: SourceMapEntry[]`），桌面 UI 零改动；
- 内部改用 `contract/range.ts` 的区间工具，避免与 `position/` 出现两套「包含」判断；
- 嵌套 block（引用内段落、列表项内段落）仍被展开进 `blocks`，顺序与旧实现一致（先父后子）。

## 约束

- 文件 ≤300 行（L12），本目录单文件目标 ≤90 行；
- `SourceMapEntry` 字段只增不改名；行号/offset 语义沿用 `contract/range.ts`；
- 新增位置能力优先加到 `position/`，本目录保持兼容薄层。
