import type { DocumentAst } from '../ast/document.js';
import type { DocumentFormat, DocumentStats } from '../contract/formats.js';
import type { SourceMap } from '../source-map/types.js';
import type { TocEntry } from '../render/toc.js';
export interface CompileResult {
  format: DocumentFormat;
  ast: DocumentAst;
  html: string;
  sourceMap: SourceMap;
  stats: DocumentStats;
  toc: TocEntry[];
}
