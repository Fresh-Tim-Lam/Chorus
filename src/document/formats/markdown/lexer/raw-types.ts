/**
 * 块级扫描产物契约（lexer 内部接口，parser 的唯一输入）。
 *
 * 设计：每个块保留「原始内容切片 + 绝对 offset」而不是拼好的字符串，
 * 让 parser/inline 能给每个 inline 节点写精确 range；保真字段让 source-gen 逐字节还原。
 */
import type { SourceRange } from '../../../contract/range.js';

/** 一个块在某一行上的内容切片；`endOffset` 是该行内容结束（不含换行），`line` 为 1-based 行号。 */
export interface RawSegment {
  text: string;
  line: number;
  startOffset: number;
  endOffset: number;
}

interface RawBlockBase {
  range: SourceRange;
  /** 本块之前连续空行数（不含上一块结尾的换行）。 */
  gapBefore: number;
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
  /** 围栏后完整 info string（含前导空白）。 */
  info: string;
  lang: string;
  code: string;
  closed: boolean;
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

export type RawBlock = RawHeading | RawParagraph | RawCode | RawBlockquote | RawList | RawThematicBreak;

export interface LexedDocument {
  blocks: RawBlock[];
  lines: import('./lines.js').SourceLine[];
  lineCount: number;
  trailingNewlines: number;
  lineEnding: import('../../../ast/document.js').LineEnding;
}
