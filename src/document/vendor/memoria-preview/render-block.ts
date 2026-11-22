/**
 * Memoria vendor — 单 block 渲染（B1 基础骨架）
 * 上游：.refs/memoria/src/memoria/ui/static/app/js/markdown-preview.js
 * 上游 commit：bcb5df957e6ca63ad938e12de4647d165dc12680（Memoria v0.4.18）
 * 原文件 sha256：80b1bff6f2ec80e83d1576ac94dbf9f75b5e716c10bbe49ea76ee060293cabd6
 * 原行范围：1472-1489（renderMarkdownBlock）
 * 许可：AGPL-3.0，见 ../LICENSE-MEMORIA-AGPL.txt
 * 修改：TS 化；删除 math/highlight/image/link 后处理（B1 不加载 MathJax/Mermaid）；改由安全 renderer 负责清洗。
 */
import type { SourceBlock } from './block-scan.js';
import { escapeHtml } from './dom-utils.js';
import type { MarkedLike, MarkedRendererLike } from './safety.js';

export interface RenderBlockContext {
  marked: MarkedLike;
  renderer: MarkedRendererLike;
  rich?: boolean;
}

export function renderBlock(block: SourceBlock, ctx: RenderBlockContext): string {
  if (block.kind === 'frontmatter') return `<div class="md-frontmatter" hidden>${escapeHtml(block.markdown)}</div>`;
  if (block.kind === 'hr') return '<hr>';
  if (ctx.rich === true && block.kind === 'fence' && /^(?:`{3,}|~{3,})\s*mermaid\b/.test(block.markdown)) {
    const source = block.markdown.split('\n').slice(1, -1).join('\n');
    return `<pre class="mermaid" data-mermaid-src="${escapeHtml(source)}">${escapeHtml(source)}</pre>`;
  }
  const options: Record<string, unknown> = { gfm: true, breaks: true, renderer: ctx.renderer };
  return ctx.marked.parse(block.markdown, options).trim();
}
