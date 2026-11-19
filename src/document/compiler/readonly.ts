/**
 * 只读 AST/位置 API（additive，不改变 compileDocument 契约）。
 *
 * 供未来编辑器/双向同步层使用：解析 + 位置索引，不渲染 HTML。
 */
import type { DocumentAst } from '../ast/document.js';
import { buildPositionIndex, type DocumentIndex } from '../position/ast.js';
import { parseMarkdownDocument } from '../formats/markdown/index.js';
import { DocumentCompileError } from '../contract/errors.js';
import { utf8ByteLength } from '../contract/limits.js';
import type { CompileOptions } from '../contract/formats.js';
import { resolveFormat, resolveMaxBytes } from './options.js';

/** 解析文档源码为 AST（含源码范围、空行/文件尾保真字段）；失败抛 DocumentCompileError。 */
export function parseDocument(source: unknown, options: CompileOptions = {}): DocumentAst {
  if (typeof source !== 'string') {
    throw new DocumentCompileError('INVALID_INPUT', 'document source must be a string');
  }
  resolveFormat(options.format, 'markdown');
  const maxBytes = resolveMaxBytes(options.maxBytes);
  const bytes = utf8ByteLength(source);
  if (bytes > maxBytes) {
    throw new DocumentCompileError('TOO_LARGE', `document is ${bytes} bytes; maxBytes is ${maxBytes}`);
  }
  return parseMarkdownDocument(source);
}

/** 为 AST 构建源码位置索引（source↔AST↔rendered 映射入口）。 */
export function indexDocument(ast: DocumentAst): DocumentIndex {
  return buildPositionIndex(ast);
}
