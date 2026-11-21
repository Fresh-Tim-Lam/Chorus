import { DocumentCompileError } from '../contract/errors.js';
import { utf8ByteLength } from '../contract/limits.js';
import type { CompileOptions } from '../contract/formats.js';
import { parseMarkdownDocument } from '../formats/markdown/index.js';
import { renderReadingDocument } from '../render/block.js';
import { buildSourceMap } from '../source-map/index.js';
import { resolveFormat, resolveMaxBytes } from './options.js';
import type { CompileResult } from './result.js';
export { indexDocument, parseDocument } from './readonly.js';
export type { CompileResult } from './result.js';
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
  const reading = renderReadingDocument(ast, { sourcePath: options.sourcePath });
  return {
    format,
    ast,
    html: reading.html,
    toc: reading.toc,
    sourceMap,
    stats: { bytes, lines: ast.sourceLines, blocks: ast.blocks.length },
  };
}
export function compileMarkdown(source: unknown, options: Omit<CompileOptions, 'format'> = {}): CompileResult {
  return compileDocument(source, { ...options, format: 'markdown' });
}
