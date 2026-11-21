import type { BlockNode } from '../../../../ast/types.js';
import type { RawBlock } from '../../lexer/raw-types.js';
import type { BlockParseContext } from '../context.js';
import { buildCode } from './code.js'; import { buildHeading } from './heading.js';
import { buildList } from './list.js'; import { buildParagraph } from './paragraph.js';
import { buildBlockquote } from './quote.js'; import { buildThematicBreak } from './thematic.js';
import { buildFrontmatter } from '../../../../reading/frontmatter-block.js'; import { buildTable } from '../../../../reading/table-block.js';
export function parseBlocks(rawBlocks: RawBlock[], ctx: BlockParseContext): BlockNode[] {
  const blocks: BlockNode[] = [];
  for (const raw of rawBlocks) {
    switch (raw.kind) {
      case 'heading':
        blocks.push(buildHeading(raw, ctx));
        break;
      case 'paragraph':
        blocks.push(buildParagraph(raw, ctx));
        break;
      case 'code':
        blocks.push(buildCode(raw, ctx));
        break;
      case 'blockquote':
        blocks.push(buildBlockquote(raw, ctx));
        break;
      case 'list':
        blocks.push(buildList(raw, ctx));
        break;
      case 'thematicBreak':
        blocks.push(buildThematicBreak(raw, ctx));
        break;
      case 'frontmatter':
        blocks.push(buildFrontmatter(raw, ctx));
        break;
      case 'table':
        blocks.push(buildTable(raw, ctx));
        break;
    }
  }
  return blocks;
}
