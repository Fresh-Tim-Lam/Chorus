/**
 * 源码行切分与换行符契约（块扫描的地基）。
 *
 * 语义：`endOffset` 是**行内容结束**的绝对 offset（不含 `\r`/`\n`）；
 * CRLF 的 `\r` 不计入内容；空源码返回 0 行（与 document.sourceLines 一致）。
 */
import type { LineEnding } from '../../../ast/document.js';
import type { SourceRange } from '../../../contract/range.js';

export interface SourceLine {
  number: number;
  text: string;
  startOffset: number;
  endOffset: number;
}

export function splitSourceLines(source: string): SourceLine[] {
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

export function detectLineEnding(source: string): LineEnding {
  const newline = source.indexOf('\n');
  return newline > 0 && source[newline - 1] === '\r' ? '\r\n' : '\n';
}

/** 统计一段字节里的换行序列数（`\n` 或 `\r\n` 均计 1）。 */
export function countLineEndings(text: string): number {
  let count = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] !== '\n') continue;
    count += 1;
    if (i + 1 < text.length && text[i + 1] === '\n') continue;
  }
  return count;
}

/** 文末连续换行数：支持 LF 与 CRLF（`a\r\n\r\n\r\n` → 3）。 */
export function countTrailingNewlines(source: string): number {
  let count = 0;
  let i = source.length - 1;
  while (i >= 0) {
    if (source[i] !== '\n') break;
    count += 1;
    i -= 1;
    if (i >= 0 && source[i] === '\r') i -= 1;
  }
  return count;
}

export function isBlankLine(line: SourceLine): boolean {
  return line.text.trim() === '';
}

export function rangeOfLines(lines: SourceLine[], startIndex: number, endIndex: number): SourceRange {
  const first = lines[startIndex];
  const last = lines[endIndex];
  return {
    startLine: first?.number ?? 1,
    endLine: last?.number ?? first?.number ?? 1,
    startOffset: first?.startOffset ?? 0,
    endOffset: last?.endOffset ?? 0,
  };
}
