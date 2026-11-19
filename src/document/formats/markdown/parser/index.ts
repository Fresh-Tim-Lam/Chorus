/**
 * Markdown parser 入口：lexer → block AST → DocumentAst。
 *
 * 失败策略：未支持语法在 lexer 层降级为 text（原文可见），parser 不抛错；
 * 只有非法入参（非字符串/超限）由 compiler 层抛 `DocumentCompileError`。
 */
import type { DocumentAst } from '../../../ast/document.js';
import { documentAst } from '../../../ast/create.js';
import type { InlineNode } from '../../../ast/types.js';
import { lexMarkdown } from '../lexer/block.js';
import type { RawSegment } from '../lexer/raw-types.js';
import { parseBlocks } from './block/index.js';
import { createBlockIdAllocator } from './context.js';
import { parseInlineSegments } from './inline/index.js';

export type ParsedMarkdown = DocumentAst;

export function parseMarkdown(source: string): ParsedMarkdown {
  const lexed = lexMarkdown(source);
  const blocks = parseBlocks(lexed.blocks, { nextId: createBlockIdAllocator(), lineEnding: lexed.lineEnding });
  return documentAst('markdown', blocks, lexed.lineCount, {
    range: {
      startLine: 1,
      endLine: Math.max(1, lexed.lineCount),
      startOffset: 0,
      endOffset: source.length,
    },
    trailingNewlines: lexed.trailingNewlines,
    trailingText: lexed.trailingText,
    lineEnding: lexed.lineEnding,
  });
}

/** 供测试/链接文本递归使用：解析单段行内文本（offset 从 0 起算）。 */
export function parseInlineMarkdown(textValue: string): InlineNode[] {
  const segment: RawSegment = { text: textValue, line: 1, startOffset: 0, endOffset: textValue.length };
  return parseInlineSegments([segment]);
}
