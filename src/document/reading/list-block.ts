import { listBlock, listItemNode, paragraphBlock } from '../ast/create.js';
import type { ListBlock, ListItem } from '../ast/types.js';
import type { RawListItemData, RawList, RawSegment } from '../formats/markdown/lexer/raw-types.js';
import type { BlockParseContext } from '../formats/markdown/parser/context.js';
import { parseInlineSegments } from '../formats/markdown/parser/inline/index.js';

interface Frame {
  indent: number;
  ordered: boolean;
  start: number;
  parent: ListItem | null;
  items: ListItem[];
}

function isOrdered(marker: string): boolean {
  return /^\d+[.)]$/.test(marker);
}

function taskPrefix(segments: RawSegment[]): { checked: boolean; marker: '[ ]' | '[x]' | '[X]'; rest: RawSegment[] } | null {
  const first = segments[0];
  if (!first) return null;
  const match = /^\[([ xX])\]\s+/.exec(first.text);
  if (!match) return null;
  const marker = `[${match[1] ?? ' '}]` as '[ ]' | '[x]' | '[X]';
  const shifted: RawSegment = { ...first, text: first.text.slice(match[0].length), startOffset: first.startOffset + match[0].length };
  return { checked: (match[1] ?? ' ').toLowerCase() === 'x', marker, rest: shifted.text === '' ? segments.slice(1) : [shifted, ...segments.slice(1)] };
}

function buildItem(item: RawListItemData, ctx: BlockParseContext, itemId: string, task: ReturnType<typeof taskPrefix>): ListItem {
  const segments = task ? task.rest : item.segments;
  const first = segments[0];
  const last = segments[segments.length - 1];
  const range = { ...item.range, endLine: last?.line ?? item.range.endLine, endOffset: last?.endOffset ?? item.range.endOffset };
  const inner = {
    startLine: first?.line ?? item.range.startLine,
    endLine: last?.line ?? item.range.endLine,
    startOffset: first?.startOffset ?? item.range.startOffset,
    endOffset: last?.endOffset ?? item.range.endOffset,
  };
  const paragraph = paragraphBlock(ctx.nextId(), parseInlineSegments(segments, ctx.lineEnding), inner);
  const node = listItemNode(itemId, [paragraph], range, {
    marker: item.marker,
    markerSpace: item.markerSpace,
    indent: item.indent,
    ...(item.number !== undefined ? { number: item.number } : {}),
  });
  if (task) node.task = { checked: task.checked, marker: task.marker };
  return node;
}

function finishList(frame: Frame, id: string, raw: RawList): ListBlock {
  const first = frame.items[0];
  const last = frame.items[frame.items.length - 1];
  const range = {
    startLine: first?.range.startLine ?? raw.range.startLine,
    endLine: last?.range.endLine ?? raw.range.endLine,
    startOffset: first?.range.startOffset ?? raw.range.startOffset,
    endOffset: last?.range.endOffset ?? raw.range.endOffset,
  };
  return listBlock(id, frame.ordered, frame.start, frame.items, range);
}

export function buildReadingList(raw: RawList, ctx: BlockParseContext): ListBlock {
  const rootId = ctx.nextId();
  let itemCounter = 0;
  const frames: Frame[] = [{ indent: raw.items[0]?.indent.length ?? 0, ordered: raw.ordered, start: raw.start, parent: null, items: [] }];
  const finish = (frame: Frame): void => {
    if (!frame.parent || frame.items.length === 0) return;
    const nested = finishList(frame, ctx.nextId(), raw);
    frame.parent.children.push(nested);
    frame.parent.range = { ...frame.parent.range, endLine: nested.range.endLine, endOffset: nested.range.endOffset };
  };
  for (const item of raw.items) {
    const indent = item.indent.length;
    while (frames.length > 1 && indent < (frames[frames.length - 1]?.indent ?? 0)) finish(frames.pop() as Frame);
    let frame = frames[frames.length - 1] as Frame;
    if (indent > frame.indent && frame.items.length > 0) {
      frame = { indent, ordered: isOrdered(item.marker), start: item.number ?? 1, parent: frame.items[frame.items.length - 1] as ListItem, items: [] };
      frames.push(frame);
    }
    itemCounter += 1;
    frame.items.push(buildItem(item, ctx, `${rootId}-i${itemCounter}`, taskPrefix(item.segments)));
  }
  while (frames.length > 1) finish(frames.pop() as Frame);
  const root = finishList(frames[0] as Frame, rootId, raw);
  root.gapBefore = raw.gapBefore;
  if (raw.gapText) root.gapText = raw.gapText;
  return root;
}
