/**
 * AST → Markdown 源码（parse 的逆操作）。
 *
 * 硬契约：能力矩阵内的文档（LF 或统一 CRLF）满足 `generateDocument(parse(src)) === src`；
 * 空行/文件尾用 `gapBefore`/`gapText`/`trailingText` 逐字节还原（含仅空白字符的空行）。
 */
import type { DocumentAst } from '../../../ast/document.js';
import { generateBlock, type GenerateContext } from './block.js';
import { generateInline, generateInlineNodes } from './inline.js';

export { canonicalFenceFor, generateBlock } from './block.js';
export { generateInline, generateInlineNodes } from './inline.js';
export type { GenerateContext } from './block.js';

export function generateDocument(ast: DocumentAst): string {
  const ctx: GenerateContext = { lineEnding: ast.lineEnding ?? '\n' };
  const eol = ctx.lineEnding;
  let out = '';
  ast.blocks.forEach((block, index) => {
    const gapCount = Math.max(0, block.gapBefore ?? 0);
    if (index > 0) out += eol;
    for (let gapIndex = 0; gapIndex < gapCount; gapIndex += 1) {
      out += (block.gapText?.[gapIndex] ?? '') + eol;
    }
    out += generateBlock(block, ctx);
  });
  out += ast.trailingText !== undefined ? ast.trailingText : eol.repeat(Math.max(0, ast.trailingNewlines ?? 0));
  return out;
}
