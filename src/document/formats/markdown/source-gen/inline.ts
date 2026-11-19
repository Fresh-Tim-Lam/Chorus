/**
 * 行内节点 → Markdown 源码。
 *
 * 保真优先：node 带 `raw` / `delimiter` 时原样还原；缺省时输出规范形式。
 * 跨行 token 的换行统一由 `ctx.lineEnding` 生成（CRLF 文档输出 `\r\n`）。
 */
import type { LineEnding } from '../../../ast/document.js';
import type { InlineNode } from '../../../ast/types.js';

export interface InlineGenerateContext {
  lineEnding: LineEnding;
}

/** 规范形式下需要转义的行内特殊字符（避免被再解析成标记）。 */
const CANONICAL_ESCAPE_RE = /[\\`*_[\]~]/g;

function escapeCanonicalText(value: string): string {
  return value.replace(CANONICAL_ESCAPE_RE, (char) => `\\${char}`);
}

function withLineEnding(text: string, lineEnding: LineEnding): string {
  return lineEnding === '\n' ? text : text.replace(/\n/g, lineEnding);
}

function generateCodeSpan(node: InlineNode & { type: 'inlineCode' }): string {
  if (node.raw) return node.raw;
  if (node.delimiter) return `${node.delimiter}${node.value}${node.delimiter}`;
  let run = 1;
  while (node.value.includes('`'.repeat(run))) run += 1;
  const delimiter = '`'.repeat(run);
  return `${delimiter}${node.value}${delimiter}`;
}

export function generateInlineNodes(nodes: InlineNode[], ctx: InlineGenerateContext): string {
  return nodes.map((node) => generateInline(node, ctx)).join('');
}

export function generateInline(node: InlineNode, ctx: InlineGenerateContext): string {
  switch (node.type) {
    case 'text':
      return node.raw ?? escapeCanonicalText(node.value);
    case 'lineBreak':
      return node.raw ?? ctx.lineEnding;
    case 'inlineCode':
      return generateCodeSpan(node);
    case 'link': {
      if (node.raw) return node.raw;
      const title = node.title !== undefined ? ` "${node.title}"` : '';
      return `[${generateInlineNodes(node.children, ctx)}](${node.href}${title})`;
    }
    case 'strong': {
      const delimiter = node.delimiter ?? '**';
      return `${delimiter}${generateInlineNodes(node.children, ctx)}${delimiter}`;
    }
    case 'emphasis': {
      const delimiter = node.delimiter ?? '*';
      return `${delimiter}${generateInlineNodes(node.children, ctx)}${delimiter}`;
    }
    case 'boldItalic': {
      const delimiter = node.delimiter ?? '***';
      return `${delimiter}${generateInlineNodes(node.children, ctx)}${delimiter}`;
    }
    case 'strikethrough': {
      const delimiter = node.delimiter ?? '~~';
      return `${delimiter}${generateInlineNodes(node.children, ctx)}${delimiter}`;
    }
  }
}

/** 供 block 层使用：把行内生成结果中的换行符统一为文档 lineEnding。 */
export function generateInlineFlow(nodes: InlineNode[], ctx: InlineGenerateContext): string {
  return withLineEnding(generateInlineNodes(nodes, ctx), ctx.lineEnding);
}
