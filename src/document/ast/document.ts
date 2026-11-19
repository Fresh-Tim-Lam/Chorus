/**
 * 文档根契约：格式、行数、block 列表与**逐字节 round-trip 所需**的尾部信息。
 *
 * 空行不建模为 block：用每个 block 的 `gapBefore`/`gapText` + 文档的
 * `trailingText`/`trailingNewlines` 表达，保持既有 `blocks.length` / block id 契约稳定。
 * 根节点也带 `range`（覆盖整个源码 `[0, source.length]`、行 1..max(1,lineCount)），使「所有 AST
 * 节点都有源码范围」成为可机器断言的不变量；parser 总填充，`validateDocumentRanges` 视其为必需
 * （缺失/与 source 不一致都会报 issue），但它不参与 block 级映射。
 */
import type { DocumentFormat } from '../contract/formats.js';
import type { SourceRange } from '../contract/range.js';
import type { BlockNode } from './types.js';

export type LineEnding = '\n' | '\r\n';

export interface DocumentAst {
  type: 'document';
  format: DocumentFormat;
  sourceLines: number;
  blocks: BlockNode[];
  /** 根节点源码范围（整个文档）；parser 总填充，validateDocumentRanges 视其为必需。 */
  range?: SourceRange;
  /** 末尾连续换行数（0 = 无尾换行）；parser 填充，供 AST 消费者使用。 */
  trailingNewlines?: number;
  /** 最后一个 block 结束 offset 之后的**原始字节**（含换行符与空白空行），逐字节保真。 */
  trailingText?: string;
  /** 源文档换行符风格；缺省为 `\n`。混合换行按首个检测，属已知降级。 */
  lineEnding?: LineEnding;
}
