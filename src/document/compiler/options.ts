/** 编译选项校验：格式白名单与 maxBytes 合法性；非法即抛 DocumentCompileError。 */
import { DocumentCompileError } from '../contract/errors.js';
import { DOCUMENT_FORMATS, type DocumentFormat } from '../contract/formats.js';
import { DEFAULT_MAX_DOCUMENT_BYTES } from '../contract/limits.js';

export function resolveFormat(format: DocumentFormat | undefined, fallback: DocumentFormat): DocumentFormat {
  const resolved = format ?? fallback;
  if (!(DOCUMENT_FORMATS as readonly string[]).includes(resolved)) {
    throw new DocumentCompileError('UNSUPPORTED_FORMAT', `unsupported document format: ${String(resolved)}`);
  }
  return resolved;
}

export function resolveMaxBytes(maxBytes: number | undefined): number {
  if (maxBytes === undefined) return DEFAULT_MAX_DOCUMENT_BYTES;
  if (!Number.isFinite(maxBytes) || maxBytes <= 0) {
    throw new DocumentCompileError('INVALID_INPUT', 'maxBytes must be a positive finite number');
  }
  return Math.floor(maxBytes);
}
