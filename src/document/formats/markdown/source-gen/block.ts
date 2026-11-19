/**
 * 块节点 → Markdown 源码（单块）。
 *
 * 空行/块间距由 `index.ts` 统一处理；本文件只生成块自身字节，优先使用保真字段。
 */
import type { LineEnding } from '../../../ast/document.js';
import type { BlockNode, ListBlock, ListItem } from '../../../ast/types.js';
import { generateInlineNodes } from './inline.js';

export interface GenerateContext {
  lineEnding: LineEnding;
}

function generateCodeBlock(block: BlockNode & { type: 'codeBlock' }, ctx: GenerateContext): string {
  const indent = block.indent ?? '';
  const fence = block.fence ?? '```';
  const info = block.info ?? block.lang;
  const opener = `${indent}${fence}${info}`;
  if (block.code === '' && block.closed !== true) return opener;
  const lines = [opener, block.code];
  if (block.closed !== false) lines.push(`${indent}${fence}`);
  return lines.join(ctx.lineEnding);
}

function generateBlockquote(block: BlockNode & { type: 'blockquote' }, ctx: GenerateContext): string {
  const inner = block.children.map((child) => generateBlock(child, ctx)).join(ctx.lineEnding);
  const prefixes = block.prefixes;
  const lines = inner.split(ctx.lineEnding);
  if (lines.length === 1 && lines[0] === '') return prefixes?.[0] ?? '> ';
  return lines.map((line, index) => `${prefixes?.[index] ?? '> '}${line}`).join(ctx.lineEnding);
}

function generateListItem(item: ListItem, ordered: boolean, fallbackNumber: number, ctx: GenerateContext): string {
  const marker = item.marker ?? (ordered ? `${fallbackNumber}.` : '-');
  const markerSpace = item.markerSpace ?? ' ';
  const content = item.children.map((child) => generateBlock(child, ctx)).join(ctx.lineEnding);
  return `${item.indent ?? ''}${marker}${markerSpace}${content}`;
}

function generateList(block: ListBlock, ctx: GenerateContext): string {
  return block.items
    .map((item, index) => generateListItem(item, block.ordered, block.start + index, ctx))
    .join(ctx.lineEnding);
}

export function generateBlock(block: BlockNode, ctx: GenerateContext): string {
  switch (block.type) {
    case 'heading': {
      const indent = block.indent ?? '';
      const separator = block.separator ?? ' ';
      return `${indent}${'#'.repeat(block.level)}${separator}${generateInlineNodes(block.children)}${block.closingHashes ?? ''}`;
    }
    case 'paragraph':
      return generateInlineNodes(block.children);
    case 'codeBlock':
      return generateCodeBlock(block, ctx);
    case 'blockquote':
      return generateBlockquote(block, ctx);
    case 'list':
      return generateList(block, ctx);
    case 'thematicBreak':
      return block.marker ?? '---';
  }
}
