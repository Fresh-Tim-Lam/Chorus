/**
 * 行内节点 → Markdown 源码。
 *
 * 保真优先：node 带 `raw` / `delimiter` 时原样还原；缺省时输出规范形式。
 */
import type { InlineNode } from '../../../ast/types.js';

/** 规范形式下需要转义的行内特殊字符（避免被再解析成标记）。 */
const CANONICAL_ESCAPE_RE = /[\\`*_[\]~]/g;

function escapeCanonicalText(value: string): string {
  return value.replace(CANONICAL_ESCAPE_RE, (char) => `\\${char}`);
}

function generateCodeSpan(node: InlineNode & { type: 'inlineCode' }): string {
  if (node.delimiter) return `${node.delimiter}${node.value}${node.delimiter}`;
  let run = 1;
  while (node.value.includes('`'.repeat(run))) run += 1;
  const delimiter = '`'.repeat(run);
  return `${delimiter}${node.value}${delimiter}`;
}

export function generateInlineNodes(nodes: InlineNode[]): string {
  return nodes.map(generateInline).join('');
}

export function generateInline(node: InlineNode): string {
  switch (node.type) {
    case 'text':
      return node.raw ?? escapeCanonicalText(node.value);
    case 'lineBreak':
      return node.raw ?? '\n';
    case 'inlineCode':
      return generateCodeSpan(node);
    case 'link': {
      if (node.raw) return node.raw;
      const title = node.title !== undefined ? ` "${node.title}"` : '';
      return `[${generateInlineNodes(node.children)}](${node.href}${title})`;
    }
    case 'strong': {
      const delimiter = node.delimiter ?? '**';
      return `${delimiter}${generateInlineNodes(node.children)}${delimiter}`;
    }
    case 'emphasis': {
      const delimiter = node.delimiter ?? '*';
      return `${delimiter}${generateInlineNodes(node.children)}${delimiter}`;
    }
    case 'boldItalic': {
      const delimiter = node.delimiter ?? '***';
      return `${delimiter}${generateInlineNodes(node.children)}${delimiter}`;
    }
    case 'strikethrough': {
      const delimiter = node.delimiter ?? '~~';
      return `${delimiter}${generateInlineNodes(node.children)}${delimiter}`;
    }
  }
}
