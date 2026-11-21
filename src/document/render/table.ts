/** 安全 table/cell → HTML；单元格内联仍走统一 inline renderer。 */
import type { TableBlock, TableRow } from '../ast/reading-types.js';
import { escapeHtml, renderInlineNodes, type RenderOptions } from './inline.js';

function alignmentAttr(alignment: string | null): string {
  return alignment ? ` align="${alignment}"` : '';
}

function renderRow(row: TableRow, tag: 'th' | 'td', options: RenderOptions): string {
  const cells = row.cells.map((cell) =>
    `<${tag}${alignmentAttr(cell.alignment)} data-cell-id="${escapeHtml(cell.id)}" data-src-start-offset="${cell.range.startOffset}" data-src-end-offset="${cell.range.endOffset}">${renderInlineNodes(cell.children, options)}</${tag}>`,
  ).join('');
  return `<tr data-row-id="${escapeHtml(row.id)}" data-src-start="${row.range.startLine}" data-src-end="${row.range.endLine}">${cells}</tr>`;
}

export function renderTable(block: TableBlock, options: RenderOptions = {}): string {
  return `<table><thead>${renderRow(block.header, 'th', options)}</thead><tbody>${block.rows.map((row) => renderRow(row, 'td', options)).join('')}</tbody></table>`;
}
