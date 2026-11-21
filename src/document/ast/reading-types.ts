/** 阅读增强 AST 扩展：table / frontmatter / task list。独立于基础内核，避免冻结文件增长。 */
import type { SourceRange } from '../contract/range.js';
import type { InlineNode } from './types.js';

export interface ReadingBlockBase {
  id: string;
  range: SourceRange;
  gapBefore?: number;
  gapText?: string[];
}

export interface FrontmatterBlock extends ReadingBlockBase {
  type: 'frontmatter';
  raw: string;
  text: string;
}

export type TableAlignment = 'left' | 'center' | 'right' | null;

export interface TableCell {
  id: string;
  range: SourceRange;
  children: InlineNode[];
  alignment: TableAlignment;
}

export interface TableRow {
  id: string;
  range: SourceRange;
  cells: TableCell[];
}

export interface TableBlock extends ReadingBlockBase {
  type: 'table';
  alignments: TableAlignment[];
  header: TableRow;
  rows: TableRow[];
  raw?: string;
}

export interface ListItemTask {
  checked: boolean;
  marker: '[ ]' | '[x]' | '[X]';
}

export type ReadingBlock = FrontmatterBlock | TableBlock;

declare module './types.js' {
  interface ListItem {
    /** GFM task list 状态；仅识别到 `[ ]`/`[x]` 前缀时存在。 */
    task?: ListItemTask;
  }
}
