import { describe, expect, it } from 'vitest';
import { compileDocument } from '../../src/document/compiler/index';
import { parseDocument, indexDocument } from '../../src/document/compiler/readonly';
import { renderDocumentHtml, renderInlineNodes, sanitizeHref } from '../../src/document/render/html';
import { renderInline } from '../../src/document/render/inline';
import { renderedTextForBlock, renderedToSourceOffset, renderedOffsetToSource } from '../../src/document/position/index';
import type { BlockNode, ParagraphBlock } from '../../src/document/ast/types';

const SRC = '# 标题\n\n**粗** `co` [外链](https://example.test/x) [坏链](javascript:alert)\n';

describe('预览契约：安全 HTML + data-* 锚点', () => {
  it('默认渲染不输出行内锚点（保持既有精确 HTML 断言）', () => {
    const { html } = compileDocument('**粗**');
    expect(html).toContain('<strong>粗</strong>');
    expect(html).not.toContain('data-src-start-offset="0" data-src-end-offset="2"');
  });

  it('显式 inlineAnchors 时输出行内 offset 锚点，且块级锚点带行号+offset', () => {
    const ast = parseDocument(SRC);
    const html = renderDocumentHtml(ast, { inlineAnchors: true });
    expect(html).toContain('data-block-id="b1"');
    expect(html).toContain('data-src-start="1" data-src-end="1"');
    expect(html).toContain('data-src-start-offset="0" data-src-end-offset="4"');
    const strong = ast.blocks[1] as ParagraphBlock;
    const strongHtml = renderInline(strong.children[0]!, { inlineAnchors: true });
    expect(strongHtml).toContain('data-src-start-offset=');
    expect(strongHtml).toContain('data-src-end-offset=');
  });

  it('行内锚点不改变安全语义（XSS/坏协议仍降级为文本）', () => {
    const html = renderDocumentHtml(parseDocument('[坏](javascript:alert) <img src=x onerror=alert(2)>'), { inlineAnchors: true });
    expect(html).not.toContain('href="javascript:');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=x onerror=alert(2)&gt;');
    expect(html).toContain('坏');
  });

  it('renderInlineNodes/sanitizeHref 旧导出保持可用', () => {
    expect(renderInlineNodes([])).toBe('');
    expect(sanitizeHref('https://e.test')).toBe('https://e.test');
    expect(sanitizeHref('data:text/html,x')).toBeNull();
  });

  it('块级锚点 offset 与 AST range 一致，供 position 反向映射', () => {
    const result = compileDocument(SRC);
    const paragraph = result.ast.blocks[1] as ParagraphBlock;
    const html = result.html;
    expect(html).toContain(`data-src-start-offset="${paragraph.range.startOffset}"`);
    expect(result.sourceMap.blocks.find((entry) => entry.blockId === paragraph.id)?.text).toContain('**粗**');
  });
});

describe('只读 API：parseDocument/indexDocument 与渲染解耦', () => {
  it('parseDocument 不渲染 HTML，返回带 range 的 AST', () => {
    const ast = parseDocument(SRC);
    expect(ast.blocks.length).toBe(2);
    expect(ast.blocks[1]?.range.startLine).toBe(3);
  });

  it('indexDocument + position 可把预览 offset 换回源码 offset', () => {
    const ast = parseDocument(SRC);
    const index = indexDocument(ast);
    const paragraph = ast.blocks[1] as ParagraphBlock;
    const rendered = renderedTextForBlock(paragraph);
    expect(rendered).toBe('粗 co 外链 坏链');
    const first = renderedToSourceOffset(paragraph, 0);
    expect(first).toBeDefined();
    expect(renderedOffsetToSource(index, paragraph.id, 0)).toBe(first);
    // 渲染文本中的「外链」位置可映射回源码中链接文本起点。
    const renderedOffset = rendered.indexOf('外链');
    const sourceOffset = renderedToSourceOffset(paragraph, renderedOffset);
    expect(SRC.slice(sourceOffset, sourceOffset! + 2)).toBe('外链');
  });

  it('parseDocument 校验失败路径与 compileDocument 一致', () => {
    expect(() => parseDocument(42 as unknown as string)).toThrow(/must be a string/);
    expect(() => parseDocument('x', { format: 'html' as never })).toThrow(/unsupported document format/);
    expect(() => parseDocument('中文', { maxBytes: 5 })).toThrow(/TOO_LARGE|maxBytes/);
  });
});

describe('位置映射对 block 类型的覆盖边界（明确降级）', () => {
  it('codeBlock/thematicBreak 不提供行内映射（返回 undefined，不伪造）', () => {
    const ast = parseDocument('```js\nx\n```\n\n---\n');
    const index = indexDocument(ast);
    const code = ast.blocks[0] as BlockNode;
    const hr = ast.blocks[1] as BlockNode;
    expect(renderedToSourceOffset(code, 0)).toBeUndefined();
    expect(renderedToSourceOffset(hr, 0)).toBeUndefined();
    expect(renderedTextForBlock(code)).toBe('x');
  });
});
