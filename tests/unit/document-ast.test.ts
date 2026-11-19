import { describe, expect, it } from 'vitest';
import { parseMarkdown, parseInlineMarkdown } from '../../src/document/formats/markdown/parser';
import { MARKDOWN_CAPABILITIES, capabilitiesOf } from '../../src/document/formats/markdown/capabilities/index';
import { walkAst, getNodeText, getNodeAtPath } from '../../src/document/ast/visit';
import type { BlockNode, InlineNode, TextInline } from '../../src/document/ast/types';

const SRC = '# 标题 ##\n\n段落 **粗** 与 *斜*、`code`、[链](https://e.test) 尾\n\n> 引用一\n> 引用二\n\n- 一\n- 二\n';
const ast = parseMarkdown(SRC);

function inlineNodesOf(block: BlockNode): InlineNode[] {
  const out: InlineNode[] = [];
  walkAst({ ...ast, blocks: [block] }, (node) => {
    if ('type' in node && ['text', 'strong', 'emphasis', 'boldItalic', 'strikethrough', 'inlineCode', 'link', 'lineBreak'].includes(node.type)) {
      out.push(node as InlineNode);
    }
  });
  return out;
}

function slice(source: string, node: { range?: { startOffset: number; endOffset: number } }): string | undefined {
  return node.range ? source.slice(node.range.startOffset, node.range.endOffset) : undefined;
}

describe('AST：位置与文档级保真字段', () => {
  it('每个 block 带 1-based 行与绝对 offset；每个 inline 节点也带 range', () => {
    expect(ast.blocks.map((block) => block.type)).toEqual(['heading', 'paragraph', 'blockquote', 'list']);
    const heading = ast.blocks[0];
    expect(heading?.range).toMatchObject({ startLine: 1, endLine: 1, startOffset: 0, endOffset: SRC.indexOf('\n') });
    const paragraph = ast.blocks[1] as Extract<BlockNode, { type: 'paragraph' }>;
    expect(slice(SRC, paragraph)).toBe('段落 **粗** 与 *斜*、`code`、[链](https://e.test) 尾');
    const inlines = inlineNodesOf(paragraph);
    for (const node of inlines) expect(node.range, node.type).toBeDefined();
    const strong = inlines.find((node) => node.type === 'strong');
    expect(slice(SRC, strong!)).toBe('**粗**');
    const link = inlines.find((node) => node.type === 'link');
    expect(slice(SRC, link!)).toBe('[链](https://e.test)');
    const code = inlines.find((node) => node.type === 'inlineCode');
    expect(slice(SRC, code!)).toBe('`code`');
    // 引用内层段落 range 是行连续的（可能包含中间行的 `> ` 前缀）；inline 节点 range 精确。
    const quote = ast.blocks[2] as Extract<BlockNode, { type: 'blockquote' }>;
    expect(quote.prefixes).toEqual(['> ', '> ']);
    const inner = quote.children[0] as Extract<BlockNode, { type: 'paragraph' }>;
    expect(inner.children.map((node) => slice(SRC, node))).toEqual(['引用一', '\n', '引用二']);
  });

  it('gapBefore/trailingNewlines/lineEnding 支持逐字节保真（含前导/尾随空行）', () => {
    const withGaps = parseMarkdown('\n\n# H\n\n\n尾\n\n\n');
    expect(withGaps.blocks[0]?.gapBefore).toBe(2);
    expect(withGaps.blocks[1]?.gapBefore).toBe(2);
    expect(withGaps.trailingNewlines).toBe(3);
    expect(withGaps.blocks[0]?.id).toBe('b1');
    expect(withGaps.blocks[1]?.id).toBe('b2');
    expect(parseMarkdown('a\r\n\r\nb\r\n').lineEnding).toBe('\r\n');
    expect(parseMarkdown('').sourceLines).toBe(0);
    expect(parseMarkdown('').trailingNewlines).toBe(0);
    expect(parseMarkdown('\n').trailingNewlines).toBe(1);
  });

  it('表示元素保留原文标记（delimiter / 收尾井号 / 列表标记与序号 / 围栏）', () => {
    const doc = parseMarkdown('# 标题 ##\n\n__粗__ _斜_ ~~删~~\n\n```js\nx\n```\n\n2) 甲\n3) 乙\n');
    const heading = doc.blocks[0] as Extract<BlockNode, { type: 'heading' }>;
    expect(heading.closingHashes).toBe(' ##');
    const paragraph = doc.blocks[1] as Extract<BlockNode, { type: 'paragraph' }>;
    const types = paragraph.children.map((node) => [node.type, 'delimiter' in node ? node.delimiter : undefined]);
    expect(types).toEqual([
      ['strong', '__'], ['text', undefined], ['emphasis', '_'], ['text', undefined],
      ['strikethrough', '~~'],
    ]);
    const code = doc.blocks[2] as Extract<BlockNode, { type: 'codeBlock' }>;
    expect(code).toMatchObject({ lang: 'js', code: 'x', fence: '```', closed: true });
    const list = doc.blocks[3] as Extract<BlockNode, { type: 'list' }>;
    expect(list.items.map((item) => [item.marker, item.number])).toEqual([['2)', 2], ['3)', 3]]);
  });

  it('根节点也带覆盖整个源码的 range（所有 AST 节点都有范围的机器不变量）', () => {
    const doc = parseMarkdown('# h\n\np\n');
    expect(doc.range).toMatchObject({ startLine: 1, startOffset: 0, endOffset: '# h\n\np\n'.length });
    expect(doc.range!.endLine).toBeGreaterThanOrEqual(1);
    expect(parseMarkdown('').range).toMatchObject({ startOffset: 0, endOffset: 0, startLine: 1 });
  });

  it('walkAst/getNodeAtPath/getNodeText 与 path 语义稳定', () => {
    const doc = parseMarkdown('# A\n\n- x\n- y\n');
    const seen: string[] = [];
    walkAst(doc, (node) => {
      seen.push('type' in node ? node.type : 'listItem');
    });
    expect(seen).toEqual(['document', 'heading', 'text', 'list', 'listItem', 'paragraph', 'text', 'listItem', 'paragraph', 'text']);
    expect(getNodeAtPath(doc, [0])?.type).toBe('heading');
    expect(getNodeAtPath(doc, [1, 0])).toMatchObject({ id: expect.stringContaining('-i1') });
    expect(getNodeAtPath(doc, [9])).toBeUndefined();
    expect(getNodeText(doc)).toContain('A');
    expect(getNodeText(doc)).toContain('x');
  });

  it('parseInlineMarkdown 兼容入口返回带 range 的节点', () => {
    const nodes = parseInlineMarkdown('**a** b');
    expect(nodes.map((node) => node.type)).toEqual(['strong', 'text']);
    const text = nodes[1] as TextInline;
    expect(text.value).toBe(' b');
    expect(text.range).toMatchObject({ startOffset: 5, endOffset: 7 });
  });
});

