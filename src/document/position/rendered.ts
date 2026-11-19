/**
 * rendered 坐标（预览纯文本偏移）↔ source 坐标。
 *
 * 口径：rendered 文本 = DOM `textContent` 对齐的**纯文本**（不含 Markdown 标记）：
 * - text/inlineCode 计 value 长度；lineBreak 计 0（`<br>` 在 textContent 里不占字符）；
 * - list 的项之间、blockquote 的子块之间不插入分隔符（与 DOM textContent 一致）；
 * - codeBlock 的 rendered 文本是代码内容，但源码↔代码内部映射属 P1（返回 undefined）。
 *
 * 边界：容器定界符内外的 offset 映射到「容器起点/终点」；文本节点内部按 raw 解码可逆。
 * 节点缺 `range` ⇒ 返回 undefined（不伪造位置，也不允许「缺失即 0」式假通过）。
 */
import type { BlockNode, InlineNode, ListItem } from '../ast/types.js';
import { rawOffsetForValueOffset, valueOffsetForRawOffset } from '../ast/text.js';

export function renderedLengthOfInline(node: InlineNode): number {
  switch (node.type) {
    case 'text':
    case 'inlineCode':
      return node.value.length;
    case 'lineBreak':
      return 0;
    default:
      return node.children.reduce((sum, child) => sum + renderedLengthOfInline(child), 0);
  }
}

function renderedTextOfInline(node: InlineNode): string {
  switch (node.type) {
    case 'text':
    case 'inlineCode':
      return node.value;
    case 'lineBreak':
      return '';
    case 'link':
    case 'strong':
    case 'emphasis':
    case 'boldItalic':
    case 'strikethrough':
      return node.children.map(renderedTextOfInline).join('');
  }
}

export function renderedTextOfInlineNodes(nodes: InlineNode[]): string {
  return nodes.map(renderedTextOfInline).join('');
}

export function renderedTextForItem(item: ListItem): string {
  return item.children.map((child) => renderedTextForBlock(child)).join('');
}

/** block 的预览纯文本（与 DOM textContent 对齐，供 DOM 侧取 offset 后调用映射）。 */
export function renderedTextForBlock(block: BlockNode): string {
  switch (block.type) {
    case 'heading':
    case 'paragraph':
      return renderedTextOfInlineNodes(block.children);
    case 'blockquote':
      return block.children.map((child) => renderedTextForBlock(child)).join('');
    case 'list':
      return block.items.map((item) => renderedTextForItem(item)).join('');
    case 'codeBlock':
      return block.code;
    case 'thematicBreak':
      return '';
  }
}

// ── rendered → source ──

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
      // 与容器一致：渲染边界映射到内容起点（定界符只在 source 侧存在）。
      if (local <= 0) return range.startOffset + delimiterLength;
      if (local >= node.value.length) return range.endOffset;
      return range.startOffset + delimiterLength + local;
    }
    case 'lineBreak':
      return range.startOffset;
    default: {
      const length = renderedLengthOfInline(node);
      if (local < 0) return range.startOffset;
      if (local >= length) return range.endOffset;
      // 渲染坐标无法表示 Markdown 定界符：容器边界优先映射到**子内容**起点，
      // 这样 `rendered → source → rendered` 恒等（定界符位置只存在 source 侧）。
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
  return blocks.length > 0 ? blocks[blocks.length - 1]?.range.endOffset : undefined;
}

function mapItemsRenderedToSource(items: ListItem[], renderedOffset: number): number | undefined {
  let cursor = 0;
  const lastIndex = items.length - 1;
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    if (!item) continue;
    const length = renderedTextForItem(item).length;
    // 列表项边界：优先归属**下一项开头**（光标落在两项之间时更适合继续输入），
    // 仅最后一项包含「末尾」偏移。
    const inside = renderedOffset < cursor + length || (renderedOffset === cursor + length && index === lastIndex);
    if (inside) {
      const mapped = mapBlocksRenderedToSource(item.children, renderedOffset - cursor);
      if (mapped !== undefined) return mapped;
    }
    cursor += length;
  }
  return items.length > 0 ? items[items.length - 1]?.range.endOffset : undefined;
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
      return undefined;
  }
}

/** 容器（block 或 list item）rendered 偏移 → 源码绝对 offset。 */
export function renderedToSourceOffset(container: BlockNode | ListItem, renderedOffset: number): number | undefined {
  if ('type' in container) {
    if (container.type === 'codeBlock' || container.type === 'thematicBreak') return undefined;
    return mapBlockRenderedToSource(container, Math.max(0, renderedOffset));
  }
  return mapBlocksRenderedToSource(container.children, Math.max(0, renderedOffset));
}

// ── source → rendered ──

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
  let sawMissingRange = false;
  for (const node of nodes) {
    const length = renderedLengthOfInline(node);
    const range = node.range;
    if (!range) {
      // 缺 range 的节点无法证明 sourceOffset 不落在它内部 ⇒ 保守返回 undefined。
      sawMissingRange = true;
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
  return sawMissingRange ? undefined : cursor;
}

function mapBlocksSourceToRendered(blocks: BlockNode[], sourceOffset: number): number | undefined {
  let cursor = 0;
  for (const block of blocks) {
    const length = renderedTextForBlock(block).length;
    if (sourceOffset >= block.range.startOffset && sourceOffset <= block.range.endOffset) {
      const mapped = mapBlockSourceToRendered(block, sourceOffset);
      return cursor + (mapped ?? 0);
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
      return cursor + (mapped ?? 0);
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
      return undefined;
  }
}

/** 容器（block 或 list item）源码绝对 offset → rendered 偏移。 */
export function sourceToRenderedOffset(container: BlockNode | ListItem, sourceOffset: number): number | undefined {
  if ('type' in container) {
    if (container.type === 'codeBlock' || container.type === 'thematicBreak') return undefined;
    return mapBlockSourceToRendered(container, sourceOffset);
  }
  return mapBlocksSourceToRendered(container.children, sourceOffset);
}
