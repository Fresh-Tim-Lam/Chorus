/**
 * AST 遍历与文本提取（纯函数，无格式知识）。
 *
 * `path` 语义：从 document 根出发的子节点下标序列——
 *   [blockIndex, ...] 用于 block；block 内 children/items 继续追加下标。
 * 该路径与 `position/` 返回的 nodePath 一致，便于把「位置」稳定地指回节点。
 *
 * 注意：`ListItem` 没有 `type` 字段（保持既有外部契约），遍历时用 `'type' in node`
 * 判定是否为带 kind 的节点，绝不把 listItem 误当 document/block/inline。
 */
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

/** 深度优先遍历 document/block/inline/listItem；visitor 返回 false 时剪枝。 */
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
    node.type === 'thematicBreak'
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

/** 按 path 取节点；越界返回 undefined（不猜）。 */
export function getNodeAtPath(root: DocumentAst, path: readonly number[]): AstNode | undefined {
  let current: AstNode = root;
  for (const index of path) {
    const next: AstNode | undefined = childNodesOf(current)[index];
    if (!next) return undefined;
    current = next;
  }
  return current;
}

/** 提取节点纯文本（用于预览 DOM textContent 对齐）；不包含 Markdown 标记。 */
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

/** 收集 block 内全部 inline 节点（文档顺序），供 source↔rendered 映射遍历。 */
export function collectInlineNodes(block: BlockNode): InlineNode[] {
  const out: InlineNode[] = [];
  const walk = (nodes: InlineNode[]): void => {
    for (const node of nodes) {
      out.push(node);
      if ('children' in node && Array.isArray(node.children)) walk(node.children);
    }
  };
  if (block.type === 'heading' || block.type === 'paragraph') walk(block.children);
  else if (block.type === 'blockquote') for (const child of block.children) out.push(...collectInlineNodes(child));
  else if (block.type === 'list') for (const item of block.items) for (const child of item.children) out.push(...collectInlineNodes(child));
  return out;
}
