import type { InlineNode } from '../ast/types.js';
import { sanitizeHref } from './sanitize.js';
export interface RenderOptions {
  inlineAnchors?: boolean;
  headingIds?: Map<string, string>;
  sourcePath?: string;
}
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
function anchorAttrs(node: InlineNode, options: RenderOptions): string {
  if (!options.inlineAnchors || !node.range) return '';
  return ` data-src-start-offset="${node.range.startOffset}" data-src-end-offset="${node.range.endOffset}"`;
}
export function renderInlineNodes(nodes: InlineNode[], options: RenderOptions = {}): string {
  return nodes.map((node) => renderInline(node, options)).join('');
}
export function renderInline(node: InlineNode, options: RenderOptions = {}): string {
  switch (node.type) {
    case 'text':
      return escapeHtml(node.value);
    case 'strong':
      return `<strong${anchorAttrs(node, options)}>${renderInlineNodes(node.children, options)}</strong>`;
    case 'emphasis':
      return `<em${anchorAttrs(node, options)}>${renderInlineNodes(node.children, options)}</em>`;
    case 'boldItalic':
      return `<strong${anchorAttrs(node, options)}><em>${renderInlineNodes(node.children, options)}</em></strong>`;
    case 'strikethrough':
      return `<del${anchorAttrs(node, options)}>${renderInlineNodes(node.children, options)}</del>`;
    case 'inlineCode':
      return `<code${anchorAttrs(node, options)}>${escapeHtml(node.value)}</code>`;
    case 'lineBreak':
      return '<br>';
    case 'link': {
      const href = sanitizeHref(node.href);
      const children = renderInlineNodes(node.children, options);
      if (href === null) return children;
      const external = /^https?:\/\//i.test(href);
      const rel = external ? ' target="_blank" rel="noreferrer noopener"' : '';
      const internal = !external && !/^(?:mailto:|#)/i.test(href);
      const docAttrs = internal ? ` data-doc-link="${escapeHtml(href)}"` : '';
      return `<a href="${escapeHtml(href)}"${rel}${docAttrs}${anchorAttrs(node, options)}>${children}</a>`;
    }
  }
}
