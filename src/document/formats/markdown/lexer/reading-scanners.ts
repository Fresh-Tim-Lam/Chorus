/** 阅读增强块扫描：YAML frontmatter + GFM 表格；只产出原始切片/offset。 */
import type { RawBlock, RawFrontmatter, RawTable, RawTableCell } from './raw-types.js';
import { isBlankLine, rangeOfLines, type SourceLine } from './lines.js';

const FRONTMATTER_BOUNDARY = /^---\s*$/;
const TABLE_DELIMITER_CELL = /^:?-{3,}:?$/;

export function isFrontmatterStart(lines: SourceLine[], index: number): boolean {
  return index === 0 && lines[0]?.text.trim() === '---';
}

export function scanFrontmatter(lines: SourceLine[], start: number): { block: RawFrontmatter; next: number } | null {
  const close = lines.findIndex((line, index) => index > start && /^(?:---|\.\.\.)\s*$/.test(line.text));
  if (close < 0) return null;
  const end = lines[close];
  if (!end) return null;
  const raw = lines.slice(start, close + 1).map((line) => line.text).join('\n');
  return {
    block: {
      kind: 'frontmatter',
      raw,
      text: raw,
      range: rangeOfLines(lines, start, close),
      gapBefore: 0,
    },
    next: close + 1,
  };
}

function splitPipes(text: string): Array<{ text: string; start: number; end: number }> {
  const cells: Array<{ text: string; start: number; end: number }> = [];
  let start = text.trimStart().startsWith('|') ? text.indexOf('|') + 1 : 0;
  let current = '';
  let cellStart = start;
  for (let index = start; index <= text.length; index += 1) {
    const char = text[index];
    if (index === text.length || (char === '|' && text[index - 1] !== '\\')) {
      const raw = current;
      const leading = raw.length - raw.trimStart().length;
      const trimmed = raw.trim();
      const closingTrailingPipe = index === text.length && trimmed === '' && text.trimEnd().endsWith('|');
      if (!closingTrailingPipe && (trimmed !== '' || cells.length > 0)) cells.push({ text: trimmed, start: cellStart + leading, end: cellStart + leading + trimmed.length });
      current = '';
      cellStart = index + 1;
      continue;
    }
    current += char;
  }
  return cells;
}

function delimiterCells(text: string): Array<'left' | 'center' | 'right' | null> | null {
  const segments = splitPipes(text);
  if (segments.length === 0 || !segments.every((segment) => TABLE_DELIMITER_CELL.test(segment.text))) return null;
  return segments.map((segment) => {
    const left = segment.text.startsWith(':');
    const right = segment.text.endsWith(':');
    return left && right ? 'center' : right ? 'right' : left ? 'left' : null;
  });
}

export function isTableStart(lines: SourceLine[], index: number): boolean {
  const line = lines[index];
  const next = lines[index + 1];
  if (!line || !next || !line.text.includes('|') || !next.text.includes('|')) return false;
  return delimiterCells(next.text) !== null;
}

function rawCells(line: SourceLine): RawTableCell[] {
  return splitPipes(line.text).map((cell) => ({
    text: cell.text,
    line: line.number,
    startOffset: line.startOffset + cell.start,
    endOffset: line.startOffset + cell.end,
  }));
}

export function scanReadingBlock(lines: SourceLine[], index: number): { block: RawBlock; next: number } | null {
  if (isFrontmatterStart(lines, index)) return scanFrontmatter(lines, index);
  if (isTableStart(lines, index)) return scanTable(lines, index);
  return null;
}

export function scanTable(lines: SourceLine[], start: number): { block: RawTable; next: number } {
  const delimiter = lines[start + 1];
  const alignments = delimiter ? delimiterCells(delimiter.text) : null;
  if (!delimiter || !alignments) throw new Error('scanTable called without delimiter');
  const header = rawCells(lines[start] as SourceLine);
  const rows: RawTableCell[][] = [];
  let index = start + 2;
  while (index < lines.length) {
    const line = lines[index];
    if (!line || isBlankLine(line) || !line.text.includes('|')) break;
    rows.push(rawCells(line));
    index += 1;
  }
  const raw = lines.slice(start, index).map((line) => line.text).join('\n');
  return {
    block: {
      kind: 'table',
      alignments,
      header,
      rows,
      raw,
      range: rangeOfLines(lines, start, index - 1),
      gapBefore: 0,
    },
    next: index,
  };
}
