import { describe, expect, it } from 'vitest';
import { compileDocument } from '../../src/document/compiler/index';
import { renderDocumentHtml, renderInlineNodes, sanitizeHref } from '../../src/document/render/html';
import type { DocumentAst } from '../../src/document/types';

function html(markdown: string): string {
  return compileDocument(markdown).html;
}

describe('document safe HTML rendering (XSS)', () => {
  it('escapes raw HTML/script/attributes instead of executing markup', () => {
    const output = html('<script>alert(1)</script>\n\n<img src=x onerror=alert(2)>');
    expect(output).not.toContain('<script');
    expect(output).not.toContain('<img');
    expect(output).toContain('&lt;script&gt;');
    expect(output).toContain('&lt;img src=x onerror=alert(2)&gt;');
  });

  it('escapes text and code content including quotes/ampersands', () => {
    const output = html('`<b onclick="x">` 与 <tag attr="v"> & "quote"');
    expect(output).toContain('&lt;b onclick=&quot;x&quot;&gt;');
    expect(output).toContain('&lt;tag attr=&quot;v&quot;&gt; &amp; &quot;quote&quot;');
    expect(output).not.toContain('<b onclick=');
  });

  it('drops javascript/data/vbscript links and attribute injection', () => {
    for (const url of ['javascript:alert', 'data:text/html', 'vbscript:msgbox', 'unknown:thing']) {
      const output = html(`[click](${url})`);
      expect(output, url).not.toContain('<a ');
      expect(output, url).not.toContain('javascript:');
      expect(output, url).not.toContain('data:text/html');
    }
    const injected = html('[x" onclick="alert(1)](https://example.com)');
    expect(injected).toContain('x&quot; onclick=&quot;alert(1)');
    expect(injected).not.toContain('onclick="alert(1)"');
  });

  it('renders allowed external/relative links with safe rel on external', () => {
    expect(html('[a](https://example.com)')).toContain('href="https://example.com" target="_blank" rel="noreferrer noopener"');
    expect(html('[b](/local)')).toContain('href="/local"');
    expect(html('[c](#frag)')).toContain('href="#frag"');
    expect(html('[d](docs/a.md)')).toContain('href="docs/a.md"');
  });

  it('keeps structural tags and block source anchors, with no inline event handlers', () => {
    const result = compileDocument('## 标题\n\n**粗**\n\n```html\n<script>x</script>\n```');
    expect(result.html).toContain('<h2 id="标题">标题');
    expect(result.html).toContain('<pre><code class="language-html">&lt;script&gt;x&lt;/script&gt;</code></pre>');
    expect(result.html).toContain('data-block-id="b1"');
    expect(result.html).toContain('data-src-start="1" data-src-end="1"');
    expect(result.html).not.toMatch(/\son[a-z]+=/i);
  });

  it('escapes link text and inline node children', () => {
    const ast: DocumentAst = {
      type: 'document',
      format: 'markdown',
      sourceLines: 1,
      blocks: [{ type: 'paragraph', id: 'b1', range: { startLine: 1, endLine: 1, startOffset: 0, endOffset: 1 }, children: [{ type: 'link', href: 'https://e.test/?a="b"', children: [{ type: 'text', value: '<x>' }] }] }],
    };
    const output = renderDocumentHtml(ast);
    expect(output).toContain('&lt;x&gt;');
    expect(output).toContain('href="https://e.test/?a=&quot;b&quot;"');
    expect(renderInlineNodes([{ type: 'inlineCode', value: '<x>' }])).toBe('<code>&lt;x&gt;</code>');
    expect(sanitizeHref('  https://example.com  ')).toBe('https://example.com');
  });
});
