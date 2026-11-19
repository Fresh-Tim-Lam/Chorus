/**
 * AST → Markdown 源码（parse 的逆操作）。
 *
 * 硬契约：能力矩阵内的 LF/统一 CRLF 文档满足 `generateDocument(parse(src)) === src`
 * （由 `tests/unit/document-source-gen.test.ts` 覆盖，含空行/文件尾换行/引用/列表保真）。
 */
import type { DocumentAst } from '../../../ast/document.js';
import { generateBlock, type GenerateContext } from './block.js';
import { generateInline, generateInlineNodes } from './inline.js';

export { generateBlock, generateInline, generateInlineNodes };
export type { GenerateContext };

export function generateDocument(ast: DocumentAst): string {
  const ctx: GenerateContext = { lineEnding: ast.lineEnding ?? '\n' };
  const eol = ctx.lineEnding;
  let out = '';
  ast.blocks.forEach((block, index) => {
    const gapBefore = Math.max(0, block.gapBefore ?? 0);
    out += eol.repeat(index === 0 ? gapBefore : 1 + gapBefore);
    out += generateBlock(block, ctx);
  });
  out += eol.repeat(Math.max(0, ast.trailingNewlines ?? 0));
  return out;
}
