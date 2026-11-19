/**
 * position/ 聚合入口 + 文档级双向映射便利 API（只读）。
 *
 * 与 DOM 的契约：renderer 给每个 block 输出 `data-block-id`（及 `data-src-start-offset`），
 * DOM 侧收集容器 `textContent` 并用 `renderedOffsetToSource()` 换回源码 offset；
 * 反向用 `sourceOffsetToRendered()` 得到 `{blockId, offset}` 再在 DOM 中定位。
 */
export * from './source.js';
export * from './ast.js';
export * from './rendered.js';

import type { DocumentIndex } from './ast.js';
import { renderedTextForBlock, renderedToSourceOffset, sourceToRenderedOffset } from './rendered.js';

export interface DocumentRenderedPosition {
  blockId: string;
  /** 在 block 预览纯文本内的偏移（0-based）。 */
  offset: number;
  blockRenderedLength: number;
}

/** source 绝对 offset → 所在顶层 block 的 rendered 位置；无匹配返回 undefined。 */
export function sourceOffsetToRendered(index: DocumentIndex, sourceOffset: number): DocumentRenderedPosition | undefined {
  for (const block of index.ast.blocks) {
    if (sourceOffset < block.range.startOffset || sourceOffset > block.range.endOffset) continue;
    const offset = sourceToRenderedOffset(block, sourceOffset);
    if (offset === undefined) return undefined;
    return { blockId: block.id, offset, blockRenderedLength: renderedTextForBlock(block).length };
  }
  return undefined;
}

/** blockId + rendered 偏移 → 源码绝对 offset；未知 block 或 renderer 不可映射的块返回 undefined。 */
export function renderedOffsetToSource(index: DocumentIndex, blockId: string, renderedOffset: number): number | undefined {
  const block = index.blockById.get(blockId);
  if (!block) return undefined;
  return renderedToSourceOffset(block, renderedOffset);
}
