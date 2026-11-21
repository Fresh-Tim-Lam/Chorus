import type { ListBlock } from '../../../../ast/types.js';
import type { RawList } from '../../lexer/raw-types.js';
import type { BlockParseContext } from '../context.js';
import { buildReadingList } from '../../../../reading/list-block.js';

/** 列表构造 facade：嵌套/task 逻辑在 reading-list.ts；本文件保持旧入口行数冻结。 */
export function buildList(raw: RawList, ctx: BlockParseContext): ListBlock {
  return buildReadingList(raw, ctx);
}
