# source-map —— 源码范围与块映射

## 职责

- `index.ts`：把 AST block 展平为 `SourceMapEntry[]`（blockId/type/range/lineCount/text）；
- 提供 `getBlockAtLine`/`getBlockAtOffset`/`findBlockAtLine`/`findBlockAtOffset`/`sourceForBlock`；
- 供预览 DOM 的 data-* 与未来 IDE 源码↔预览同步使用。

## 边界

- 不做 DOM 操作、不做编辑器跳转、不做 inline 级坐标；
- 不持久化（source map 由调用方持有）。

## 依赖

- `../types`（SourceRange/SourceMap/BlockNode），纯函数。

## 设计取舍

- 行号 1-based、offset 0-based；range 与原源码切片一致，便于高亮；
- 嵌套 block（引用/列表项内 paragraph）也进入 map，但容器与子块范围会重叠，查找按展平顺序返回首个命中；
- 后续同步协议可在此扩展 `mapDomToSource`，不改 block id 契约。

## 约束

- 新映射必须补覆盖/空文档/大文件边界测试；
- 不依赖浏览器 DOM 或 Node 文件系统。
