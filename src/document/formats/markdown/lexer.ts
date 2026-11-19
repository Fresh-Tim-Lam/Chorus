/**
 * Markdown 词法/块扫描（S3-3e，MVP 子集）。
 *
 * 参考 Memoria 的 lexer/parser 块级思路，按 Chorus L12 重写为独立纯函数：
 * 行号 1-based、offset 0-based；每个 RawBlock 都带源码范围，供 source-map/HTML data-* 使用。
 * 不支持缩进代码块、嵌套列表、表格、HTML 块、公式、Mermaid；这些交给后续适配器扩展。
 */
import type { SourceRange } from '../../types.js';

export interface SourceLine {
  number: number;
  text: string;
  startOffset: number;
  endOffset: number;
}

export interface RawListItem {
  text: string;
  range: SourceRange;
}

export interface RawHeading {
  kind: 'heading';
  level: number;
  text: string;
  range: SourceRange;
}

export interface RawParagraph {
  kind: 'paragraph';
  text: string;
  range: SourceRange;
}

export interface RawCode {
  kind: 'code';
  lang: string;
  code: string;
  range: SourceRange;
}

export interface RawBlockquote {
  kind: 'blockquote';
  text: string;
  range: SourceRange;
}

export interface RawList {
  kind: 'list';
  ordered: boolean;
  start: number;
  items: RawListItem[];
  range: SourceRange;
}

export interface RawThematicBreak {
  kind: 'thematicBreak';
  range: SourceRange;
}

export type RawBlock = RawHeading | RawParagraph | RawCode | RawBlockquote | RawList | RawThematicBreak;

export interface LexResult {
  blocks: RawBlock[];
  lines: SourceLine[];
  lineCount: number;
}

