/**
 * 行内 token 化：把「多个 RawSegment（跨行内容）」压平成带绝对 offset/行号 的 token 序列。
 *
 * 只做词法判断（text/escape/lineBreak/code/link/delimiter），**不做** delimiter 配对
 * （那是 `parser/inline/emphasis.ts` 的语义职责）。每个 token 保留 `raw`、绝对 offset 与
 * 1-based 行号；跨行 token 的 `raw` 使用真实换行符（CRLF 文档为 `\r\n`），
 * 供 parser 写精确 range 与 source-gen 逐字节还原。
 */
import type { LineEnding } from '../../../ast/document.js';
import { isEscapable } from '../../../ast/text.js';
import type { RawSegment } from './raw-types.js';

interface TokenBase {
  startOffset: number;
  endOffset: number;
  startLine: number;
  endLine: number;
  raw: string;
}

export interface TextToken extends TokenBase {
  type: 'text';
  value: string;
}

export interface EscapeToken extends TokenBase {
  type: 'escape';
  char: string;
}

export interface LineBreakToken extends TokenBase {
  type: 'lineBreak';
}

export interface CodeToken extends TokenBase {
  type: 'code';
  /** 内容（换行统一归一为 `\n`，供渲染/映射使用）。 */
  value: string;
  delimiter: string;
}

export interface LinkToken extends TokenBase {
  type: 'link';
  text: string;
  href: string;
  title?: string;
  /** 链接文本在源码中的起始 offset / 行号（供递归解析子节点）。 */
  textStartOffset: number;
  textStartLine: number;
}

export interface DelimiterToken extends TokenBase {
  type: 'delimiter';
  /** `***` / `**` / `*` / `___` / `__` / `_` / `~~`（按最大匹配切分）。 */
  marker: string;
}

export type InlineToken = TextToken | EscapeToken | LineBreakToken | CodeToken | LinkToken | DelimiterToken;

interface FlatSource {
  content: string;
  /** offsets[i] = content[i] 的源码绝对 offset。 */
  offsets: number[];
  /** lines[i] = content[i] 的 1-based 行号。 */
  lines: number[];
}

