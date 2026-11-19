/**
 * 文档格式注册表与编译选项（与格式无关的契约层）。
 *
 * 新增格式：先在本文件登记 `DOCUMENT_FORMATS`，再由 `formats/<name>/` 提供适配器；
 * 不按语言/格式建 `src/` 顶层目录。
 */
export const DOCUMENT_FORMATS = ['markdown'] as const;

export type DocumentFormat = (typeof DOCUMENT_FORMATS)[number];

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
