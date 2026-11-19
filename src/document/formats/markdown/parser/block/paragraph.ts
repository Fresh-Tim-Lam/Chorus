import { paragraphBlock } from '../../../../ast/create.js';
import type { ParagraphBlock } from '../../../../ast/types.js';
import type { RawParagraph } from '../../lexer/raw-types.js';
import type { BlockParseContext } from '../context.js';
import { parseInlineSegments } from '../inline/index.js';

export function buildParagraph(raw: RawParagraph, ctx: BlockParseContext): ParagraphBlock {
  return paragraphBlock(
    ctx.nextId(),
    parseInlineSegments(raw.segments, ctx.lineEnding),
    raw.range,
    raw.gapBefore,
    raw.gapText,
  );
}
