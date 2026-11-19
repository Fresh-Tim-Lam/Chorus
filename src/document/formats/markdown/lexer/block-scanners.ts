/**
 * 多行块扫描器：围栏代码 / 引用 / 列表。
 *
 * 只负责「从某一行开始吃掉多少行、原始切片是什么」；AST 构造留给 parser。
 * 保真字段（fence/info/prefixes/marker/indent）在此捕获，source-gen 据此逐字节还原。
 */
import { isBlankLine, rangeOfLines, type SourceLine } from './lines.js';
import type { RawBlockquote, RawCode, RawList, RawListItemData, RawSegment } from './raw-types.js';

export const FENCE_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
export const HEADING_RE = /^( {0,3})(#{1,6})([ \t]+)(.*)$/;
export const QUOTE_RE = /^( {0,3})((?:>[ \t]?)+)(.*)$/;
export const LIST_RE = /^( {0,3})([-*+]|(\d{1,9})[.)])([ \t]+)(.*)$/;
export const HR_RE = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;

/** 该行是否开启一个新块（段落续行遇到即截断）。 */
export function startsBlock(line: SourceLine): boolean {
  return (
    FENCE_RE.test(line.text) ||
    HEADING_RE.test(line.text) ||
    HR_RE.test(line.text) ||
    QUOTE_RE.test(line.text) ||
    LIST_RE.test(line.text)
  );
}

export function segmentOfLine(line: SourceLine, startOffset: number, endOffset: number): RawSegment {
  return {
    text: line.text.slice(Math.max(0, startOffset - line.startOffset), Math.max(0, endOffset - line.startOffset)),
    line: line.number,
    startOffset,
    endOffset,
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 围栏代码：未闭合时到文末均为代码（与既有行为一致，不抛错）。 */
export function scanFence(lines: SourceLine[], start: number): { block: RawCode; next: number } {
  const first = lines[start];
  if (!first) throw new Error('scanFence: invalid start');
  const opener = FENCE_RE.exec(first.text);
  const fence = opener?.[1] ?? '```';
  const info = opener?.[2] ?? '';
  const fenceChar = fence[0] ?? '`';
  const closingRe = new RegExp(`^ {0,3}${escapeRegExp(fenceChar)}{${fence.length},}[ \\t]*$`);
  const codeLines: string[] = [];
  let closingFence = '';
  let index = start + 1;
  let end = start;
  let closed = false;
  while (index < lines.length) {
    const line = lines[index];
    if (!line) break;
    if (closingRe.test(line.text)) {
      closingFence = line.text;
      end = index;
      index += 1;
      closed = true;
      break;
    }
    codeLines.push(line.text);
    end = index;
    index += 1;
  }
  if (!closed) {
    // 文件末尾换行会让 splitSourceLines 产生一个空行伪影：它属于文档尾部而非代码行，
    // 由 document.trailingText 承载，so 这里剥离并把块 range 收回最后一条真实行。
    if (codeLines.length > 0 && codeLines[codeLines.length - 1] === '') {
      codeLines.pop();
      end = Math.max(start, end - 1);
    }
  }
  const lang = info.trim().split(/\s+/)[0] ?? '';
  return {
    block: {
      kind: 'code',
      fence,
      info,
      lang,
      code: codeLines.join('\n'),
      codeLines,
      closed,
      closingFence,
      indent: first.text.slice(0, first.text.length - first.text.trimStart().length),
      range: rangeOfLines(lines, start, end),
      gapBefore: 0,
    },
    next: index,
  };
}

/** 连续引用行：逐行保留原始引用前缀与内容切片。 */
export function scanQuote(lines: SourceLine[], start: number): { block: RawBlockquote; next: number } {
  const prefixes: string[] = [];
  const segments: RawSegment[] = [];
  let index = start;
  let end = start;
  while (index < lines.length) {
    const line = lines[index];
    if (!line) break;
    const match = QUOTE_RE.exec(line.text);
    if (!match) break;
    const prefix = `${match[1] ?? ''}${match[2] ?? ''}`;
    prefixes.push(prefix);
    segments.push({ text: match[3] ?? '', line: line.number, startOffset: line.startOffset + prefix.length, endOffset: line.endOffset });
    end = index;
    index += 1;
  }
  return {
    block: { kind: 'blockquote', prefixes, segments, range: rangeOfLines(lines, start, end), gapBefore: 0 },
    next: index,
  };
}

/** 扁平列表：同级项；缩进嵌套按「同级 + 保留缩进」降级（能力矩阵声明）。 */
export function scanList(lines: SourceLine[], start: number): { block: RawList; next: number } {
  const items: RawListItemData[] = [];
  let ordered = false;
  let listStart = 1;
  let index = start;
  let end = start;
  while (index < lines.length) {
    const line = lines[index];
    if (!line || isBlankLine(line)) break;
    const match = LIST_RE.exec(line.text);
    if (!match) break;
    const indent = match[1] ?? '';
    const marker = match[2] ?? '-';
    const numeric = match[3];
    const markerSpace = match[4] ?? ' ';
    const contentStart = line.startOffset + indent.length + marker.length + markerSpace.length;
    if (items.length === 0) {
      ordered = numeric !== undefined;
      listStart = ordered ? Number.parseInt(numeric ?? '1', 10) : 1;
    }
    if (ordered !== (numeric !== undefined)) break;
    const itemStart = index;
    const segments: RawSegment[] = [{ text: match[5] ?? '', line: line.number, startOffset: contentStart, endOffset: line.endOffset }];
    index += 1;
    while (index < lines.length) {
      const next = lines[index];
      if (!next || isBlankLine(next) || LIST_RE.test(next.text) || startsBlock(next)) break;
      // 懒惰续行 / 缩进内容：保留原始切片（parser 按段落 inline 解析）。
      segments.push({ text: next.text, line: next.number, startOffset: next.startOffset, endOffset: next.endOffset });
      index += 1;
    }
    items.push({
      marker,
      markerSpace,
      indent,
      ...(numeric !== undefined ? { number: Number.parseInt(numeric, 10) } : {}),
      segments,
      range: rangeOfLines(lines, itemStart, index - 1),
    });
    end = index - 1;
  }
  return {
    block: { kind: 'list', ordered, start: listStart, items, range: rangeOfLines(lines, start, end), gapBefore: 0 },
    next: Math.max(index, start + 1),
  };
}
