import type { BlockNode, HeadingBlock, InlineNode, ListItem } from '../ast/types.js';
import type { SourceRange } from '../contract/range.js';
export interface Bounds {
  start: number;
  end: number;
}
export function isRangeWellFormed(range: SourceRange | undefined): range is SourceRange {
  return (
    range !== undefined &&
    Number.isFinite(range.startLine) &&
    Number.isFinite(range.endLine) &&
    Number.isFinite(range.startOffset) &&
    Number.isFinite(range.endOffset) &&
    range.startLine >= 1 &&
    range.endLine >= range.startLine &&
    range.startOffset >= 0 &&
    range.endOffset >= range.startOffset
  );
}
function inlineDelimiterLengths(node: InlineNode): { open: number; close: number } {
  switch (node.type) {
    case 'strong':
      return { open: node.delimiter?.length ?? 2, close: node.delimiter?.length ?? 2 };
    case 'emphasis':
      return { open: node.delimiter?.length ?? 1, close: node.delimiter?.length ?? 1 };
    case 'boldItalic':
      return { open: node.delimiter?.length ?? 3, close: node.delimiter?.length ?? 3 };
    case 'strikethrough':
      return { open: node.delimiter?.length ?? 2, close: node.delimiter?.length ?? 2 };
    case 'link':
      return { open: 1, close: 1 };
    default:
      return { open: 0, close: 0 };
  }
}
export function headingContentBounds(block: HeadingBlock): Bounds {
  const open = (block.indent?.length ?? 0) + block.level + (block.separator?.length ?? 1);
  const close = block.closingHashes?.length ?? 0;
  return { start: block.range.startOffset + open, end: Math.max(block.range.startOffset + open, block.range.endOffset - close) };
}
export function inlineContentBounds(node: InlineNode): Bounds {
  const { open, close } = inlineDelimiterLengths(node);
  return { start: node.range ? node.range.startOffset + open : 0, end: node.range ? node.range.endOffset - close : 0 };
}
export function expectedLengthOfLeaf(node: InlineNode): number | undefined {
  switch (node.type) {
    case 'text':
      return node.raw !== undefined ? node.raw.length : node.value.length;
    case 'inlineCode':
      return node.raw !== undefined
        ? node.raw.length
        : node.delimiter !== undefined
          ? node.delimiter.length * 2 + node.value.length
          : undefined;
    case 'lineBreak':
      return node.raw !== undefined ? node.raw.length : undefined;
    case 'link':
      return node.raw !== undefined ? node.raw.length : undefined;
    default:
      return undefined;
  }
}
export function isValidInlineSequence(nodes: InlineNode[]): boolean {
  let previousEnd = -1;
  for (const node of nodes) {
    if (!isRangeWellFormed(node.range)) return false;
    if (previousEnd > node.range.startOffset) return false;
    previousEnd = node.range.endOffset;
    const expected = expectedLengthOfLeaf(node);
    if (expected !== undefined && node.range.endOffset - node.range.startOffset !== expected) return false;
    if ('children' in node && Array.isArray(node.children) && node.children.length > 0) {
      const bounds = inlineContentBounds(node);
      let childEnd = bounds.start;
      for (const child of node.children) {
        if (!isRangeWellFormed(child.range)) return false;
        if (child.range.startOffset < bounds.start || child.range.endOffset > bounds.end) return false;
        if (child.range.startOffset < childEnd) return false;
        childEnd = child.range.endOffset;
      }
      if (!isValidInlineSequence(node.children)) return false;
    }
  }
  return true;
}
function areBlocksOrdered(blocks: BlockNode[]): boolean {
  let previousEnd = -1;
  for (const block of blocks) {
    if (!isRangeWellFormed(block.range)) return false;
    if (previousEnd > block.range.startOffset) return false;
    previousEnd = block.range.endOffset;
  }
  return true;
}
export function isValidBlockStructure(block: BlockNode): boolean {
  if (!isRangeWellFormed(block.range) || block.id === '') return false;
  switch (block.type) {
    case 'heading': {
      const bounds = headingContentBounds(block);
      if (bounds.start > bounds.end) return false;
      return block.children.every(
        (child) => isRangeWellFormed(child.range) && child.range.startOffset >= bounds.start && child.range.endOffset <= bounds.end,
      ) && isValidInlineSequence(block.children);
    }
    case 'paragraph':
      return (
        block.children.every(
          (child) =>
            isRangeWellFormed(child.range) &&
            child.range.startOffset >= block.range.startOffset &&
            child.range.endOffset <= block.range.endOffset,
        ) && isValidInlineSequence(block.children)
      );
    case 'codeBlock':
      return true;
    case 'thematicBreak':
      return true;
    case 'frontmatter':
      return true;
    case 'table': {
      const rows = [block.header, ...block.rows];
      return rows.every((row) => row.cells.every((cell) => isRangeWellFormed(cell.range) && cell.range.startOffset >= block.range.startOffset && cell.range.endOffset <= block.range.endOffset && isValidInlineSequence(cell.children)));
    }
    case 'blockquote': {
      if (!areBlocksOrdered(block.children)) return false;
      return block.children.every((child) => {
        if (!isRangeWellFormed(child.range)) return false;
        if (child.range.startOffset < block.range.startOffset || child.range.endOffset > block.range.endOffset) return false;
        return isValidBlockStructure(child);
      });
    }
    case 'list': {
      let previousEnd = -1;
      for (const item of block.items) {
        if (!isRangeWellFormed(item.range)) return false;
        if (item.range.startOffset < block.range.startOffset || item.range.endOffset > block.range.endOffset) return false;
        if (previousEnd > item.range.startOffset) return false;
        previousEnd = item.range.endOffset;
        if (!isValidItemStructure(item)) return false;
      }
      return true;
    }
  }
}
export function isValidItemStructure(item: ListItem): boolean {
  if (!isRangeWellFormed(item.range) || item.id === '') return false;
  let previousEnd = -1;
  for (const child of item.children) {
    if (!isRangeWellFormed(child.range)) return false;
    if (child.range.startOffset < item.range.startOffset || child.range.endOffset > item.range.endOffset) return false;
    if (previousEnd > child.range.startOffset) return false;
    previousEnd = child.range.endOffset;
    if (!isValidBlockStructure(child)) return false;
  }
  return true;
}
export function isValidContainer(container: BlockNode | ListItem): boolean {
  if ('type' in container) return isValidBlockStructure(container);
  return isValidItemStructure(container);
}
export function isValidBlockSequence(blocks: BlockNode[]): boolean {
  return areBlocksOrdered(blocks) && blocks.every(isValidBlockStructure);
}
