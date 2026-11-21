import { describe, expect, it } from 'vitest';
import { compileDocument, compileMarkdown } from '../../../src/document/compiler/index.js';
import { extractToc, buildHeadingIds } from '../../../src/document/render/toc.js';

const DOC = [
  '# Title',
  '',
  '## 中文 标题',
  '',
  '### Dup',
  '',
  '### Dup',
  '',
  '[relative](docs/other.md) [external](https://example.com) [fragment](#title)',
  '',
  '```js',
  'const x = 1;',
  '```',
  '',
].join('\n');

describe('Markdown 阅读骨架：锚点/TOC/复制/内部链接', () => {
  it('adds stable heading ids and matching TOC entries (duplicate suffix)', () => {
    const result = compileDocument(DOC);
    expect(result.html).toContain('<h1 id="title">Title');
    expect(result.html).toContain('<h2 id="中文-标题">');
    expect(result.html).toContain('id="dup"');
    expect(result.html).toContain('id="dup-2"');
    expect(result.toc.map((entry) => entry.id)).toEqual(['title', '中文-标题', 'dup', 'dup-2']);
    expect(result.toc[1]).toMatchObject({ level: 2, text: '中文 标题' });
  });

  it('emits TOC from the same heading map and escapes TOC text', () => {
    const result = compileDocument(DOC);
    const ids = buildHeadingIds(result.ast);
    expect(extractToc(result.ast, ids)).toEqual(result.toc);
  });

  it('marks internal relative links, not external/fragment links, and renders copy button', () => {
    const result = compileDocument(DOC, { sourcePath: 'docs/readme.md' });
    expect(result.html).toContain('data-doc-link="docs/other.md"');
    expect(result.html).toContain('data-doc-link=');
    const external = result.html.match(/<a href="https:\/\/example\.com"[^>]*>/)?.[0] ?? '';
    expect(external).not.toContain('data-doc-link');
    expect(result.html).toContain('<a href="#title">fragment</a>');
    expect(result.html).toContain('data-copy-code');
    expect(result.html).toContain('aria-label="复制代码"');
  });

  it('keeps raw HTML safe in heading/TOC and rejects oversized documents explicitly', () => {
    const xss = compileDocument('# <img src=x onerror=alert(1)>');
    expect(xss.html).not.toContain('<img');
    expect(xss.toc[0]?.text).toBe('<img src=x onerror=alert(1)>');
    expect(() => compileDocument('x'.repeat(256 * 1024 + 1))).toThrow(/TOO_LARGE|maxBytes/);
    expect(compileDocument('').toc).toEqual([]);
  });

  it('compileMarkdown remains API-compatible and additive toc exists', () => {
    const result = compileMarkdown('# A');
    expect(result.html).toContain('id="a"');
    expect(result.toc).toEqual([{ id: 'a', level: 1, text: 'A' }]);
    expect(result.sourceMap.blocks[0]).toMatchObject({ type: 'heading' });
  });
});
