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
    case 'frontmatter':
      return '';
    case 'table':
      return [block.header, ...block.rows].flatMap((row) => row.cells).map((cell) => renderedTextOfInlineNodes(cell.children)).join(' ');
  }
}
export function renderedTextForContainer(container: BlockNode | ListItem): string {
  return 'type' in container ? renderedTextForBlock(container) : renderedTextForItem(container);
}
