/**
 * 源码范围契约（全仓库唯一的 range 语义）。
 *
 * - 行号 `startLine`/`endLine` 为 1-based；
 * - `startOffset`/`endOffset` 为 UTF-16 code unit 的 0-based 绝对偏移，对**原始源码**计；
 * - 半开/闭区间约定：`rangeContainsOffset` 含端点（光标落在边界时归属当前节点），
 *   `sourceTextForRange` 取 `[startOffset, endOffset)` 切片（与 `String#slice` 一致）。
 */
export interface SourceRange {
  startLine: number;
  endLine: number;
  startOffset: number;
  endOffset: number;
}

export function sourceTextForRange(source: string, range: SourceRange): string {
  return source.slice(range.startOffset, range.endOffset);
}

export function rangeContainsOffset(range: SourceRange, offset: number): boolean {
  return offset >= range.startOffset && offset <= range.endOffset;
}

export function rangeContainsLine(range: SourceRange, line: number): boolean {
  return line >= range.startLine && line <= range.endLine;
}

export function rangeLength(range: SourceRange): number {
  return Math.max(0, range.endOffset - range.startOffset);
}

export function rangeLineCount(range: SourceRange): number {
  return Math.max(1, range.endLine - range.startLine + 1);
}

/** 两个 range 的源码顺序比较（用于二分查找/排序）。 */
export function compareRanges(a: SourceRange, b: SourceRange): number {
  return a.startOffset - b.startOffset;
}
