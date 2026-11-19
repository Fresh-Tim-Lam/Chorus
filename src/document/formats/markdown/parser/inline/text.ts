/**
 * text/escape token 合并：保持既有 AST 契约（转义折入 text，不新增 escape 节点），
 * 同时用 `raw` 保留源码原始切片，供 position 做 value↔raw 偏移换算。
 */
import { textInline } from '../../../../ast/create.js';
import { unescapeTextRaw } from '../../../../ast/text.js';
import type { TextInline } from '../../../../ast/types.js';
import type { InlineToken } from '../../lexer/inline.js';

/** 合并 `[from, to)` 区间的连续 text/escape token；区间内无内容时返回 undefined。 */
export function mergeTextTokens(tokens: InlineToken[], from: number, to: number): TextInline | undefined {
  const first = tokens[from];
  const last = tokens[to - 1];
  if (!first || !last) return undefined;
  let raw = '';
  for (let index = from; index < to; index += 1) {
    const token = tokens[index];
    if (token) raw += token.raw;
  }
  if (raw === '') return undefined;
  return textInline(unescapeTextRaw(raw), {
    startLine: first.startLine,
    endLine: last.endLine,
    startOffset: first.startOffset,
    endOffset: last.endOffset,
  }, raw);
}

/** 该 token 是否属于可合并的文本族（text 或 escape）。 */
export function isTextToken(token: InlineToken | undefined): boolean {
  return token?.type === 'text' || token?.type === 'escape';
}
