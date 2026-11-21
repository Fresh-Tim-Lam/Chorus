/** GFM 表格 → AST table；cell 内联仍走统一 inline parser。 */
import { tableBlock, tableCell, tableRow } from '../ast/reading-create.js';
import type { TableAlignment, TableBlock, TableCell, TableRow } from '../ast/reading-types.js';
import type { SourceRange } from '../contract/range.js';
import type { RawSegment, RawTable, RawTableCell } from '../formats/markdown/lexer/raw-types.js';
import type { BlockParseContext } from '../formats/markdown/parser/context.js';
import { parseInlineSegments } from '../formats/markdown/parser/inline/index.js';

function cellRange(cell: RawTableCell): SourceRange {
  return { startLine: cell.line, endLine: cell.line, startOffset: cell.startOffset, endOffset: cell.endOffset };
}

function buildCell(cell: RawTableCell, ctx: BlockParseContext, alignment: TableAlignment): TableCell {
  const segment: RawSegment = { text: cell.text, line: cell.line, startOffset: cell.startOffset, endOffset: cell.endOffset };
  return tableCell(ctx.nextId(), parseInlineSegments([segment], ctx.lineEnding), cellRange(cell), alignment);
}

function buildRow(cells: RawTableCell[], ctx: BlockParseContext, alignments: TableAlignment[]): TableRow {
  const parsed = cells.map((cell, index) => buildCell(cell, ctx, alignments[index] ?? null));
  const first = cells[0];
  const last = cells[cells.length - 1];
  const range: SourceRange = {
    startLine: first?.line ?? 1,
    endLine: last?.line ?? first?.line ?? 1,
    startOffset: first?.startOffset ?? 0,
    endOffset: last?.endOffset ?? first?.endOffset ?? 0,
  };
  return tableRow(ctx.nextId(), parsed, range);
}

export function buildTable(raw: RawTable, ctx: BlockParseContext): TableBlock {
  return tableBlock(
    ctx.nextId(),
    buildRow(raw.header, ctx, raw.alignments),
    raw.rows.map((row) => buildRow(row, ctx, raw.alignments)),
    raw.alignments,
    raw.range,
    raw.raw,
    raw.gapBefore,
    raw.gapText,
  );
}
