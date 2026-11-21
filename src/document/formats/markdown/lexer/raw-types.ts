import type { SourceRange } from '../../../contract/range.js';
export interface RawSegment {
  text: string;
  line: number;
  startOffset: number;
  endOffset: number;
}
interface RawBlockBase {
  range: SourceRange;
  gapBefore: number;
  gapText?: string[];
}
export interface RawHeading extends RawBlockBase {
  kind: 'heading';
  level: number;
  indent: string;
  separator: string;
  content: RawSegment;
  closingHashes: string;
}
export interface RawParagraph extends RawBlockBase {
  kind: 'paragraph';
  segments: RawSegment[];
}
export interface RawCode extends RawBlockBase {
  kind: 'code';
  fence: string;
  info: string;
  lang: string;
  code: string;
  codeLines: string[];
  closed: boolean;
  closingFence: string;
  indent: string;
}
export interface RawBlockquote extends RawBlockBase {
  kind: 'blockquote';
  prefixes: string[];
  segments: RawSegment[];
}
export interface RawListItemData {
  marker: string;
  markerSpace: string;
  indent: string;
  number?: number;
  segments: RawSegment[];
  range: SourceRange;
}
export type RawListItem = RawListItemData;
export interface RawList extends RawBlockBase {
  kind: 'list';
  ordered: boolean;
  start: number;
  items: RawListItemData[];
}
export interface RawThematicBreak extends RawBlockBase {
  kind: 'thematicBreak';
  marker: string;
}
export interface RawFrontmatter extends RawBlockBase {
  kind: 'frontmatter';
  raw: string;
  text: string;
}
export interface RawTableCell {
  text: string;
  line: number;
  startOffset: number;
  endOffset: number;
}
export interface RawTable extends RawBlockBase {
  kind: 'table';
  alignments: Array<'left' | 'center' | 'right' | null>;
  header: RawTableCell[];
  rows: RawTableCell[][];
  raw: string;
}
export type RawBlock = RawHeading | RawParagraph | RawCode | RawBlockquote | RawList | RawThematicBreak | RawFrontmatter | RawTable;
export interface LexedDocument {
  blocks: RawBlock[];
  lines: import('./lines.js').SourceLine[];
  lineCount: number;
  trailingText: string;
  trailingNewlines: number;
  lineEnding: import('../../../ast/document.js').LineEnding;
}
