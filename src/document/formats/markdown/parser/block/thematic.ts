import { thematicBreakBlock } from '../../../../ast/create.js';
import type { ThematicBreakBlock } from '../../../../ast/types.js';
import type { RawThematicBreak } from '../../lexer/raw-types.js';
import type { BlockParseContext } from '../context.js';

export function buildThematicBreak(raw: RawThematicBreak, ctx: BlockParseContext): ThematicBreakBlock {
  return thematicBreakBlock(ctx.nextId(), raw.range, raw.marker, raw.gapBefore, raw.gapText);
}
