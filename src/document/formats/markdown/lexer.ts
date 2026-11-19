/** 兼容 facade：词法实现已迁至 `lexer/`；保留旧路径/旧导出名（含 task-88 恢复的 `RawListItem` 别名），只做再导出。 */
export { lexMarkdown } from './lexer/block.js';
export { splitSourceLines, detectLineEnding, countTrailingNewlines, countLineEndings, isBlankLine, rangeOfLines } from './lexer/lines.js';
export type { SourceLine } from './lexer/lines.js';
export type {
  LexedDocument as LexResult,
  LexedDocument,
  RawBlock,
  RawBlockquote,
  RawCode,
  RawHeading,
  RawList,
  RawListItem,
  RawListItemData,
  RawParagraph,
  RawSegment,
  RawThematicBreak,
} from './lexer/raw-types.js';
export type { InlineToken } from './lexer/inline.js';
