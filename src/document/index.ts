/** 文档编译/预览公共入口（S3-3e）；浏览器通过 `/document/index.js` 使用构建产物。 */
export { compileDocument, compileMarkdown } from './compiler/index.js';
export { MARKDOWN_FORMAT, MARKDOWN_SYNTAX, MARKDOWN_EXTENSIONS, parseMarkdownDocument } from './formats/markdown/index.js';
export { renderDocumentHtml, renderInlineNodes, escapeHtml, sanitizeHref } from './render/html.js';
export { buildSourceMap, findBlockAtLine, findBlockAtOffset, rangeLines, sourceForBlock } from './source-map/index.js';
export {
  DEFAULT_MAX_DOCUMENT_BYTES,
  DOCUMENT_FORMATS,
  DocumentCompileError,
  sourceTextForRange,
  utf8ByteLength,
} from './types.js';
export type {
  BlockNode,
  BlockquoteBlock,
  CodeBlock,
  CompileOptions,
  CompileResult,
  DocumentAst,
  DocumentErrorCode,
  DocumentFormat,
  DocumentStats,
  EmphasisInline,
  HeadingBlock,
  InlineCodeInline,
  InlineNode,
  LineBreakInline,
  LinkInline,
  ListBlock,
  ListItem,
  ParagraphBlock,
  SourceMap,
  SourceMapEntry,
  SourceRange,
  StrikethroughInline,
  StrongInline,
  TextInline,
  ThematicBreakBlock,
} from './types.js';
