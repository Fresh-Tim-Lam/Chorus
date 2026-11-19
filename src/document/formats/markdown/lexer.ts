/**
 * 兼容 facade：词法实现已迁至 `lexer/`（lines / raw-types / block / block-scanners / inline）。
 * 保留旧路径与旧导出名，供既有调用方与测试继续使用；本文件只做再导出（L12 棘轮：只减不增）。
 */
export { lexMarkdown } from './lexer/block.js';
export { splitSourceLines, detectLineEnding, countTrailingNewlines, isBlankLine, rangeOfLines } from './lexer/lines.js';
export type { SourceLine } from './lexer/lines.js';
export type {
  LexedDocument as LexResult,
  LexedDocument,
  RawBlock,
  RawBlockquote,
  RawCode,
  RawHeading,
  RawList,
  RawListItemData,
  RawParagraph,
  RawSegment,
  RawThematicBreak,
} from './lexer/raw-types.js';
export type { InlineToken } from './lexer/inline.js';
