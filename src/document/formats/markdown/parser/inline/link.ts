/**
 * 链接节点构造：链接文本递归解析为子节点（支持链接内强调），range/raw 覆盖完整 `[text](url)`。
 * 递归回调由调用方注入，避免本模块与 inline/index.ts 形成运行时循环依赖。
 */
import type { LineEnding } from '../../../../ast/document.js';
import { linkInline } from '../../../../ast/create.js';
import type { InlineNode, LinkInline } from '../../../../ast/types.js';
import { tokenizeInlineText, type InlineToken } from '../../lexer/inline.js';

export type InlineParser = (tokens: InlineToken[]) => InlineNode[];

export function buildLinkNode(
  token: InlineToken & { type: 'link' },
  parse: InlineParser,
  lineEnding: LineEnding = '\n',
): LinkInline {
  const children =
    token.text === '' ? [] : parse(tokenizeInlineText(token.text, token.textStartOffset, token.textStartLine, lineEnding));
  return linkInline(
    token.href,
    children,
    {
      startLine: token.startLine,
      endLine: token.endLine,
      startOffset: token.startOffset,
      endOffset: token.endOffset,
    },
    token.raw,
    token.title,
  );
}
