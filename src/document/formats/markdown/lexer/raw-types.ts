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
  /** 每个空行的原文（长度 = gapBefore）；空行含空白字符时填充。 */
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
  /** 围栏后完整 info string（含前导空白）。 */
  info: string;
  lang: string;
  code: string;
  /** 代码区原始行（[] = 无代码行）。 */
  codeLines: string[];
  closed: boolean;
  /** 闭合围栏原文整行（含缩进/长度/尾随空白）；未闭合时为空串。 */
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

/** 旧导出名兼容（task-88 M5）：曾以 `RawListItem` 导出，保留别名不破旧 import。 */
export type RawListItem = RawListItemData;

export interface RawList extends RawBlockBase {
  kind: 'list';
  ordered: boolean;
  start: number;
  items: RawListItemData[];
}

export interface RawThematicBreak extends RawBlockBase {
  kind: 'thematicBreak';
  /** 原文整行（含前导缩进/尾随空白）。 */
  marker: string;
}

export type RawBlock = RawHeading | RawParagraph | RawCode | RawBlockquote | RawList | RawThematicBreak;

export interface LexedDocument {
  blocks: RawBlock[];
  lines: import('./lines.js').SourceLine[];
  lineCount: number;
  /** 最后一个 block 之后的原始字节（含换行符与空白空行），逐字节保真。 */
  trailingText: string;
  trailingNewlines: number;
  lineEnding: import('../../../ast/document.js').LineEnding;
}
