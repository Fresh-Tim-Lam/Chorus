/**
 * 源码映射（兼容实现，底层位置事实源是 AST 的 range）：DocumentAst block ↔ 源码行/offset 范围。
 *
 * 这是桌面预览「范围面板」与未来 IDE 源码↔预览同步的稳定接口：
 * block id 同时写入安全 HTML 的 data-*；行号 1-based、offset 0-based；
 * `text` 是源码原文切片，便于高亮/跳转。
 */
import type { BlockNode } from '../ast/types.js';
import type { SourceMap, SourceMapEntry } from './types.js';
import { rangeContainsLine, rangeContainsOffset, rangeLineCount, sourceTextForRange, type SourceRange } from '../contract/range.js';

function walkBlocks(blocks: BlockNode[], out: BlockNode[]): void {
  for (const block of blocks) {
    out.push(block);
    if (block.type === 'blockquote') walkBlocks(block.children, out);
    if (block.type === 'list') for (const item of block.items) walkBlocks(item.children, out);
  }
}

function makeEntry(source: string, block: BlockNode): SourceMapEntry {
  return {
    blockId: block.id,
    type: block.type,
    range: block.range,
    lineCount: rangeLineCount(block.range),
    text: sourceTextForRange(source, block.range),
  };
}

export function buildSourceMap(source: string, blocks: BlockNode[], lineCount: number): SourceMap {
  const flat: BlockNode[] = [];
  walkBlocks(blocks, flat);
  const entries = flat.map((block) => makeEntry(source, block));
  return {
    format: 'markdown',
    lineCount,
    blocks: entries,
    getBlockAtLine(line: number): SourceMapEntry | undefined {
      return entries.find((entry) => rangeContainsLine(entry.range, line));
    },
    getBlockAtOffset(offset: number): SourceMapEntry | undefined {
      return entries.find((entry) => rangeContainsOffset(entry.range, offset));
    },
  };
}

export function findBlockAtLine(map: SourceMap, line: number): SourceMapEntry | undefined {
  return map.getBlockAtLine(line);
}

export function findBlockAtOffset(map: SourceMap, offset: number): SourceMapEntry | undefined {
  return map.getBlockAtOffset(offset);
}

export function sourceForBlock(source: string, entry: SourceMapEntry): string {
  return sourceTextForRange(source, entry.range);
}

/** 供未来预览→源码跳转：把 range 转成 `{startLine,endLine}`（不依赖编辑器实现）。 */
export function rangeLines(range: SourceRange): { startLine: number; endLine: number } {
  return { startLine: range.startLine, endLine: range.endLine };
}
