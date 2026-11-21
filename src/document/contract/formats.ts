export const DOCUMENT_FORMATS = ['markdown'] as const;
export type DocumentFormat = (typeof DOCUMENT_FORMATS)[number];
export interface CompileOptions {
  format?: DocumentFormat;
  maxBytes?: number;
  sourcePath?: string;
}
export interface DocumentStats {
  bytes: number;
  lines: number;
  blocks: number;
}