describe('能力矩阵 ↔ 实现一致性（防「文档说支持、实现没做」）', () => {
  it('矩阵 tier/id 合法且无重复', () => {
    const ids = MARKDOWN_CAPABILITIES.entries.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const entry of MARKDOWN_CAPABILITIES.entries) {
      expect(['supported', 'degraded', 'unsupported']).toContain(entry.tier);
    }
    expect(capabilitiesOf('supported').length).toBe(MARKDOWN_CAPABILITIES.supported.length);
  });

  it('supported 语法均真的产出对应 AST 节点', () => {
    const expectations: Record<string, (doc: ReturnType<typeof parseMarkdown>) => boolean> = {
      heading: (doc) => doc.blocks[0]?.type === 'heading',
      paragraph: (doc) => doc.blocks[0]?.type === 'paragraph',
      bold: (doc) => hasInline(doc, 'strong'),
      italic: (doc) => hasInline(doc, 'emphasis'),
      'bold-italic': (doc) => hasInline(doc, 'boldItalic'),
      strikethrough: (doc) => hasInline(doc, 'strikethrough'),
      'inline-code': (doc) => hasInline(doc, 'inlineCode'),
      link: (doc) => hasInline(doc, 'link'),
      'code-block': (doc) => doc.blocks[0]?.type === 'codeBlock',
      blockquote: (doc) => doc.blocks[0]?.type === 'blockquote',
      list: (doc) => doc.blocks[0]?.type === 'list',
      'thematic-break': (doc) => doc.blocks[0]?.type === 'thematicBreak',
      escape: (doc) => {
        const text = firstText(doc);
        return text?.value === '*' && text.raw === '\\*';
      },
    };
    const samples: Record<string, string> = {
      heading: '# H', paragraph: 'p', bold: '**b**', italic: '*i*', 'bold-italic': '***bi***',
      strikethrough: '~~s~~', 'inline-code': '`c`', link: '[t](u)', 'code-block': '```x\n```',
      blockquote: '> q', list: '- i', 'thematic-break': '---', escape: '\\*',
    };
    for (const [id, predicate] of Object.entries(expectations)) {
      expect(predicate(parseMarkdown(samples[id] ?? '')), id).toBe(true);
    }
  });

  it('degraded/unsupported 不静默丢内容（降级为 text 原文）', () => {
    const cases: Array<[string, string]> = [
      ['image', '![alt](https://e.test/a.png)'],
      ['table', '| a | b |\n| --- | --- |'],
      ['raw-html', '<script>alert(1)</script>'],
      ['math', '$a^2$'],
      ['wiki-link', '[[target]]'],
    ];
    for (const [id, source] of cases) {
      const doc = parseMarkdown(source);
      const flat = (value: string): string => value.replace(/\s/g, '');
      expect(flat(getNodeText(doc)), id).toContain(flat(source));
    }
  });
});

function hasInline(doc: ReturnType<typeof parseMarkdown>, type: string): boolean {
  let found = false;
  walkAst(doc, (node) => {
    if ('type' in node && node.type === type) found = true;
  });
  return found;
}

function firstText(doc: ReturnType<typeof parseMarkdown>): TextInline | undefined {
  let found: TextInline | undefined;
  walkAst(doc, (node) => {
    if (!found && 'type' in node && node.type === 'text') found = node as TextInline;
  });
  return found;
}