const FENCE_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const HEADING_RE = /^ {0,3}(#{1,6})[ \t]+(.*)$/;
const HR_RE = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const BLOCKQUOTE_RE = /^ {0,3}>[ \t]?(.*)$/;
const LIST_RE = /^ {0,3}([-*+]|(\d{1,9})[.)])[ \t]+(.*)$/;
const BLOCK_STARTER_RE = /^ {0,3}(?:#{1,6}[ \t]+|`{3,}|~{3,}|>|[-*_][ \t]*(?:[-*_][ \t]*){2,}$)/;

function splitLines(source: string): SourceLine[] {
  if (source === '') return [];
  const lines: SourceLine[] = [];
  let offset = 0;
  let number = 1;
  while (offset < source.length) {
    const newline = source.indexOf('\n', offset);
    const rawEnd = newline === -1 ? source.length : newline;
    let text = source.slice(offset, rawEnd);
    let endOffset = rawEnd;
    if (text.endsWith('\r')) {
      text = text.slice(0, -1);
      endOffset -= 1;
    }
    lines.push({ number, text, startOffset: offset, endOffset });
    number += 1;
    if (newline === -1) break;
    offset = newline + 1;
  }
  if (source.endsWith('\n')) {
    lines.push({ number, text: '', startOffset: source.length, endOffset: source.length });
  }
  return lines;
}

function rangeOfLines(lines: SourceLine[], startIndex: number, endIndex: number): SourceRange {
  const first = lines[startIndex];
  const last = lines[endIndex];
  return {
    startLine: first?.number ?? 1,
    endLine: last?.number ?? first?.number ?? 1,
    startOffset: first?.startOffset ?? 0,
    endOffset: last?.endOffset ?? 0,
  };
}

function isBlank(line: SourceLine): boolean {
  return line.text.trim() === '';
}

function startsBlock(line: SourceLine): boolean {
  return FENCE_RE.test(line.text) || HEADING_RE.test(line.text) || HR_RE.test(line.text) || BLOCKQUOTE_RE.test(line.text) || LIST_RE.test(line.text);
}

function stripHeadingClosing(text: string): string {
  return text.replace(/[ \t]+#+[ \t]*$/, '').trim();
}

function scanFence(lines: SourceLine[], start: number): { block: RawCode; next: number } {
  const first = lines[start];
  if (!first) throw new Error('unreachable fence');
  const opener = FENCE_RE.exec(first.text);
  const marker = opener?.[1] ?? '```';
  const fenceChar = marker[0] ?? '`';
  const minLength = marker.length;
  const lang = (opener?.[2] ?? '').trim().split(/\s+/)[0] ?? '';
  const codeLines: string[] = [];
  let index = start + 1;
  let end = start;
  let closed = false;
  while (index < lines.length) {
    const line = lines[index];
    if (!line) break;
    const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line.text);
    if (close?.[1] && close[1][0] === fenceChar && close[1].length >= minLength) {
      end = index;
      index += 1;
      closed = true;
      break;
    }
    codeLines.push(line.text);
    end = index;
    index += 1;
  }
  // 文件末尾换行产生的空行不当作未闭合 fence 的额外代码行。
  if (!closed && codeLines[codeLines.length - 1] === '') codeLines.pop();
  return {
    block: {
      kind: 'code',
      lang,
      code: codeLines.join('\n'),
      range: rangeOfLines(lines, start, end),
    },
    next: index,
  };
}

function scanList(lines: SourceLine[], start: number): { block: RawList; next: number } {
  const items: RawListItem[] = [];
  let ordered = false;
  let listStart = 1;
  let index = start;
  while (index < lines.length) {
    const line = lines[index];
    if (!line || isBlank(line)) break;
    const match = LIST_RE.exec(line.text);
    if (!match) break;
    const marker = match[1] ?? '-';
    const numeric = match[2];
    if (items.length === 0) {
      ordered = numeric !== undefined;
      listStart = ordered ? Number.parseInt(numeric ?? '1', 10) : 1;
    }
    if (ordered !== (numeric !== undefined)) break;
    const itemStart = index;
    const itemLines = [match[3] ?? ''];
    index += 1;
    while (index < lines.length) {
      const next = lines[index];
      if (!next || isBlank(next) || LIST_RE.test(next.text) || startsBlock(next)) break;
      // 非缩进续行是懒惰段落续行；缩进内容也先并入 MVP item。
      itemLines.push(next.text.trim());
      index += 1;
    }
    items.push({
      text: itemLines.join('\n'),
      range: rangeOfLines(lines, itemStart, index - 1),
    });
  }
  return {
    block: { kind: 'list', ordered, start: listStart, items, range: rangeOfLines(lines, start, index - 1) },
    next: index,
  };
}

/** 扫描 Markdown 为带源码范围的 RawBlock；未闭合 fence 直到文末仍算 code（不抛错）。 */
export function lexMarkdown(source: string): LexResult {
  const lines = splitLines(source);
  const blocks: RawBlock[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (!line || isBlank(line)) {
      index += 1;
      continue;
    }
    const fence = FENCE_RE.exec(line.text);
    if (fence) {
      const scanned = scanFence(lines, index);
      blocks.push(scanned.block);
      index = scanned.next;
      continue;
    }
    const heading = HEADING_RE.exec(line.text);
    if (heading) {
      const level = heading[1]?.length ?? 1;
      blocks.push({ kind: 'heading', level, text: stripHeadingClosing(heading[2] ?? ''), range: rangeOfLines(lines, index, index) });
      index += 1;
      continue;
    }
    if (HR_RE.test(line.text)) {
      blocks.push({ kind: 'thematicBreak', range: rangeOfLines(lines, index, index) });
      index += 1;
      continue;
    }
    if (BLOCKQUOTE_RE.test(line.text)) {
      const quoteStart = index;
      const quoteLines: string[] = [];
      while (index < lines.length) {
        const quote = lines[index] ? BLOCKQUOTE_RE.exec(lines[index]?.text ?? '') : null;
        if (!quote) break;
        quoteLines.push(quote[1] ?? '');
        index += 1;
      }
      blocks.push({ kind: 'blockquote', text: quoteLines.join('\n'), range: rangeOfLines(lines, quoteStart, index - 1) });
      continue;
    }
    if (LIST_RE.test(line.text)) {
      const scanned = scanList(lines, index);
      blocks.push(scanned.block);
      index = scanned.next;
      continue;
    }
    const paragraphStart = index;
    const paragraphLines: string[] = [];
    while (index < lines.length) {
      const current = lines[index];
      if (!current || isBlank(current)) break;
      if (index > paragraphStart && startsBlock(current)) break;
      paragraphLines.push(current.text.trim());
      index += 1;
    }
    blocks.push({
      kind: 'paragraph',
      text: paragraphLines.join('\n'),
      range: rangeOfLines(lines, paragraphStart, index - 1),
    });
  }
  return { blocks, lines, lineCount: lines.length };
}
