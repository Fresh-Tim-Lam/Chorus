import { describe, expect, it } from 'vitest';
import { compileDocument, compileMarkdown } from '../../src/document/compiler/index';
import { parseInlineMarkdown } from '../../src/document/formats/markdown/parser';
import { DocumentCompileError, DEFAULT_MAX_DOCUMENT_BYTES } from '../../src/document/types';
import { findBlockAtLine, sourceForBlock } from '../../src/document/source-map/index';
import { renderDocumentHtml, sanitizeHref } from '../../src/document/render/html';

const SAMPLE = `# 标题
第一段 **粗体** 和 *斜体*，\`code\` 与 [链接](https://example.com)。

## 二级

\`\`\`js
const x = 1;
\`\`\`

> 引用

- 一
- 二

1. 首
2. 次

---
`;

describe('Markdown compiler MVP', () => {
  it('compiles block subset to AST with 1-based source ranges and stable block ids', () => {
    const result = compileDocument(SAMPLE);
    expect(result.format).toBe('markdown');
    expect(result.stats).toMatchObject({ lines: 19, blocks: 8 });
    expect(result.ast.blocks.map((block) => block.type)).toEqual([
      'heading',
      'paragraph',
      'heading',
      'codeBlock',
      'blockquote',
      'list',
      'list',
      'thematicBreak',
    ]);
    const heading = result.ast.blocks[0];
    expect(heading).toMatchObject({ type: 'heading', level: 1, id: 'b1', range: { startLine: 1, endLine: 1 } });
    expect(result.ast.blocks[1]).toMatchObject({ type: 'paragraph', id: 'b2', range: { startLine: 2, endLine: 2 } });
    const code = result.ast.blocks[3];
    expect(code).toMatchObject({ type: 'codeBlock', lang: 'js', code: 'const x = 1;', range: { startLine: 6, endLine: 8 } });
    expect(result.ast.blocks[4]).toMatchObject({ type: 'blockquote', range: { startLine: 10, endLine: 10 } });
    expect(result.ast.blocks[5]).toMatchObject({ type: 'list', ordered: false, range: { startLine: 12, endLine: 13 } });
    expect(result.ast.blocks[6]).toMatchObject({ type: 'list', ordered: true, start: 1, range: { startLine: 15, endLine: 16 } });
    expect(result.ast.blocks[7]).toMatchObject({ type: 'thematicBreak', range: { startLine: 18, endLine: 18 } });
  });

  it('produces source map entries with source text and line/offset lookups', () => {
    const result = compileDocument(SAMPLE);
    const code = result.sourceMap.blocks.find((entry) => entry.type === 'codeBlock');
    expect(code).toMatchObject({ type: 'codeBlock', range: { startLine: 6, endLine: 8 }, lineCount: 3 });
    expect(code?.text).toBe('```js\nconst x = 1;\n```');
    expect(code ? sourceForBlock(SAMPLE, code) : '').toContain('const x = 1;');
    expect(findBlockAtLine(result.sourceMap, 7)?.blockId).toBe('b4');
    expect(findBlockAtLine(result.sourceMap, 2)?.type).toBe('paragraph');
    expect(findBlockAtLine(result.sourceMap, 999)).toBeUndefined();
    const heading = result.sourceMap.blocks.find((entry) => entry.type === 'heading');
    expect(heading ? SAMPLE.slice(heading.range.startOffset, heading.range.endOffset) : '').toBe('# 标题');
  });

  it('renders safe HTML with block source attributes', () => {
    const result = compileDocument(SAMPLE);
    expect(result.html).toContain('<h1 id="标题">标题');
    expect(result.html).toContain('<strong>粗体</strong>');
    expect(result.html).toContain('<em>斜体</em>');
    expect(result.html).toContain('<code>code</code>');
    expect(result.html).toContain('href="https://example.com"');
    expect(result.html).toContain('<pre><code class="language-js">const x = 1;</code></pre>');
    expect(result.html).toContain('<blockquote>');
    expect(result.html).toContain('<ol>');
    expect(result.html).toContain('<hr>');
    for (const id of ['b1', 'b2', 'b4', 'b7']) {
      expect(result.html).toContain(`data-block-id="${id}"`);
    }
    expect(result.html).toContain('data-src-start="6" data-src-end="8"');
  });

  it('parses inline emphasis/code/link/escape and keeps raw HTML as text', () => {
    const nodes = parseInlineMarkdown('**粗** *斜* `x` [a](docs/a.md) \\*literal\\*');
    expect(nodes.map((node) => node.type)).toEqual(['strong', 'text', 'emphasis', 'text', 'inlineCode', 'text', 'link', 'text']);
    const html = renderDocumentHtml(compileDocument('<script>alert(1)</script>').ast);
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>');
  });

  it('handles headings/fences/quotes/lists boundaries and malformed input without throwing', () => {
    const result = compileMarkdown('## 二级标题\n\n```text\n未闭合\n');
    expect(result.ast.blocks[0]).toMatchObject({ type: 'heading', level: 2 });
    expect(result.ast.blocks[1]).toMatchObject({ type: 'codeBlock', code: '未闭合' });
    expect(compileMarkdown('').ast.blocks).toEqual([]);
    expect(compileMarkdown('').html).toBe('');
    expect(compileMarkdown('plain text\nsecond line').ast.blocks[0]).toMatchObject({ type: 'paragraph' });
  });

  it('enforces type/format/size limits with explicit errors', () => {
    expect(() => compileDocument(42 as unknown as string)).toThrow(DocumentCompileError);
    expect(() => compileDocument('x', { format: 'html' as never })).toThrow(/unsupported document format/);
    expect(() => compileDocument('中文', { maxBytes: 5 })).toThrow(/TOO_LARGE|maxBytes/);
    expect(() => compileDocument('x', { maxBytes: 0 })).toThrow(/positive/);
    const huge = 'a'.repeat(DEFAULT_MAX_DOCUMENT_BYTES + 1);
    expect(() => compileDocument(huge)).toThrow(DocumentCompileError);
    try {
      compileDocument(huge);
    } catch (error) {
      expect(error).toMatchObject({ code: 'TOO_LARGE' });
    }
  });

  it('keeps URL sanitization conservative', () => {
    expect(sanitizeHref('https://example.com/a')).toBe('https://example.com/a');
    expect(sanitizeHref('mailto:a@example.com')).toBe('mailto:a@example.com');
    expect(sanitizeHref('/local/path')).toBe('/local/path');
    expect(sanitizeHref('#section')).toBe('#section');
    expect(sanitizeHref('docs/a.md')).toBe('docs/a.md');
    expect(sanitizeHref('javascript:alert(1)')).toBeNull();
    expect(sanitizeHref('data:text/html,x')).toBeNull();
    expect(sanitizeHref('vbscript:x')).toBeNull();
    expect(sanitizeHref('custom:thing')).toBeNull();
  });
});
