import type { DocumentAst } from './document.js';
import type { BlockNode, InlineNode, ListItem } from './types.js';
export type AstNode = DocumentAst | BlockNode | InlineNode | ListItem;
export type NodeVisitor = (node: AstNode, path: number[], parent: AstNode | null) => boolean | void;
function childNodesOf(node: AstNode): AstNode[] {
  if (!('type' in node)) return node.children;
  switch (node.type) {
    case 'document':
      return node.blocks;
    case 'blockquote':
      return node.children;
    case 'list':
      return node.items;
    default:
      return 'children' in node ? (node.children as AstNode[]) : [];
  }
}
export function walkAst(root: DocumentAst, visitor: NodeVisitor): void {
  const visit = (node: AstNode, path: number[], parent: AstNode | null): void => {
    if (visitor(node, path, parent) === false) return;
    const children = childNodesOf(node);
    for (let i = 0; i < children.length; i += 1) {
      const child = children[i];
      if (child) visit(child, [...path, i], node);
    }
  };
  visit(root, [], null);
}
export function isBlockNode(node: AstNode): node is BlockNode {
  if (!('type' in node)) return false;
  return (
    node.type === 'heading' ||
    node.type === 'paragraph' ||
    node.type === 'codeBlock' ||
    node.type === 'blockquote' ||
    node.type === 'list' ||
    node.type === 'thematicBreak' ||
    node.type === 'frontmatter' ||
    node.type === 'table'
  );
}
export function isInlineNode(node: AstNode): node is InlineNode {
  if (!('type' in node)) return false;
  return (
    node.type === 'text' ||
    node.type === 'strong' ||
    node.type === 'emphasis' ||
    node.type === 'boldItalic' ||
    node.type === 'strikethrough' ||
    node.type === 'inlineCode' ||
    node.type === 'link' ||
    node.type === 'lineBreak'
  );
}
export function getNodeAtPath(root: DocumentAst, path: readonly number[]): AstNode | undefined {
  let current: AstNode = root;
  for (const index of path) {
    const next: AstNode | undefined = childNodesOf(current)[index];
    if (!next) return undefined;
    current = next;
  }
  return current;
}
export function getNodeText(node: AstNode): string {
  if (!('type' in node)) return node.children.map(getNodeText).join('');
  switch (node.type) {
    case 'text':
    case 'inlineCode':
      return node.value;
    case 'codeBlock':
      return node.code;
    case 'lineBreak':
      return '\n';
    case 'thematicBreak':
      return '';
    case 'frontmatter':
      return '';
    case 'table':
      return [node.header, ...node.rows].flatMap((row) => row.cells).map((cell) => cell.children.map(getNodeText).join('')).join(' ');
    case 'link':
    case 'strong':
    case 'emphasis':
    case 'boldItalic':
    case 'strikethrough':
    case 'paragraph':
    case 'heading':
    case 'blockquote':
      return node.children.map(getNodeText).join('');
    case 'list':
      return node.items.map((item) => item.children.map(getNodeText).join('')).join('\n');
    case 'document':
      return node.blocks.map(getNodeText).join('\n');
  }
}
export function collectInlineNodes(block: BlockNode): InlineNode[] {
  const out: InlineNode[] = [];
  const walk = (nodes: InlineNode[]): void => {
    for (const node of nodes) {
      out.push(node);
      if ('children' in node && Array.isArray(node.children)) walk(node.children);
    }
  };
  if (block.type === 'heading' || block.type === 'paragraph') walk(block.children);
  else if (block.type === 'table') for (const cell of [block.header, ...block.rows].flatMap((row) => row.cells)) walk(cell.children);
  else if (block.type === 'blockquote') for (const child of block.children) out.push(...collectInlineNodes(child));
  else if (block.type === 'list') for (const item of block.items) for (const child of item.children) out.push(...collectInlineNodes(child));
  return out;
}
