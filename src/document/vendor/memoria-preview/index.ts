/**
 * Memoria vendor — B1 阅读预览入口
 * 上游：.refs/memoria/src/memoria/ui/static/app/js/markdown-preview.js
 * 上游 commit：bcb5df957e6ca63ad938e12de4647d165dc12680（Memoria v0.4.18）
 * 原文件 sha256：80b1bff6f2ec80e83d1576ac94dbf9f75b5e716c10bbe49ea76ee060293cabd6
 * 原行范围：1550-1617（renderHtml）
 * 许可：AGPL-3.0，见 ../LICENSE-MEMORIA-AGPL.txt
 * 修改：TS 化；去掉 MathJax/Mermaid/图片灯箱/编辑入口，只保留基础 block 渲染 + 安全 renderer + bridge。
 */
import { splitSourceBlocks, type SourceBlock } from './block-scan.js';
import { attachBlockAttrs, type SourceMapBlockLike } from './line-attrs.js';
import { renderBlock } from './render-block.js';
import { createSafeRenderer, type MarkedLike } from './safety.js';
import { protectMath, restoreMath } from './b2/math-protect.js';
import { normalizeMathMarkdown } from './b2/math-normalize.js';

export interface MemoriaPreviewInput {
  markdown: string;
  marked: MarkedLike;
  headingIds?: readonly string[];
  sourceMap?: readonly SourceMapBlockLike[];
  maxBytes?: number;
  /** B2：启用公式保护/Mermaid 占位/代码高亮增强（默认 false，保持 B1 行为）。 */
  rich?: boolean;
}
export interface MemoriaPreviewResult {
  engine: 'memoria-vendor';
  html: string;
  blockCount: number;
  mappedBlocks: number;
  unmappedBlocks: number;
  diagnostics: string[];
}

/**
 * B1 基础渲染：标题/段落/代码/列表/引用/hr/frontmatter。
 * 不加载 MathJax/Mermaid；表格/任务列表由 marked GFM 基础能力提供。
 */
export function renderMemoriaPreview(input: MemoriaPreviewInput): MemoriaPreviewResult {
  const markdown = String(input.markdown ?? '');
  const bytes = new TextEncoder().encode(markdown).length;
  const maxBytes = input.maxBytes ?? 256 * 1024;
  if (bytes > maxBytes) {
    return { engine: 'memoria-vendor', html: '', blockCount: 0, mappedBlocks: 0, unmappedBlocks: 0, diagnostics: [`too-large:${bytes}`] };
  }
  const source = input.rich === true ? normalizeMathMarkdown(markdown) : markdown;
  const protectedMath = input.rich === true ? protectMath(source) : { markdown: source, blocks: [] };
  const blocks: SourceBlock[] = splitSourceBlocks(protectedMath.markdown);
  const renderer = createSafeRenderer(input.marked, { headingIds: input.headingIds });
  const sourceMap = input.sourceMap ?? [];
  const diagnostics: string[] = [];
  let mappedBlocks = 0;
  let unmappedBlocks = 0;
  let html = blocks.map((block) => {
    let htmlBlock = '';
    try {
      htmlBlock = renderBlock(block, { marked: input.marked, renderer, rich: input.rich === true });
    } catch (error) {
      diagnostics.push(`${block.kind}:${block.startLine}:${error instanceof Error ? error.message : String(error)}`);
      htmlBlock = `<pre class="md-block-error">${escapeText(block.markdown)}</pre>`;
    }
    const withAttrs = attachBlockAttrs(htmlBlock, block, sourceMap);
    if (withAttrs.includes('data-chorus-mapped="true"')) mappedBlocks += 1;
    else unmappedBlocks += 1;
    return withAttrs;
  }).filter(Boolean).join('\n');
  if (input.rich === true) html = restoreMath(html, protectedMath.blocks);
  return { engine: 'memoria-vendor', html, blockCount: blocks.length, mappedBlocks, unmappedBlocks, diagnostics };
}

function escapeText(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
