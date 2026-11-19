/** source map 契约：block ↔ 源码范围，供 UI 显示范围与预览跳转。 */
import type { BlockNode } from '../ast/types.js';
import type { DocumentFormat } from '../contract/formats.js';
import type { SourceRange } from '../contract/range.js';

export interface SourceMapEntry {
  blockId: string;
  type: BlockNode['type'];
  range: SourceRange;
  lineCount: number;
  text: string;
}

export interface SourceMap {
  format: DocumentFormat;
  lineCount: number;
  blocks: SourceMapEntry[];
  getBlockAtLine(line: number): SourceMapEntry | undefined;
  getBlockAtOffset(offset: number): SourceMapEntry | undefined;
}