const SPECIAL_CHARS: ReadonlySet<string> = new Set(['\\', '`', '[', '!', '*', '_', '~', '\n']);
const LINK_RE = /^\[([^\]]*)\]\(([^()\s]*)(?:\s+"([^"]*)")?\)/;
const IMAGE_RE = /^!\[([^\]]*)\]\(([^()\s]*)(?:\s+"[^"]*")?\)/;

function isSpecial(char: string | undefined): boolean {
  return char !== undefined && SPECIAL_CHARS.has(char);
}

function flattenSegments(segments: RawSegment[]): FlatSource {
  let content = '';
  const offsets: number[] = [];
  const lines: number[] = [];
  segments.forEach((segment, index) => {
    if (index > 0) {
      content += '\n';
      const previous = segments[index - 1];
      offsets.push(previous?.endOffset ?? segment.startOffset);
      lines.push(previous?.line ?? segment.line);
    }
    for (let k = 0; k < segment.text.length; k += 1) {
      content += segment.text[k];
      offsets.push(segment.startOffset + k);
      lines.push(segment.line);
    }
  });
  return { content, offsets, lines };
}

function endOffsetAfter(offsets: number[], index: number): number {
  const next = offsets[index + 1];
  if (next !== undefined) return next;
  return (offsets[index] ?? 0) + 1;
}

function lineAt(lines: number[], index: number): number {
  return lines[Math.min(Math.max(0, index), lines.length - 1)] ?? 1;
}

function readCodeSpan(content: string, start: number): { value: string; delimiter: string; next: number } | null {
  let run = 1;
  while (content[start + run] === '`') run += 1;
  const delimiter = '`'.repeat(run);
  let search = start + run;
  while (search < content.length) {
    const found = content.indexOf(delimiter, search);
    if (found === -1) return null;
    if (content[found + run] === '`') {
      search = found + run;
      while (content[search] === '`') search += 1;
      continue;
    }
    return { value: content.slice(start + run, found), delimiter, next: found + run };
  }
  return null;
}

function withLineEnding(raw: string, lineEnding: LineEnding): string {
  return lineEnding === '\n' ? raw : raw.replace(/\n/g, lineEnding);
}

function tokenizeFlat(flat: FlatSource, lineEnding: LineEnding): InlineToken[] {
  const { content, offsets, lines } = flat;
  const tokens: InlineToken[] = [];
  let i = 0;
  while (i < content.length) {
    const char = content[i] ?? '';
    if (char === '\\' && i + 1 < content.length && isEscapable(content[i + 1])) {
      tokens.push({
        type: 'escape',
        char: content[i + 1] ?? '',
        raw: content.slice(i, i + 2),
        startOffset: offsets[i] ?? 0,
        endOffset: endOffsetAfter(offsets, i + 1),
        startLine: lineAt(lines, i),
        endLine: lineAt(lines, i + 1),
      });
      i += 2;
      continue;
    }
    if (char === '`') {
      const span = readCodeSpan(content, i);
      if (span) {
        tokens.push({
          type: 'code',
          value: span.value,
          delimiter: span.delimiter,
          raw: withLineEnding(content.slice(i, span.next), lineEnding),
          startOffset: offsets[i] ?? 0,
          endOffset: endOffsetAfter(offsets, span.next - 1),
          startLine: lineAt(lines, i),
          endLine: lineAt(lines, span.next - 1),
        });
        i = span.next;
        continue;
      }
    }
    if (char === '!') {
      const image = IMAGE_RE.exec(content.slice(i));
      if (image) {
        const raw = withLineEnding(image[0], lineEnding);
        tokens.push({
          type: 'text',
          value: raw,
          raw,
          startOffset: offsets[i] ?? 0,
          endOffset: endOffsetAfter(offsets, i + image[0].length - 1),
          startLine: lineAt(lines, i),
          endLine: lineAt(lines, i + image[0].length - 1),
        });
        i += image[0].length;
        continue;
      }
    }
    if (char === '[') {
      const link = LINK_RE.exec(content.slice(i));
      if (link) {
        const raw = withLineEnding(link[0], lineEnding);
        const token: LinkToken = {
          type: 'link',
          text: link[1] ?? '',
          href: link[2] ?? '',
          raw,
          startOffset: offsets[i] ?? 0,
          endOffset: endOffsetAfter(offsets, i + link[0].length - 1),
          startLine: lineAt(lines, i),
          endLine: lineAt(lines, i + link[0].length - 1),
          textStartOffset: offsets[i + 1] ?? offsets[i] ?? 0,
          textStartLine: lineAt(lines, i + 1),
        };
        if (link[3] !== undefined) token.title = link[3];
        tokens.push(token);
        i += link[0].length;
        continue;
      }
    }
    if (char === '*' || char === '_') {
      let run = 1;
      while (content[i + run] === char) run += 1;
      let remaining = run;
      while (remaining > 0) {
        const length = remaining >= 3 ? 3 : remaining;
        const marker = char.repeat(length);
        tokens.push({
          type: 'delimiter',
          marker,
          raw: marker,
          startOffset: offsets[i] ?? 0,
          endOffset: endOffsetAfter(offsets, i + length - 1),
          startLine: lineAt(lines, i),
          endLine: lineAt(lines, i + length - 1),
        });
        i += length;
        remaining -= length;
      }
      continue;
    }
    if (char === '~' && content[i + 1] === '~') {
      tokens.push({
        type: 'delimiter',
        marker: '~~',
        raw: '~~',
        startOffset: offsets[i] ?? 0,
        endOffset: endOffsetAfter(offsets, i + 1),
        startLine: lineAt(lines, i),
        endLine: lineAt(lines, i + 1),
      });
      i += 2;
      continue;
    }
    if (char === '\n') {
      tokens.push({
        type: 'lineBreak',
        raw: lineEnding,
        startOffset: offsets[i] ?? 0,
        endOffset: (offsets[i] ?? 0) + lineEnding.length,
        startLine: lineAt(lines, i),
        endLine: lineAt(lines, i),
      });
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < content.length && !isSpecial(content[j])) j += 1;
    const raw = content.slice(i, j);
    tokens.push({
      type: 'text',
      value: raw,
      raw,
      startOffset: offsets[i] ?? 0,
      endOffset: endOffsetAfter(offsets, j - 1),
      startLine: lineAt(lines, i),
      endLine: lineAt(lines, j - 1),
    });
    i = j;
  }
  return tokens;
}

/** 多段（跨行）内容 → inline token；换行 token 的 raw 使用 `lineEnding`。 */
export function tokenizeInline(segments: RawSegment[], lineEnding: LineEnding = '\n'): InlineToken[] {
  return tokenizeFlat(flattenSegments(segments), lineEnding);
}

/** 单段文本（如链接文本）→ inline token；offset/行号以入参起算，内部换行递增行号。 */
export function tokenizeInlineText(text: string, baseOffset: number, baseLine = 1, lineEnding: LineEnding = '\n'): InlineToken[] {
  const offsets: number[] = [];
  const lines: number[] = [];
  let line = baseLine;
  for (let index = 0; index < text.length; index += 1) {
    offsets.push(baseOffset + index);
    lines.push(line);
    if (text[index] === '\n') line += 1;
  }
  return tokenizeFlat({ content: text, offsets, lines }, lineEnding);
}
