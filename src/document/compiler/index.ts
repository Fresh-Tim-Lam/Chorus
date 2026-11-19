/**
 * 文档编译入口：source → AST → 安全 HTML → source map。
 *
 * 格式无关壳；首版只注册 Markdown 适配器。编译失败必须显式抛 DocumentCompileError，
 * 不把空字符串/损坏输入伪装成成功文档。
 */
import { DocumentCompileError } from '../contract/errors.js';
import { utf8ByteLength } from '../contract/limits.js';
import type { CompileOptions } from '../contract/formats.js';
import { parseMarkdownDocument } from '../formats/markdown/index.js';
import { renderDocumentHtml } from '../render/block.js';
import { buildSourceMap } from '../source-map/index.js';
import { resolveFormat, resolveMaxBytes } from './options.js';
import type { CompileResult } from './result.js';

export { indexDocument, parseDocument } from './readonly.js';
export type { CompileResult } from './result.js';

/** 编译 Markdown/文档源码；空字符串返回空文档（不是错误）。 */
export function compileDocument(source: unknown, options: CompileOptions = {}): CompileResult {
  if (typeof source !== 'string') {
    throw new DocumentCompileError('INVALID_INPUT', 'document source must be a string');
  }
  const format = resolveFormat(options.format, 'markdown');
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
