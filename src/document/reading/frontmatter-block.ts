/** YAML frontmatter → 只读 AST block；MVP 不解析 YAML，保留原文供隐藏/未来扩展。 */
import { frontmatterBlock } from '../ast/reading-create.js';
import type { FrontmatterBlock } from '../ast/reading-types.js';
import type { RawFrontmatter } from '../formats/markdown/lexer/raw-types.js';
import type { BlockParseContext } from '../formats/markdown/parser/context.js';

export function buildFrontmatter(raw: RawFrontmatter, ctx: BlockParseContext): FrontmatterBlock {
  return frontmatterBlock(ctx.nextId(), raw.raw, raw.range, raw.gapBefore, raw.gapText);
}
