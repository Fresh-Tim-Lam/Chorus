/** 标题锚点/TOC：从 AST heading 生成稳定 id 与阅读目录；不依赖 DOM。 */
import type { DocumentAst } from '../ast/document.js';
import type { BlockNode, InlineNode } from '../ast/types.js';

export interface TocEntry {
  id: string;
  level: number;
  text: string;
}

function inlineText(nodes: InlineNode[]): string {
  return nodes.map((node) => {
    if (node.type === 'text' || node.type === 'inlineCode') return node.value;
    if (node.type === 'lineBreak') return ' ';
    return 'children' in node ? inlineText(node.children) : '';
  }).join('');
}

export function slugifyHeading(value: string): string {
  const slug = value
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || 'section';
}

function walkHeadings(blocks: BlockNode[], out: BlockNode[]): void {
  for (const block of blocks) {
    if (block.type === 'heading') out.push(block);
    if (block.type === 'blockquote') walkHeadings(block.children, out);
    if (block.type === 'list') for (const item of block.items) walkHeadings(item.children, out);
  }
}

export function buildHeadingIds(ast: DocumentAst): Map<string, string> {
  const headings: BlockNode[] = [];
  walkHeadings(ast.blocks, headings);
  const ids = new Map<string, string>();
  const used = new Map<string, number>();
  for (const heading of headings) {
    if (heading.type !== 'heading') continue;
    const base = slugifyHeading(inlineText(heading.children));
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    ids.set(heading.id, count === 1 ? base : `${base}-${count}`);
  }
  return ids;
}

export function extractToc(ast: DocumentAst, ids = buildHeadingIds(ast)): TocEntry[] {
  const headings: BlockNode[] = [];
  walkHeadings(ast.blocks, headings);
  return headings.flatMap((heading) => heading.type === 'heading' ? [{ id: ids.get(heading.id) ?? slugifyHeading(inlineText(heading.children)), level: heading.level, text: inlineText(heading.children) }] : []);
}

export function renderTocHtml(entries: TocEntry[]): string {
  if (entries.length === 0) return '<nav class="doc-toc" data-testid="doc-toc" aria-label="目录"><p class="doc-toc-empty">暂无标题</p></nav>';
  return `<nav class="doc-toc" data-testid="doc-toc" aria-label="目录"><p class="doc-toc-title">目录</p><ol class="doc-toc-list">${entries.map((entry) => `<li class="doc-toc-item" data-level="${entry.level}"><a href="#${entry.id}" data-toc-link="${entry.id}">${escapeText(entry.text)}</a></li>`).join('')}</ol></nav>`;
}

function escapeText(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
