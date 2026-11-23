/**
 * 阅读增强 block → HTML：基础 HTML 契约 + table/frontmatter/task/heading anchor/copy/内部链接。
 * 旧 `render/block.ts` 保持行数冻结，只做 facade 分派到这里。
 */
import type { DocumentAst } from '../ast/document.js';
import type { BlockNode, ListBlock } from '../ast/types.js';
import { escapeHtml, renderInlineNodes, type RenderOptions } from './inline.js';
import { renderTable } from './table.js';
import { buildHeadingIds, extractToc, type TocEntry } from './toc.js';

function blockAttrs(block: BlockNode): string {
  return (
    `data-block-id="${escapeHtml(block.id)}"` +
    ` data-chorus-block-id="${escapeHtml(block.id)}" data-chorus-block-kind="${escapeHtml(block.type)}"` +
    ` data-src-start-line="${block.range.startLine}" data-src-end-line="${block.range.endLine}"` +
    ` data-src-start="${block.range.startLine}" data-src-end="${block.range.endLine}"` +
    ` data-src-start-offset="${block.range.startOffset}" data-src-end-offset="${block.range.endOffset}"`
  );
}

function renderList(block: ListBlock, options: RenderOptions): string {
  const tag = block.ordered ? 'ol' : 'ul';
  const start = block.ordered && block.start !== 1 ? ` start="${block.start}"` : '';
  const items = block.items.map((item) =>
    `<li data-item-id="${escapeHtml(item.id)}"${item.task ? ' class="doc-task-item"' : ''} data-src-start="${item.range.startLine}" data-src-end="${item.range.endLine}"` +
    ` data-src-start-offset="${item.range.startOffset}" data-src-end-offset="${item.range.endOffset}">` +
    `${item.task ? `<input type="checkbox" disabled${item.task.checked ? ' checked' : ''} aria-label="${item.task.checked ? '已完成' : '未完成'}">` : ''}` +
    `${item.children.map((child) => renderBlock(child, options)).join('')}</li>`).join('');
  return `<${tag}${start}>${items}</${tag}>`;
}

export function renderBlock(block: BlockNode, options: RenderOptions = {}): string {
  let content = '';
  switch (block.type) {
    case 'heading': {
      const id = options.headingIds?.get(block.id);
      const anchor = id ? `<a class="doc-heading-anchor" href="#${escapeHtml(id)}" aria-label="链接到本节">#</a>` : '';
      content = `<h${block.level}${id ? ` id="${escapeHtml(id)}"` : ''}>${renderInlineNodes(block.children, options)}${anchor}</h${block.level}>`;
      break;
    }
    case 'paragraph':
      content = `<p>${renderInlineNodes(block.children, options)}</p>`;
      break;
    case 'codeBlock':
      content = `<div class="doc-code"><pre><code${block.lang ? ` class="language-${escapeHtml(block.lang)}"` : ''}>${escapeHtml(block.code)}</code></pre><button class="doc-copy-code" type="button" data-copy-code aria-label="复制代码">复制</button></div>`;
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
    case 'frontmatter':
      content = '<div class="doc-frontmatter" hidden aria-hidden="true"></div>';
      break;
    case 'table':
      content = `<div class="doc-table-wrap">${renderTable(block, options)}</div>`;
      break;
  }
  return `<div class="doc-block doc-${block.type}" ${blockAttrs(block)}>${content}</div>`;
}

export interface ReadingDocument {
  html: string;
  toc: TocEntry[];
}

/** 阅读用 HTML + TOC；标题 id 与 TOC 使用同一映射。 */
export function renderReadingDocument(ast: DocumentAst, options: RenderOptions = {}): ReadingDocument {
  const headingIds = options.headingIds ?? buildHeadingIds(ast);
  const merged = { ...options, headingIds };
  return { html: ast.blocks.map((block) => renderBlock(block, merged)).join('\n'), toc: extractToc(ast, headingIds) };
}

/** 渲染整篇文档；不插入 raw HTML。空文档返回空字符串。 */
export function renderDocumentHtml(ast: DocumentAst, options: RenderOptions = {}): string {
  return renderReadingDocument(ast, options).html;
}
