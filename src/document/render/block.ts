/**
 * block → HTML：块级锚点（block id、源码行范围、绝对 offset）是预览↔源码同步的契约；
 * 列表项额外输出 item 锚点。所有文本/属性均转义，不输出 raw HTML。
 */
import type { DocumentAst } from '../ast/document.js';
import type { BlockNode, ListBlock } from '../ast/types.js';
import { escapeHtml, renderInlineNodes, type RenderOptions } from './inline.js';

function blockAttrs(block: BlockNode): string {
  return (
    `data-block-id="${escapeHtml(block.id)}"` +
    ` data-src-start="${block.range.startLine}" data-src-end="${block.range.endLine}"` +
    ` data-src-start-offset="${block.range.startOffset}" data-src-end-offset="${block.range.endOffset}"`
  );
}

function renderList(block: ListBlock, options: RenderOptions): string {
  const tag = block.ordered ? 'ol' : 'ul';
  const start = block.ordered && block.start !== 1 ? ` start="${block.start}"` : '';
  const items = block.items
    .map(
      (item) =>
        `<li data-item-id="${escapeHtml(item.id)}" data-src-start="${item.range.startLine}" data-src-end="${item.range.endLine}"` +
        ` data-src-start-offset="${item.range.startOffset}" data-src-end-offset="${item.range.endOffset}">` +
        `${item.children.map((child) => renderBlock(child, options)).join('')}</li>`,
    )
    .join('');
  return `<${tag}${start}>${items}</${tag}>`;
}

export function renderBlock(block: BlockNode, options: RenderOptions = {}): string {
  let content = '';
  switch (block.type) {
    case 'heading':
      content = `<h${block.level}>${renderInlineNodes(block.children, options)}</h${block.level}>`;
      break;
    case 'paragraph':
      content = `<p>${renderInlineNodes(block.children, options)}</p>`;
      break;
    case 'codeBlock':
      content = `<pre><code${block.lang ? ` class="language-${escapeHtml(block.lang)}"` : ''}>${escapeHtml(block.code)}</code></pre>`;
      break;
    case 'blockquote':
      content = `<blockquote>${block.children.map((child) => renderBlock(child, options)).join('')}</blockquote>`;
      break;
    case 'list':
      content = renderList(block, options);
      break;
    case 'thematicBreak':
      content = '<hr>';
      break;
  }
  return `<div class="doc-block doc-${block.type}" ${blockAttrs(block)}>${content}</div>`;
}

/** 渲染整篇文档；不插入 raw HTML。空文档返回空字符串（由调用方显示 empty 状态）。 */
export function renderDocumentHtml(ast: DocumentAst, options: RenderOptions = {}): string {
  return ast.blocks.map((block) => renderBlock(block, options)).join('\n');
}
