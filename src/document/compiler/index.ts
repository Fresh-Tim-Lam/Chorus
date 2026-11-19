/**
 * 文档编译入口（S3-3e）：source → AST → 安全 HTML → source map。
 *
 * 格式无关壳；首版只注册 Markdown 适配器。编译失败必须显式抛 DocumentCompileError，
 * 不把空字符串/损坏输入伪装成成功文档。
 */
import { parseMarkdownDocument, MARKDOWN_FORMAT } from '../formats/markdown/index.js';
import { renderDocumentHtml } from '../render/html.js';
import { buildSourceMap } from '../source-map/index.js';
import {
  DEFAULT_MAX_DOCUMENT_BYTES,
  DOCUMENT_FORMATS,
  DocumentCompileError,
  utf8ByteLength,
  type CompileOptions,
  type CompileResult,
  type DocumentFormat,
} from '../types.js';

function resolveFormat(format: DocumentFormat | undefined): DocumentFormat {
  const resolved = format ?? MARKDOWN_FORMAT;
  if (!(DOCUMENT_FORMATS as readonly string[]).includes(resolved)) {
    throw new DocumentCompileError('UNSUPPORTED_FORMAT', `unsupported document format: ${String(resolved)}`);
  }
  return resolved;
}

function resolveMaxBytes(maxBytes: number | undefined): number {
  if (maxBytes === undefined) return DEFAULT_MAX_DOCUMENT_BYTES;
  if (!Number.isFinite(maxBytes) || maxBytes <= 0) {
    throw new DocumentCompileError('INVALID_INPUT', 'maxBytes must be a positive finite number');
  }
  return Math.floor(maxBytes);
}

/** 编译 Markdown/文档源码；空字符串返回空文档（不是错误）。 */
export function compileDocument(source: unknown, options: CompileOptions = {}): CompileResult {
  if (typeof source !== 'string') {
    throw new DocumentCompileError('INVALID_INPUT', 'document source must be a string');
  }
  const format = resolveFormat(options.format);
  const maxBytes = resolveMaxBytes(options.maxBytes);
  const bytes = utf8ByteLength(source);
  if (bytes > maxBytes) {
    throw new DocumentCompileError('TOO_LARGE', `document is ${bytes} bytes; maxBytes is ${maxBytes}`);
  }
  const ast = parseMarkdownDocument(source);
  const sourceMap = buildSourceMap(source, ast.blocks, ast.sourceLines);
  return {
    format,
    ast,
    html: renderDocumentHtml(ast),
    sourceMap,
    stats: { bytes, lines: ast.sourceLines, blocks: ast.blocks.length },
  };
}

/** 语义明确的便捷入口；与 compileDocument({format:'markdown'}) 等价。 */
export function compileMarkdown(source: unknown, options: Omit<CompileOptions, 'format'> = {}): CompileResult {
  return compileDocument(source, { ...options, format: 'markdown' });
}
