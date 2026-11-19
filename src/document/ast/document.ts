/**
 * 文档根契约：格式、行数、block 列表与**逐字节 round-trip 所需**的尾部换行信息。
 *
 * 空行不建模为 block：用每个 block 的 `gapBefore` + 文档的 `trailingNewlines`
 * 表达，保持既有 `blocks.length` / block id 契约稳定。
 */
import type { DocumentFormat } from '../contract/formats.js';
import type { BlockNode } from './types.js';

export type LineEnding = '\n' | '\r\n';

export interface DocumentAst {
  type: 'document';
  format: DocumentFormat;
  sourceLines: number;
  blocks: BlockNode[];
  /** 末尾连续换行数（0 = 无尾换行）；parser 填充，source-gen 据此还原文件尾。 */
  trailingNewlines?: number;
  /** 源文档换行符风格；缺省为 `\n`。混合换行按首个检测，属已知降级。 */
  lineEnding?: LineEnding;
}
