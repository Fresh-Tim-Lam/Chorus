import { codeBlockNode } from '../../../../ast/create.js';
import type { CodeBlock } from '../../../../ast/types.js';
import type { RawCode } from '../../lexer/raw-types.js';
import type { BlockParseContext } from '../context.js';

export function buildCode(raw: RawCode, ctx: BlockParseContext): CodeBlock {
  return codeBlockNode(ctx.nextId(), raw.lang, raw.code, raw.range, {
    fence: raw.fence,
    info: raw.info,
    closed: raw.closed,
    indent: raw.indent,
    closingFence: raw.closingFence,
    codeLines: raw.codeLines,
    gapBefore: raw.gapBefore,
    gapText: raw.gapText,
  });
}
