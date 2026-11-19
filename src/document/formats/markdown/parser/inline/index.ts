/**
 * 行内 AST 构造入口：token → InlineNode[]。
 *
 * 顺序：合并 text/escape → lineBreak/code/link → delimiter 配对容器（递归）。
 * 未配对 delimiter 降级为 text；图片等未支持语法已在 lexer 层降级为 text。
 * 跨行 token 的 range/raw 由 lexer 按真实换行符提供（CRLF 文档为 `\r\n`）。
 */
import {
  boldItalicInline,
  emphasisInline,
  inlineCodeInline,
  lineBreakInline,
  strikethroughInline,
  strongInline,
  textInline,
} from '../../../../ast/create.js';
import type { LineEnding } from '../../../../ast/document.js';
import type { InlineNode } from '../../../../ast/types.js';
import type { SourceRange } from '../../../../contract/range.js';
import { tokenizeInline, type InlineToken } from '../../lexer/inline.js';
import type { RawSegment } from '../../lexer/raw-types.js';
import { pairDelimiters } from './emphasis.js';
import { buildLinkNode } from './link.js';
import { mergeTextTokens } from './text.js';

export function tokenRange(token: InlineToken): SourceRange {
  return {
    startLine: token.startLine,
    endLine: token.endLine,
    startOffset: token.startOffset,
    endOffset: token.endOffset,
  };
}

function spanRange(first: InlineToken, last: InlineToken): SourceRange {
  return {
    startLine: first.startLine,
    endLine: last.endLine,
    startOffset: first.startOffset,
    endOffset: last.endOffset,
  };
}

function makeDelimited(marker: string, children: InlineNode[], range: SourceRange): InlineNode {
  switch (marker) {
    case '***':
    case '___':
      return boldItalicInline(children, range, marker);
    case '**':
    case '__':
      return strongInline(children, range, marker);
    case '~~':
      return strikethroughInline(children, range, marker);
    default:
      return emphasisInline(children, range, marker);
  }
}

function buildNodes(
  tokens: InlineToken[],
  from: number,
  to: number,
  pairs: Map<number, number>,
  lineEnding: LineEnding,
): InlineNode[] {
  const out: InlineNode[] = [];
  let index = from;
  while (index < to) {
    const token = tokens[index];
    if (!token) {
      index += 1;
      continue;
    }
    if (token.type === 'text' || token.type === 'escape') {
      let end = index;
      while (end < to) {
        const candidate = tokens[end];
        if (candidate?.type !== 'text' && candidate?.type !== 'escape') break;
        end += 1;
      }
      const merged = mergeTextTokens(tokens, index, end);
      if (merged) out.push(merged);
      index = end;
      continue;
    }
    if (token.type === 'lineBreak') {
      out.push(lineBreakInline(tokenRange(token), token.raw));
      index += 1;
      continue;
    }
    if (token.type === 'code') {
      out.push(inlineCodeInline(token.value, tokenRange(token), token.delimiter, token.raw));
      index += 1;
      continue;
    }
    if (token.type === 'link') {
      out.push(buildLinkNode(token, (linkTokens) => buildNodes(linkTokens, 0, linkTokens.length, pairDelimiters(linkTokens), lineEnding)));
      index += 1;
      continue;
    }
    const closingIndex = pairs.get(index);
    const closing = closingIndex !== undefined ? tokens[closingIndex] : undefined;
    if (closingIndex !== undefined && closing && closingIndex < to) {
      const children = buildNodes(tokens, index + 1, closingIndex, pairs, lineEnding);
      out.push(makeDelimited(token.marker, children, spanRange(token, closing)));
      index = closingIndex + 1;
      continue;
    }
    out.push(textInline(token.marker, tokenRange(token), token.marker));
    index += 1;
  }
  return out;
}

export function parseInlineTokens(tokens: InlineToken[], lineEnding: LineEnding = '\n'): InlineNode[] {
  return buildNodes(tokens, 0, tokens.length, pairDelimiters(tokens), lineEnding);
}

export function parseInlineSegments(segments: RawSegment[], lineEnding: LineEnding = '\n'): InlineNode[] {
  return parseInlineTokens(tokenizeInline(segments, lineEnding), lineEnding);
}
