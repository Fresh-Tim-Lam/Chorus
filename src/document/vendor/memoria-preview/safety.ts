/**
 * Memoria vendor — 安全渲染器（Chorus 适配层）
 * 来源：不是逐行上游；为 B1 安全清洗新写，引用 Memoria markdown-preview.js 的 marked 后处理思路。
 * 上游：.refs/memoria/src/memoria/ui/static/app/js/markdown-preview.js
 * 原文件 sha256：80b1bff6f2ec80e83d1576ac94dbf9f75b5e716c10bbe49ea76ee060293cabd6
 * 原行范围：1550-1617（renderHtml 的 marked 入口）及其 renderer 相关行为
 * 许可：AGPL-3.0，见 ../LICENSE-MEMORIA-AGPL.txt
 * 修改：Chorus B1 自定义安全 renderer：raw HTML 转义、链接协议白名单、图片降级、标题 id 可选。
 */
import { escapeHtml, escAttr, safeHref } from './dom-utils.js';

export interface MarkedRendererLike {
  [key: string]: unknown;
}
export interface MarkedLike {
  Renderer: new () => MarkedRendererLike;
  parse(source: string, options?: Record<string, unknown>): string;
}
export interface SafeRendererOptions {
  headingIds?: readonly string[];
}

interface RenderToken {
  text?: string;
  tokens?: unknown[];
  href?: string;
  title?: string | null;
  block?: boolean;
  depth?: number;
}

/** 创建安全 renderer：marked 只负责结构，危险 HTML/URL 在这里清洗。 */
export function createSafeRenderer(marked: MarkedLike, options: SafeRendererOptions = {}): MarkedRendererLike {
  const renderer = new marked.Renderer();
  const headingIds = options.headingIds ?? [];
  let headingIndex = 0;
  const owner = renderer as MarkedRendererLike & { parser?: { parseInline(tokens: unknown[]): string } };
  const inline = (tokens: unknown[] | undefined): string => owner.parser?.parseInline(tokens ?? []) ?? '';
  renderer.heading = function heading(token: RenderToken): string {
    const depth = Math.min(6, Math.max(1, Number(token.depth) || 1));
    const id = headingIds[headingIndex];
    headingIndex += 1;
    const attrs = id ? ` id="${escAttr(id)}"` : '';
    return `<h${depth}${attrs}>${inline(token.tokens)}</h${depth}>`;
  };
  renderer.html = function html(token: RenderToken): string {
    const text = String(token.text ?? '');
    if (token.block === true) return `<pre class="md-raw-html">${escapeHtml(text.trimEnd())}</pre>`;
    return escapeHtml(text);
  };
  renderer.link = function link(token: RenderToken): string {
    const label = inline(token.tokens);
    const href = safeHref(token.href);
    if (href === '') return `<span class="md-link-blocked">${label}</span>`;
    const title = token.title ? ` title="${escAttr(token.title)}"` : '';
    const external = /^https?:/i.test(href);
    if (external) return `<span class="md-link-external"${title}>${label}</span>`;
    return `<a href="${escAttr(href)}" data-doc-link="${escAttr(href)}"${title}>${label}</a>`;
  };
  renderer.image = function image(token: RenderToken): string {
    return `<span class="md-image-degraded">[image: ${escapeHtml(token.text ?? '')}]</span>`;
  };
  renderer.code = function code(token: RenderToken & { lang?: string }): string {
    const lang = String(token.lang ?? '').replace(/[^a-z0-9_+-]/gi, '');
    const cls = lang ? ` class="language-${escAttr(lang)}"` : '';
    return `<pre class="md-code"><code${cls}>${escapeHtml(token.text ?? '')}</code></pre>`;
  };
  return renderer;
}
