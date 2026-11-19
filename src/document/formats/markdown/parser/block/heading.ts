import { headingBlock } from '../../../../ast/create.js';
import type { HeadingBlock } from '../../../../ast/types.js';
import type { RawHeading } from '../../lexer/raw-types.js';
import type { BlockParseContext } from '../context.js';
import { parseInlineSegments } from '../inline/index.js';

export function buildHeading(raw: RawHeading, ctx: BlockParseContext): HeadingBlock {
  return headingBlock(ctx.nextId(), raw.level, parseInlineSegments([raw.content], ctx.lineEnding), raw.range, {
    indent: raw.indent,
    separator: raw.separator,
    closingHashes: raw.closingHashes,
    gapBefore: raw.gapBefore,
    gapText: raw.gapText,
  });
}
