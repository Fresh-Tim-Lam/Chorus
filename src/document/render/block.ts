/**
 * block → HTML 旧入口：实际逻辑在 `render/reading.ts`；保留函数签名与 HTML 契约。
 */
import type { BlockNode } from '../ast/types.js';
import type { RenderOptions } from './inline.js';
import { renderBlock as renderReadingBlock, renderDocumentHtml as renderReadingHtml, renderReadingDocument, type ReadingDocument } from './reading.js';

export function renderBlock(block: BlockNode, options: RenderOptions = {}): string {
  return renderReadingBlock(block, options);
}

export function renderDocumentHtml(ast: Parameters<typeof renderReadingHtml>[0], options: RenderOptions = {}): string {
  return renderReadingHtml(ast, options);
}

export { renderReadingDocument, type ReadingDocument };
