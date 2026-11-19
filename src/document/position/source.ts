/**
 * source 坐标换算：绝对 offset ↔ `{line, column}`。
 *
 * 语义：行号 1-based；列号 0-based（UTF-16 code unit）；换行按 `\n` 计（CRLF 的 `\r`
 * 归入行尾，不单独成行）。空源码的行数为 0（与 lexer/document.sourceLines 一致）。
 */
export interface LineIndex {
  /** 每行起始绝对 offset；行号 = 下标 + 1。空源码为 []。 */
  starts: number[];
}

export interface LineColumn {
  line: number;
  column: number;
}

export function buildLineIndex(source: string): LineIndex {
  if (source === '') return { starts: [] };
  const starts: number[] = [0];
  for (let i = 0; i < source.length; i += 1) {
    if (source.charCodeAt(i) === 10) starts.push(i + 1);
  }
  return { starts };
}

export function lineCountOf(index: LineIndex): number {
  return index.starts.length;
}

/** 二分查找 offset 所在行号（1-based）与列号（0-based）。 */
export function offsetToLineColumn(index: LineIndex, offset: number): LineColumn {
  const starts = index.starts;
  if (starts.length === 0) return { line: 1, column: 0 };
  const target = Math.max(0, offset);
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if ((starts[mid] ?? 0) <= target) low = mid;
    else high = mid - 1;
  }
  return { line: low + 1, column: target - (starts[low] ?? 0) };
}

/** `{line, column}` → 绝对 offset；越界按最近合法位置夹取。 */
export function lineColumnToOffset(index: LineIndex, line: number, column: number): number {
  const starts = index.starts;
  if (starts.length === 0) return 0;
  const lineIndex = Math.min(Math.max(1, Math.floor(line)), starts.length) - 1;
  const start = starts[lineIndex] ?? 0;
  const next = lineIndex + 1 < starts.length ? (starts[lineIndex + 1] ?? start) : Number.POSITIVE_INFINITY;
  const maxColumn = next === Number.POSITIVE_INFINITY ? Number.POSITIVE_INFINITY : next - start - 1;
  return start + Math.max(0, Math.min(Math.floor(column), maxColumn));
}

export function offsetAtLineStart(index: LineIndex, line: number): number {
  const lineIndex = Math.max(0, Math.floor(line) - 1);
  return index.starts[lineIndex] ?? index.starts[index.starts.length - 1] ?? 0;
}
