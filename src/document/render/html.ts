/**
 * 安全 HTML 渲染（S3-3e）：DocumentAst → 转义后的 HTML 字符串。
 *
 * 所有文本/属性都转义；不渲染 raw HTML；链接只允许 http(s)/mailto/relative/fragment，
 * 拒绝 javascript:/data:/vbscript:；每个 block 带 data-block-id + data-src-start/end，
 * 作为未来预览↔源码同步的锚点。
 */
import type { BlockNode, DocumentAst, InlineNode, ListBlock } from '../types.js';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** 只允许安全协议/相对路径；返回 null 表示该链接不渲染为 <a>。 */
export function sanitizeHref(rawHref: string): string | null {
  const href = rawHref.trim();
  if (href === '') return null;
  if (/[\u0000-\u001f\u007f]/.test(href)) return null;
  if (/^(?:javascript|data|vbscript):/i.test(href)) return null;
  if (/^(?:https?:\/\/|mailto:)/i.test(href)) return href;
  if (href.startsWith('#') || href.startsWith('/') || href.startsWith('./') || href.startsWith('../')) return href;
  // 裸相对路径（如 docs/readme.md）允许；带未知 scheme 的拒绝。
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(href)) return null;
  return href;
}

export function renderInlineNodes(nodes: InlineNode[]): string {
  return nodes.map((node) => {
    switch (node.type) {
      case 'text':
        return escapeHtml(node.value);
      case 'strong':
        return `<strong>${renderInlineNodes(node.children)}</strong>`;
      case 'emphasis':
        return `<em>${renderInlineNodes(node.children)}</em>`;
      case 'strikethrough':
        return `<del>${renderInlineNodes(node.children)}</del>`;
      case 'inlineCode':
        return `<code>${escapeHtml(node.value)}</code>`;
      case 'lineBreak':
        return '<br>';
      case 'link': {
        const href = sanitizeHref(node.href);
        const children = renderInlineNodes(node.children);
        if (href === null) return children;
        const external = /^https?:\/\//i.test(href);
        return `<a href="${escapeHtml(href)}"${external ? ' target="_blank" rel="noreferrer noopener"' : ''}>${children}</a>`;
      }
    }
  }).join('');
}

function blockAttrs(block: BlockNode): string {
  return `data-block-id="${escapeHtml(block.id)}" data-src-start="${block.range.startLine}" data-src-end="${block.range.endLine}"`;
}

function renderList(block: ListBlock): string {
  const tag = block.ordered ? 'ol' : 'ul';
  const start = block.ordered && block.start !== 1 ? ` start="${block.start}"` : '';
  const items = block.items
    .map((item) => `<li data-item-id="${escapeHtml(item.id)}" data-src-start="${item.range.startLine}" data-src-end="${item.range.endLine}">${item.children.map((child) => renderBlock(child)).join('')}</li>`)
    .join('');
  return `<${tag}${start}>${items}</${tag}>`;
}

function renderBlock(block: BlockNode): string {
  let content = '';
  switch (block.type) {
    case 'heading':
      content = `<h${block.level}>${renderInlineNodes(block.children)}</h${block.level}>`;
      break;
    case 'paragraph':
      content = `<p>${renderInlineNodes(block.children)}</p>`;
      break;
    case 'codeBlock':
      content = `<pre><code${block.lang ? ` class="language-${escapeHtml(block.lang)}"` : ''}>${escapeHtml(block.code)}</code></pre>`;
      break;
    case 'blockquote':
      content = `<blockquote>${block.children.map((child) => renderBlock(child)).join('')}</blockquote>`;
      break;
    case 'list':
      content = renderList(block);
      break;
    case 'thematicBreak':
      content = '<hr>';
      break;
  }
  return `<div class="doc-block doc-${block.type}" ${blockAttrs(block)}>${content}</div>`;
}

/** 渲染整篇文档；不插入 raw HTML。空文档返回空字符串（由调用方显示 empty 状态）。 */
export function renderDocumentHtml(ast: DocumentAst): string {
  return ast.blocks.map((block) => renderBlock(block)).join('\n');
}
