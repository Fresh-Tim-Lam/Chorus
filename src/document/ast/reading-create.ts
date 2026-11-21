/** 阅读增强 AST 工厂：table / frontmatter（基础工厂仍在 ast/create.ts，保持冻结文件不增长）。 */
import type { InlineNode } from './types.js';
import type { SourceRange } from '../contract/range.js';
import type { FrontmatterBlock, TableAlignment, TableBlock, TableCell, TableRow } from './reading-types.js';

interface GapExtras {
  gapBefore?: number;
  gapText?: string[];
}

function withGap<T extends object>(block: T, extras: GapExtras): T {
  if (extras.gapBefore !== undefined) (block as GapExtras).gapBefore = extras.gapBefore;
  if (extras.gapText) (block as GapExtras).gapText = extras.gapText;
  return block;
}

export function frontmatterBlock(id: string, raw: string, range: SourceRange, gapBefore?: number, gapText?: string[]): FrontmatterBlock {
  return withGap({ type: 'frontmatter', id, raw, text: raw, range } as FrontmatterBlock, { gapBefore, gapText });
}

export function tableCell(id: string, children: InlineNode[], range: SourceRange, alignment: TableAlignment = null): TableCell {
  return { id, children, range, alignment };
}

export function tableRow(id: string, cells: TableCell[], range: SourceRange): TableRow {
  return { id, cells, range };
}

export function tableBlock(id: string, header: TableRow, rows: TableRow[], alignments: TableAlignment[], range: SourceRange, raw?: string, gapBefore?: number, gapText?: string[]): TableBlock {
  return withGap({ type: 'table', id, header, rows, alignments, range, ...(raw !== undefined ? { raw } : {}) } as TableBlock, { gapBefore, gapText });
}
