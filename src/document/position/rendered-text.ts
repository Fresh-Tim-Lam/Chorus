/**
 * 预览纯文本口径：与 DOM `textContent` 对齐的 block/item 文本。
 *
 * - text/inlineCode 计 value 长度；lineBreak 计 0（`<br>` 在 textContent 里不占字符）；
 * - list 项之间、blockquote 子块之间不插入分隔符；
 * - codeBlock 的 rendered 文本是代码内容（P0 不做代码内部映射）。
 */
import type { BlockNode, InlineNode, ListItem } from '../ast/types.js';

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

/** 容器（block 或 list item）的 rendered 文本。 */
export function renderedTextForContainer(container: BlockNode | ListItem): string {
  return 'type' in container ? renderedTextForBlock(container) : renderedTextForItem(container);
}
