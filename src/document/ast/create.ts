/**
 * AST 节点工厂：parser / 测试 / 未来编辑层共用的唯一构造入口。
 *
 * 约定：`range` 等保真字段缺省时不写入字段（而不是写 undefined），
 * 便于 source-gen 用「字段是否存在」区分「原文保真」与「规范生成」。
 */
import type { SourceRange } from '../contract/range.js';
import type {
  BlockquoteBlock,
  BlockNode,
  BoldItalicInline,
  CodeBlock,
  EmphasisInline,
  HeadingBlock,
  InlineCodeInline,
  InlineNode,
  LineBreakInline,
  LinkInline,
  ListBlock,
  ListItem,
  ParagraphBlock,
  StrikethroughInline,
  StrongInline,
  TextInline,
  ThematicBreakBlock,
} from './types.js';
import type { DocumentAst, LineEnding } from './document.js';
import type { DocumentFormat } from '../contract/formats.js';

// ── inline ──

export function textInline(value: string, range?: SourceRange, raw?: string): TextInline {
  const node: TextInline = { type: 'text', value };
  if (range) node.range = range;
  if (raw !== undefined && raw !== value) node.raw = raw;
  return node;
}

export function strongInline(children: InlineNode[], range?: SourceRange, delimiter?: string): StrongInline {
  const node: StrongInline = { type: 'strong', children };
  if (range) node.range = range;
  if (delimiter) node.delimiter = delimiter;
  return node;
}

export function emphasisInline(children: InlineNode[], range?: SourceRange, delimiter?: string): EmphasisInline {
  const node: EmphasisInline = { type: 'emphasis', children };
  if (range) node.range = range;
  if (delimiter) node.delimiter = delimiter;
  return node;
}

export function boldItalicInline(children: InlineNode[], range?: SourceRange, delimiter?: string): BoldItalicInline {
  const node: BoldItalicInline = { type: 'boldItalic', children };
  if (range) node.range = range;
  if (delimiter) node.delimiter = delimiter;
  return node;
}

export function strikethroughInline(children: InlineNode[], range?: SourceRange, delimiter?: string): StrikethroughInline {
  const node: StrikethroughInline = { type: 'strikethrough', children };
  if (range) node.range = range;
  if (delimiter) node.delimiter = delimiter;
  return node;
}

export function inlineCodeInline(value: string, range?: SourceRange, delimiter?: string): InlineCodeInline {
  const node: InlineCodeInline = { type: 'inlineCode', value };
  if (range) node.range = range;
  if (delimiter) node.delimiter = delimiter;
  return node;
}

export function linkInline(href: string, children: InlineNode[], range?: SourceRange, raw?: string, title?: string): LinkInline {
  const node: LinkInline = { type: 'link', href, children };
  if (range) node.range = range;
  if (raw) node.raw = raw;
  if (title !== undefined) node.title = title;
  return node;
}

export function lineBreakInline(range?: SourceRange, raw?: string): LineBreakInline {
  const node: LineBreakInline = { type: 'lineBreak' };
  if (range) node.range = range;
  if (raw) node.raw = raw;
  return node;
}

// ── block ──

export function headingBlock(
  id: string,
  level: number,
  children: InlineNode[],
  range: SourceRange,
  extras: { indent?: string; separator?: string; closingHashes?: string; gapBefore?: number } = {},
): HeadingBlock {
  return { type: 'heading', id, level, children, range, ...extras };
}

export function paragraphBlock(id: string, children: InlineNode[], range: SourceRange, gapBefore?: number): ParagraphBlock {
  const block: ParagraphBlock = { type: 'paragraph', id, children, range };
  if (gapBefore !== undefined) block.gapBefore = gapBefore;
  return block;
}

export function codeBlockNode(
  id: string,
  lang: string,
  code: string,
  range: SourceRange,
  extras: { fence?: string; info?: string; closed?: boolean; indent?: string; gapBefore?: number } = {},
): CodeBlock {
  return { type: 'codeBlock', id, lang, code, range, ...extras };
}

export function blockquoteBlock(
  id: string,
  children: BlockNode[],
  range: SourceRange,
  extras: { prefixes?: string[]; gapBefore?: number } = {},
): BlockquoteBlock {
  const block: BlockquoteBlock = { type: 'blockquote', id, children, range };
  if (extras.prefixes) block.prefixes = extras.prefixes;
  if (extras.gapBefore !== undefined) block.gapBefore = extras.gapBefore;
  return block;
}

export function listItemNode(
  id: string,
  children: BlockNode[],
  range: SourceRange,
  extras: { marker?: string; markerSpace?: string; indent?: string; number?: number } = {},
): ListItem {
  return { id, children, range, ...extras };
}

export function listBlock(
  id: string,
  ordered: boolean,
  start: number,
  items: ListItem[],
  range: SourceRange,
  gapBefore?: number,
): ListBlock {
  const block: ListBlock = { type: 'list', id, ordered, start, items, range };
  if (gapBefore !== undefined) block.gapBefore = gapBefore;
  return block;
}

export function thematicBreakBlock(id: string, range: SourceRange, marker?: string, gapBefore?: number): ThematicBreakBlock {
  const block: ThematicBreakBlock = { type: 'thematicBreak', id, range };
  if (marker) block.marker = marker;
  if (gapBefore !== undefined) block.gapBefore = gapBefore;
  return block;
}

export function documentAst(
  format: DocumentFormat,
  blocks: BlockNode[],
  sourceLines: number,
  extras: { trailingNewlines?: number; lineEnding?: LineEnding } = {},
): DocumentAst {
  return { type: 'document', format, sourceLines, blocks, ...extras };
}
