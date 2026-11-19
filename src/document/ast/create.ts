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

/** canonical 生成会转义的字符：含这些字符的 text 必须保留 raw 才能逐字节往返。 */
const CANONICAL_ESCAPE_HINT = /[\\`*_[\]~]/;

export function textInline(value: string, range?: SourceRange, raw?: string): TextInline {
  const node: TextInline = { type: 'text', value };
  if (range) node.range = range;
  if (raw !== undefined && (raw !== value || CANONICAL_ESCAPE_HINT.test(value))) node.raw = raw;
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

export function inlineCodeInline(value: string, range?: SourceRange, delimiter?: string, raw?: string): InlineCodeInline {
  const node: InlineCodeInline = { type: 'inlineCode', value };
  if (range) node.range = range;
  if (delimiter) node.delimiter = delimiter;
  if (raw) node.raw = raw;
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

interface GapExtras {
  gapBefore?: number;
  gapText?: string[];
}

function withGap<T extends object>(block: T, extras: GapExtras): T {
  if (extras.gapBefore !== undefined) (block as GapExtras).gapBefore = extras.gapBefore;
  if (extras.gapText) (block as GapExtras).gapText = extras.gapText;
  return block;
}

export function headingBlock(
  id: string,
  level: number,
  children: InlineNode[],
  range: SourceRange,
  extras: GapExtras & { indent?: string; separator?: string; closingHashes?: string } = {},
): HeadingBlock {
  const { gapBefore, gapText, ...fidelity } = extras;
  const block: HeadingBlock = { type: 'heading', id, level, children, range, ...fidelity };
  return withGap(block, { gapBefore, gapText });
}

export function paragraphBlock(
  id: string,
  children: InlineNode[],
  range: SourceRange,
  gapBefore?: number,
  gapText?: string[],
): ParagraphBlock {
  const block: ParagraphBlock = { type: 'paragraph', id, children, range };
  return withGap(block, { gapBefore, gapText });
}

export function codeBlockNode(
  id: string,
  lang: string,
  code: string,
  range: SourceRange,
  extras: GapExtras & {
    fence?: string;
    info?: string;
    closed?: boolean;
    indent?: string;
    closingFence?: string;
    codeLines?: string[];
  } = {},
): CodeBlock {
  const { gapBefore, gapText, ...fidelity } = extras;
  const block: CodeBlock = { type: 'codeBlock', id, lang, code, range, ...fidelity };
  return withGap(block, { gapBefore, gapText });
}

export function blockquoteBlock(
  id: string,
  children: BlockNode[],
  range: SourceRange,
  extras: GapExtras & { prefixes?: string[] } = {},
): BlockquoteBlock {
  const { gapBefore, gapText, ...fidelity } = extras;
  const block: BlockquoteBlock = { type: 'blockquote', id, children, range, ...fidelity };
  return withGap(block, { gapBefore, gapText });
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
  gapText?: string[],
): ListBlock {
  const block: ListBlock = { type: 'list', id, ordered, start, items, range };
  return withGap(block, { gapBefore, gapText });
}

export function thematicBreakBlock(
  id: string,
  range: SourceRange,
  marker?: string,
  gapBefore?: number,
  gapText?: string[],
): ThematicBreakBlock {
  const block: ThematicBreakBlock = { type: 'thematicBreak', id, range };
  if (marker) block.marker = marker;
  return withGap(block, { gapBefore, gapText });
}

export function documentAst(
  format: DocumentFormat,
  blocks: BlockNode[],
  sourceLines: number,
  extras: { range?: SourceRange; trailingNewlines?: number; trailingText?: string; lineEnding?: LineEnding } = {},
): DocumentAst {
  return { type: 'document', format, sourceLines, blocks, ...extras };
}
