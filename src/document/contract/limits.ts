/**
 * 文档规模上限与字节计数（浏览器/Node 通用，不依赖 Buffer）。
 */
export const DEFAULT_MAX_DOCUMENT_BYTES = 256 * 1024;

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
