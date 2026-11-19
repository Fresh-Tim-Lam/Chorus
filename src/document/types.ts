/**
 * 文档编译/预览能力（S3-3e）：与格式无关的 AST、源码范围与编译结果契约。
 *
 * 首版只实现 Markdown 适配器；未来代码语言解析应放 `src/code-intel/languages/*`，
 * 不按语言建 `src/c`/`src/python` 顶层目录。
 */
export const DOCUMENT_FORMATS = ['markdown'] as const;
export type DocumentFormat = (typeof DOCUMENT_FORMATS)[number];

/** 1-based 行号；offset 为 UTF-16 code unit 的 0-based 字符偏移。 */
export interface SourceRange {
  startLine: number;
  endLine: number;
  startOffset: number;
  endOffset: number;
}

export interface TextInline {
  type: 'text';
  value: string;
}

export interface StrongInline {
  type: 'strong';
  children: InlineNode[];
}

export interface EmphasisInline {
  type: 'emphasis';
  children: InlineNode[];
}

export interface StrikethroughInline {
  type: 'strikethrough';
  children: InlineNode[];
}

export interface InlineCodeInline {
  type: 'inlineCode';
  value: string;
}

export interface LinkInline {
  type: 'link';
  href: string;
  children: InlineNode[];
}

export interface LineBreakInline {
  type: 'lineBreak';
}

export type InlineNode =
  | TextInline
  | StrongInline
  | EmphasisInline
  | StrikethroughInline
  | InlineCodeInline
  | LinkInline
  | LineBreakInline;

interface BlockBase {
  id: string;
  range: SourceRange;
}

export interface HeadingBlock extends BlockBase {
  type: 'heading';
  level: number;
  children: InlineNode[];
}

export interface ParagraphBlock extends BlockBase {
  type: 'paragraph';
  children: InlineNode[];
}

export interface CodeBlock extends BlockBase {
  type: 'codeBlock';
  lang: string;
  code: string;
}

export interface BlockquoteBlock extends BlockBase {
  type: 'blockquote';
  children: BlockNode[];
}

export interface ListItem {
  id: string;
  range: SourceRange;
  children: BlockNode[];
}

export interface ListBlock extends BlockBase {
  type: 'list';
  ordered: boolean;
  start: number;
  items: ListItem[];
}

export interface ThematicBreakBlock extends BlockBase {
  type: 'thematicBreak';
}

export type BlockNode = HeadingBlock | ParagraphBlock | CodeBlock | BlockquoteBlock | ListBlock | ThematicBreakBlock;

export interface DocumentAst {
  type: 'document';
  format: DocumentFormat;
  sourceLines: number;
  blocks: BlockNode[];
}

export interface SourceMapEntry {
  blockId: string;
  type: BlockNode['type'];
  range: SourceRange;
  lineCount: number;
  text: string;
}

export interface SourceMap {
  format: DocumentFormat;
  lineCount: number;
  blocks: SourceMapEntry[];
  getBlockAtLine(line: number): SourceMapEntry | undefined;
  getBlockAtOffset(offset: number): SourceMapEntry | undefined;
}

export interface CompileOptions {
  format?: DocumentFormat;
  /** UTF-8 字节上限；默认 256 KiB。 */
  maxBytes?: number;
}

export interface DocumentStats {
  bytes: number;
  lines: number;
  blocks: number;
}

export interface CompileResult {
  format: DocumentFormat;
  ast: DocumentAst;
  html: string;
  sourceMap: SourceMap;
  stats: DocumentStats;
}

export const DEFAULT_MAX_DOCUMENT_BYTES = 256 * 1024;

export type DocumentErrorCode = 'INVALID_INPUT' | 'UNSUPPORTED_FORMAT' | 'TOO_LARGE';

export class DocumentCompileError extends Error {
  readonly code: DocumentErrorCode;

  constructor(code: DocumentErrorCode, message: string) {
    super(message);
    this.name = 'DocumentCompileError';
    this.code = code;
  }
}

/** 浏览器/Node 均可用的 UTF-8 字节数（不依赖 Buffer）。 */
export function utf8ByteLength(value: string): number {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(value).length;
  let bytes = 0;
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4;
  }
  return bytes;
}

export function sourceTextForRange(source: string, range: SourceRange): string {
  return source.slice(range.startOffset, range.endOffset);
}
