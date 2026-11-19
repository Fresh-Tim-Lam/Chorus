import { listBlock, listItemNode, paragraphBlock } from '../../../../ast/create.js';
import type { ListBlock, ListItem } from '../../../../ast/types.js';
import type { SourceRange } from '../../../../contract/range.js';
import type { RawList } from '../../lexer/raw-types.js';
import type { BlockParseContext } from '../context.js';
import { parseInlineSegments } from '../inline/index.js';

function innerRange(item: RawList['items'][number]): SourceRange {
  const first = item.segments[0];
  const last = item.segments[item.segments.length - 1];
  return {
    startLine: first?.line ?? item.range.startLine,
    endLine: last?.line ?? item.range.endLine,
    startOffset: first?.startOffset ?? item.range.startOffset,
    endOffset: last?.endOffset ?? item.range.endOffset,
  };
}

export function buildList(raw: RawList, ctx: BlockParseContext): ListBlock {
  const id = ctx.nextId();
  const items: ListItem[] = raw.items.map((item, index) => {
    const itemId = `${id}-i${index + 1}`;
    const paragraph = paragraphBlock(ctx.nextId(), parseInlineSegments(item.segments, ctx.lineEnding), innerRange(item));
    return listItemNode(itemId, [paragraph], item.range, {
      marker: item.marker,
      markerSpace: item.markerSpace,
      indent: item.indent,
      ...(item.number !== undefined ? { number: item.number } : {}),
    });
  });
  return listBlock(id, raw.ordered, raw.start, items, raw.range, raw.gapBefore, raw.gapText);
}
