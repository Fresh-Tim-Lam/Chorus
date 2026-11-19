import { blockquoteBlock, paragraphBlock } from '../../../../ast/create.js';
import type { BlockquoteBlock } from '../../../../ast/types.js';
import type { SourceRange } from '../../../../contract/range.js';
import type { RawBlockquote } from '../../lexer/raw-types.js';
import type { BlockParseContext } from '../context.js';
import { parseInlineSegments } from '../inline/index.js';

/** 引用块内层段落：range 收窄到内容（不含 `>` 前缀），行号沿用原文行。 */
function innerRange(raw: RawBlockquote): SourceRange {
  const first = raw.segments[0];
  const last = raw.segments[raw.segments.length - 1];
  return {
    startLine: first?.line ?? raw.range.startLine,
    endLine: last?.line ?? raw.range.endLine,
    startOffset: first?.startOffset ?? raw.range.startOffset,
    endOffset: last?.endOffset ?? raw.range.endOffset,
  };
}

export function buildBlockquote(raw: RawBlockquote, ctx: BlockParseContext): BlockquoteBlock {
  const id = ctx.nextId();
  const child = paragraphBlock(ctx.nextId(), parseInlineSegments(raw.segments, ctx.lineEnding), innerRange(raw));
  return blockquoteBlock(id, [child], raw.range, {
    prefixes: raw.prefixes,
    gapBefore: raw.gapBefore,
    gapText: raw.gapText,
  });
}
