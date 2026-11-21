/**
 * 块节点 → Markdown 源码（单块）。
 *
 * 空行/块间距由 `index.ts` 统一处理；本文件只生成块自身字节。
 * 生成策略：保真字段存在时逐字节还原；缺省时输出规范形式（canonical），
 * 且 canonical 必须保证「重解析后语义等价」（code fence 按内容选择足够长度）。
 */
import type { LineEnding } from '../../../ast/document.js';
import type { BlockNode, ListBlock, ListItem } from '../../../ast/types.js';
import type { FrontmatterBlock, TableBlock } from '../../../ast/reading-types.js';
import { generateInlineNodes } from './inline.js';

export interface GenerateContext {
  lineEnding: LineEnding;
}

/** canonical 围栏：长度必须大于代码内容中最长反引号串。 */
export function canonicalFenceFor(code: string): string {
  let longest = 0;
  let run = 0;
  for (const char of code) {
    if (char === '`') {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
  }
  return '`'.repeat(Math.max(3, longest + 1));
}

function codeLinesOf(block: BlockNode & { type: 'codeBlock' }): string[] {
  if (block.codeLines) return block.codeLines;
  return block.code === '' ? [] : block.code.split('\n');
}

function generateCodeBlock(block: BlockNode & { type: 'codeBlock' }, ctx: GenerateContext): string {
  const eol = ctx.lineEnding;
  const fence = block.fence ?? canonicalFenceFor(block.code);
  const indent = block.indent ?? '';
  const info = block.info ?? block.lang;
  const lines: string[] = [`${indent}${fence}${info}`];
  for (const codeLine of codeLinesOf(block)) lines.push(codeLine);
  if (block.closed !== false) lines.push(block.closingFence ?? `${indent}${fence}`);
  return lines.join(eol);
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
  const taskPrefix = item.task ? `[${item.task.checked ? 'x' : ' '}] ` : '';
  return `${item.indent ?? ''}${marker}${markerSpace}${taskPrefix}${content}`;
}

function generateList(block: ListBlock, ctx: GenerateContext): string {
  return block.items
    .map((item, index) => generateListItem(item, block.ordered, block.start + index, ctx))
    .join(ctx.lineEnding);
}

export function generateTable(block: TableBlock, ctx: GenerateContext): string {
  if (block.raw !== undefined) return block.raw;
  const renderRow = (cells: TableBlock['header']['cells']): string => `| ${cells.map((cell) => generateInlineNodes(cell.children, ctx)).join(' | ')} |`;
  const delimiter = block.alignments.map((alignment) => alignment === 'center' ? ':---:' : alignment === 'right' ? '---:' : alignment === 'left' ? ':---' : '---').join(' | ');
  return [renderRow(block.header.cells), `| ${delimiter} |`, ...block.rows.map((row) => renderRow(row.cells))].join(ctx.lineEnding);
}

export function generateBlock(block: BlockNode, ctx: GenerateContext): string {
  switch (block.type) {
    case 'heading': {
      const indent = block.indent ?? '';
      const separator = block.separator ?? ' ';
      const content = generateInlineNodes(block.children, ctx);
      return `${indent}${'#'.repeat(block.level)}${separator}${content}${block.closingHashes ?? ''}`;
    }
    case 'paragraph':
      return generateInlineNodes(block.children, ctx);
    case 'codeBlock':
      return generateCodeBlock(block, ctx);
    case 'blockquote':
      return generateBlockquote(block, ctx);
    case 'list':
      return generateList(block, ctx);
    case 'thematicBreak':
      return block.marker ?? '---';
    case 'frontmatter':
      return (block as FrontmatterBlock).raw;
    case 'table':
      return generateTable(block, ctx);
  }
}
