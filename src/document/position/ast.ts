/**
 * AST 位置索引：把 parser 填充的 range 变成可查询结构。
 *
 * - block 索引：顶层 block（含嵌套 block 的父子关系仍由 AST 自身表达）；
 * - inline 索引：每个 inline 节点带 `{node, blockId, path}`，path 与 `ast/visit.ts` 的 path 同义；
 * - 查询采用「范围包含 + 最深优先」：offset 落在父子边界时归属更深节点（cursor affinity left）。
 */
import type { DocumentAst } from '../ast/document.js';
import type { BlockNode, InlineNode } from '../ast/types.js';
import { isBlockNode, isInlineNode } from '../ast/visit.js';
import { rangeContainsLine, rangeContainsOffset } from '../contract/range.js';

export interface BlockEntry {
  block: BlockNode;
  /** 顶层 block 下标（0-based）。 */
  index: number;
}

export interface InlineEntry {
  node: InlineNode;
  blockId: string;
  /** 相对 document 根的路径（block 下标 + 内部下标）。 */
  path: number[];
}

export interface NodeLocation {
  blockId: string;
  node: InlineNode;
  path: number[];
  /** offset 在节点源码范围剪去定界符后的「内容内偏移」估算；无 range 时为 0。 */
  offsetInNode: number;
}

export interface DocumentIndex {
  ast: DocumentAst;
  blocks: BlockEntry[];
  inlineEntries: InlineEntry[];
  blockById: Map<string, BlockNode>;
  blockAtOffset(offset: number): BlockNode | undefined;
  blockAtLine(line: number): BlockNode | undefined;
  inlineAtOffset(offset: number): NodeLocation | undefined;
  inlineEntriesForBlock(blockId: string): InlineEntry[];
}

function collectInlineEntries(nodes: InlineNode[], basePath: number[], blockId: string, out: InlineEntry[]): void {
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    if (!node) continue;
    const path = [...basePath, i];
    out.push({ node, blockId, path });
    if ('children' in node && Array.isArray(node.children)) collectInlineEntries(node.children, path, blockId, out);
  }
}

/** 递归收集 block（含嵌套 block/list item）内的 inline 节点。 */
function collectBlockInlines(block: BlockNode, blockPath: number[], out: InlineEntry[]): void {
  if (block.type === 'heading' || block.type === 'paragraph') {
    collectInlineEntries(block.children, blockPath, block.id, out);
    return;
  }
  if (block.type === 'blockquote') {
    block.children.forEach((child, i) => collectBlockInlines(child, [...blockPath, i], out));
    return;
  }
  if (block.type === 'list') {
    block.items.forEach((item, itemIndex) => {
      item.children.forEach((child, childIndex) => collectBlockInlines(child, [...blockPath, itemIndex, childIndex], out));
    });
  }
}

/** 递归收集全部 block（顶层 + 引用/列表项内嵌套），保证 renderer/source-map/position 的 id 契约一致。 */
function collectNestedBlocks(block: BlockNode, out: BlockNode[]): void {
  out.push(block);
  if (block.type === 'blockquote') {
    for (const child of block.children) collectNestedBlocks(child, out);
  } else if (block.type === 'list') {
    for (const item of block.items) for (const child of item.children) collectNestedBlocks(child, out);
  }
}

export function buildPositionIndex(ast: DocumentAst): DocumentIndex {
  const blocks: BlockEntry[] = ast.blocks.map((block, index) => ({ block, index }));
  const inlineEntries: InlineEntry[] = [];
  ast.blocks.forEach((block, index) => collectBlockInlines(block, [index], inlineEntries));

  const blockById = new Map<string, BlockNode>();
  for (const block of ast.blocks) {
    const nested: BlockNode[] = [];
    collectNestedBlocks(block, nested);
    for (const candidate of nested) blockById.set(candidate.id, candidate);
  }

  const inlineAtOffset = (offset: number): NodeLocation | undefined => {
    let best: InlineEntry | undefined;
    for (const entry of inlineEntries) {
      const range = entry.node.range;
      if (!range || !rangeContainsOffset(range, offset)) continue;
      // 最深优先：起点更晚的节点更深；同起点取范围更小者。
      if (!best) best = entry;
      else {
        const bestRange = best.node.range;
        const startDelta = (range.startOffset - (bestRange?.startOffset ?? 0));
        const endDelta = (range.endOffset - (bestRange?.endOffset ?? 0));
        if (startDelta > 0 || (startDelta === 0 && endDelta < 0)) best = entry;
      }
    }
    if (!best) return undefined;
    const range = best.node.range;
    return {
      blockId: best.blockId,
      node: best.node,
      path: best.path,
      offsetInNode: range ? offset - range.startOffset : 0,
    };
  };

  return {
    ast,
    blocks,
    inlineEntries,
    blockById,
    blockAtOffset(offset: number): BlockNode | undefined {
      return ast.blocks.find((block) => rangeContainsOffset(block.range, offset));
    },
    blockAtLine(line: number): BlockNode | undefined {
      return ast.blocks.find((block) => rangeContainsLine(block.range, line));
    },
    inlineAtOffset,
    inlineEntriesForBlock(blockId: string): InlineEntry[] {
      return inlineEntries.filter((entry) => entry.blockId === blockId);
    },
  };
}

export { isBlockNode, isInlineNode };
