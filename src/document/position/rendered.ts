import type { BlockNode, InlineNode, ListItem } from '../ast/types.js';
import { rawOffsetForValueOffset, valueOffsetForRawOffset } from '../ast/text.js';
import {
  renderedLengthOfInline,
  renderedTextForBlock,
  renderedTextForContainer,
  renderedTextForItem,
} from './rendered-text.js';
import { isValidContainer } from './structure.js';
function codeRawOffsetForValueOffset(raw: string, valueOffset: number): number {
  let value = 0;
  let index = 0;
  while (value < valueOffset && index < raw.length) {
    if (raw[index] === '\r' && raw[index + 1] === '\n') index += 2;
    else index += 1;
    value += 1;
  }
  return index;
}
function mapInlineRenderedToSource(node: InlineNode, local: number): number | undefined {
  const range = node.range;
  if (!range) return undefined;
  switch (node.type) {
    case 'text': {
      const raw = node.raw ?? node.value;
      return range.startOffset + rawOffsetForValueOffset(raw, Math.min(local, node.value.length));
    }
    case 'inlineCode': {
      const delimiterLength = node.delimiter?.length ?? 1;
      if (local <= 0) return range.startOffset + delimiterLength;
      if (local >= node.value.length) return range.endOffset;
      const raw = node.raw;
      if (raw !== undefined) {
        const rawLength = raw.length - delimiterLength * 2;
        const normalized = raw.slice(delimiterLength, delimiterLength + rawLength);
        return range.startOffset + delimiterLength + codeRawOffsetForValueOffset(normalized, local);
      }
      return range.startOffset + delimiterLength + local;
    }
    case 'lineBreak':
      return range.startOffset;
    default: {
      const length = renderedLengthOfInline(node);
      if (local < 0) return range.startOffset;
      if (local >= length) return range.endOffset;
      if (local === 0) {
        if (node.children.length === 0) {
          const openerLength = 'delimiter' in node && node.delimiter ? node.delimiter.length : 0;
          return range.startOffset + openerLength;
        }
        return mapNodesRenderedToSource(node.children, 0) ?? range.startOffset;
      }
      return mapNodesRenderedToSource(node.children, local) ?? range.endOffset;
    }
  }
}
function mapNodesRenderedToSource(nodes: InlineNode[], renderedOffset: number): number | undefined {
  let cursor = 0;
  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index];
    if (!node) continue;
    const length = renderedLengthOfInline(node);
    const inside = renderedOffset < cursor + length || (index === nodes.length - 1 && renderedOffset === cursor + length);
    if (inside) {
      const mapped = mapInlineRenderedToSource(node, renderedOffset - cursor);
      if (mapped !== undefined) return mapped;
    }
    cursor += length;
  }
  return undefined;
}
function mapBlocksRenderedToSource(blocks: BlockNode[], renderedOffset: number): number | undefined {
  let cursor = 0;
  for (const block of blocks) {
    const length = renderedTextForBlock(block).length;
    if (renderedOffset <= cursor + length) {
      const mapped = mapBlockRenderedToSource(block, renderedOffset - cursor);
      if (mapped !== undefined) return mapped;
    }
    cursor += length;
  }
  return undefined;
}
function mapItemsRenderedToSource(items: ListItem[], renderedOffset: number): number | undefined {
  let cursor = 0;
  const lastIndex = items.length - 1;
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    if (!item) continue;
    const length = renderedTextForItem(item).length;
    const inside = renderedOffset < cursor + length || (renderedOffset === cursor + length && index === lastIndex);
    if (inside) {
      const mapped = mapBlocksRenderedToSource(item.children, renderedOffset - cursor);
      if (mapped !== undefined) return mapped;
    }
    cursor += length;
  }
  return undefined;
}
function mapBlockRenderedToSource(block: BlockNode, renderedOffset: number): number | undefined {
  switch (block.type) {
    case 'heading':
    case 'paragraph':
      return mapNodesRenderedToSource(block.children, renderedOffset);
    case 'blockquote':
      return mapBlocksRenderedToSource(block.children, renderedOffset);
    case 'list':
      return mapItemsRenderedToSource(block.items, renderedOffset);
    case 'codeBlock':
    case 'thematicBreak':
    case 'frontmatter':
    case 'table':
      return undefined;
  }
}
export function renderedToSourceOffset(container: BlockNode | ListItem, renderedOffset: number): number | undefined {
  if (!isValidContainer(container)) return undefined;
  if (!Number.isFinite(renderedOffset) || renderedOffset < 0) return undefined;
  const length = renderedTextForContainer(container).length;
  if (renderedOffset > length) return undefined;
  if ('type' in container) {
    if (container.type === 'codeBlock' || container.type === 'thematicBreak' || container.type === 'frontmatter' || container.type === 'table') return undefined;
    return mapBlockRenderedToSource(container, renderedOffset);
  }
  return mapBlocksRenderedToSource(container.children, renderedOffset);
}
function mapInlineSourceToRendered(node: InlineNode, sourceOffset: number, renderedLength: number): number | undefined {
  const range = node.range;
  if (!range) return undefined;
  if (sourceOffset <= range.startOffset) return 0;
  if (sourceOffset >= range.endOffset) return renderedLength;
  switch (node.type) {
    case 'text': {
      const raw = node.raw ?? node.value;
      return Math.min(valueOffsetForRawOffset(raw, sourceOffset - range.startOffset), node.value.length);
    }
    case 'inlineCode': {
      const delimiterLength = node.delimiter?.length ?? 1;
      const raw = node.raw;
      if (raw !== undefined) {
        const normalized = raw.slice(delimiterLength, raw.length - delimiterLength);
        let value = 0;
        let index = 0;
        const target = sourceOffset - range.startOffset - delimiterLength;
        while (index < target && index < normalized.length) {
          index += normalized[index] === '\r' && normalized[index + 1] === '\n' ? 2 : 1;
          value += 1;
        }
        return Math.min(value, node.value.length);
      }
      return Math.max(0, Math.min(sourceOffset - range.startOffset - delimiterLength, node.value.length));
    }
    case 'lineBreak':
      return 0;
    default:
      return mapNodesSourceToRendered(node.children, sourceOffset) ?? renderedLength;
  }
}
function mapNodesSourceToRendered(nodes: InlineNode[], sourceOffset: number): number | undefined {
  let cursor = 0;
  for (const node of nodes) {
    const length = renderedLengthOfInline(node);
    const range = node.range;
    if (!range) {
      cursor += length;
      continue;
    }
    if (sourceOffset < range.startOffset) return cursor;
    if (sourceOffset <= range.endOffset) {
      const mapped = mapInlineSourceToRendered(node, sourceOffset, length);
      if (mapped !== undefined) return cursor + mapped;
    }
    cursor += length;
  }
  return cursor;
}
function mapBlocksSourceToRendered(blocks: BlockNode[], sourceOffset: number): number | undefined {
  let cursor = 0;
  for (const block of blocks) {
    const length = renderedTextForBlock(block).length;
    if (sourceOffset >= block.range.startOffset && sourceOffset <= block.range.endOffset) {
      const mapped = mapBlockSourceToRendered(block, sourceOffset);
      if (mapped === undefined) return undefined;
      return cursor + mapped;
    }
    cursor += length;
  }
  return undefined;
}
function mapItemsSourceToRendered(items: ListItem[], sourceOffset: number): number | undefined {
  let cursor = 0;
  for (const item of items) {
    const length = renderedTextForItem(item).length;
    if (sourceOffset >= item.range.startOffset && sourceOffset <= item.range.endOffset) {
      const mapped = mapBlocksSourceToRendered(item.children, sourceOffset);
      if (mapped === undefined) return undefined;
      return cursor + mapped;
    }
    cursor += length;
  }
  return undefined;
}
function mapBlockSourceToRendered(block: BlockNode, sourceOffset: number): number | undefined {
  switch (block.type) {
    case 'heading':
    case 'paragraph':
      return mapNodesSourceToRendered(block.children, sourceOffset);
    case 'blockquote':
      return mapBlocksSourceToRendered(block.children, sourceOffset);
    case 'list':
      return mapItemsSourceToRendered(block.items, sourceOffset);
    case 'codeBlock':
    case 'thematicBreak':
    case 'frontmatter':
    case 'table':
      return undefined;
  }
}
export function sourceToRenderedOffset(container: BlockNode | ListItem, sourceOffset: number): number | undefined {
  if (!isValidContainer(container)) return undefined;
  if (!Number.isFinite(sourceOffset)) return undefined;
  if (sourceOffset < container.range.startOffset || sourceOffset > container.range.endOffset) return undefined;
  if ('type' in container) {
    if (container.type === 'codeBlock' || container.type === 'thematicBreak' || container.type === 'frontmatter' || container.type === 'table') return undefined;
    return mapBlockSourceToRendered(container, sourceOffset);
  }
  return mapBlocksSourceToRendered(container.children, sourceOffset);
}
