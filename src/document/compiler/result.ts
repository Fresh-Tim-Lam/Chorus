/** 编译结果契约：与格式无关的 AST、安全 HTML、源码映射与统计。 */
import type { DocumentAst } from '../ast/document.js';
import type { DocumentFormat, DocumentStats } from '../contract/formats.js';
import type { SourceMap } from '../source-map/types.js';

export interface CompileResult {
  format: DocumentFormat;
  ast: DocumentAst;
  html: string;
  sourceMap: SourceMap;
  stats: DocumentStats;
}
