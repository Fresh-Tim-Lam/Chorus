import { describe, expect, it } from 'vitest';
import { parseMarkdown } from '../../src/document/formats/markdown/parser';
import { generateDocument } from '../../src/document/formats/markdown/source-gen/index';
import type { RawListItem } from '../../src/document/formats/markdown/lexer';
import type { CodeBlock, DocumentAst, ParagraphBlock } from '../../src/document/ast/types';
import { walkAst } from '../../src/document/ast/visit';

const round = (source: string): string => generateDocument(parseMarkdown(source));

function codeBlockOf(source: string): CodeBlock {
  const block = parseMarkdown(source).blocks.find((candidate) => candidate.type === 'codeBlock');
  if (!block || block.type !== 'codeBlock') throw new Error('expected codeBlock');
  return block;
}

function paragraphInlineTypes(source: string): string[] {
  const block = parseMarkdown(source).blocks[0] as ParagraphBlock;
  return block.children.map((node) => node.type);
}

const FIDELITY_KEYS = [
  'raw',
  'delimiter',
  'marker',
  'markerSpace',
  'fence',
  'info',
  'indent',
  'prefixes',
  'separator',
  'closingHashes',
  'number',
  'codeLines',
  'closingFence',
];

function stripFidelity(ast: DocumentAst): DocumentAst {
  const clone = structuredClone(ast) as unknown as DocumentAst;
  walkAst(clone, (node) => {
    for (const key of FIDELITY_KEYS) delete (node as unknown as Record<string, unknown>)[key];
  });
  return clone;
}

describe('M1 CRLF：尾随/多行/lineBreak range 逐字节保真', () => {
  const crlfCases = [
    'a\r\nb\r\n',
    '> a\r\n> b\r\n',
    '- a\r\n  b\r\n',
    '1. a\r\n   b\r\n',
    'a\r\n\r\n\r\n',
    'a\r\n \r\n  \r\n',
    '# h\r\n\r\npara **b**\r\n',
    '```js\r\nx\r\n```\r\n',
  ];
  for (const source of crlfCases) {
    it(`CRLF round-trip: ${JSON.stringify(source)}`, () => {
      expect(round(source)).toBe(source);
    });
  }

  it('lineBreak 的 raw/range 对应真实 \\r\\n', () => {
    const source = 'a\r\nb\r\n';
    const block = parseMarkdown(source).blocks[0] as ParagraphBlock;
    const lineBreak = block.children.find((node) => node.type === 'lineBreak');
    expect(lineBreak?.raw).toBe('\r\n');
    expect(lineBreak?.range).toMatchObject({ startLine: 1, endLine: 1, startOffset: 1, endOffset: 3 });
    expect(source.slice(lineBreak!.range!.startOffset, lineBreak!.range!.endOffset)).toBe('\r\n');
  });

  it('尾随换行计数与 trailingText 支持 CRLF / 连续空行', () => {
    expect(parseMarkdown('a\r\n\r\n\r\n').trailingNewlines).toBe(3);
    expect(parseMarkdown('a\r\n\r\n\r\n').trailingText).toBe('\r\n\r\n\r\n');
    expect(parseMarkdown('a\n\n\n').trailingNewlines).toBe(3);
    expect(parseMarkdown('a\n\n\n').lineEnding).toBe('\n');
    expect(parseMarkdown('a\r\n\r\n').lineEnding).toBe('\r\n');
  });

  it('空行含空白字符时逐字节保真（块间与文末）', () => {
    expect(round('a\n  \nb\n')).toBe('a\n  \nb\n');
    expect(round('a\n \n  \n')).toBe('a\n \n  \n');
  });
});

describe('M2 code-block：空围栏/闭合围栏/缩进/长度/尾随空白保真', () => {
  const codeCases = [
    '```\n```\n',
    '```\n\n```\n',
    '```\r\n```\r\n',
    '```\nx\n  ```\n',
    '```\nx\n`````\n',
    '```\nx\n```   \n',
    '```  js  \nx\n```\n',
    '~~~\nx\n~~~~\n',
    '```\n\n\n```\n',
    '~~~text\n未闭合\n',
  ];
  for (const source of codeCases) {
    it(`code round-trip: ${JSON.stringify(source)}`, () => {
      expect(round(source)).toBe(source);
    });
  }

  it('AST 保存闭合围栏原文与代码行数（空数组 ≠ 一行空行）', () => {
    const empty = codeBlockOf('```\n```\n');
    expect(empty).toMatchObject({ code: '', codeLines: [], closed: true, closingFence: '```', fence: '```' });
    const blank = codeBlockOf('```\n\n```\n');
    expect(blank).toMatchObject({ code: '', codeLines: [''], closed: true });
    const indented = codeBlockOf('```\nx\n  ```\n');
    expect(indented.closingFence).toBe('  ```');
    const longer = codeBlockOf('```\nx\n`````\n');
    expect(longer.closingFence).toBe('`````');
    expect(codeBlockOf('~~~\nx\n').closed).toBe(false);
  });

  it('codeBlock range 切片覆盖 opener→closer（含内部换行）', () => {
    const source = '```js\nx\n```\n';
    const block = codeBlockOf(source);
    expect(source.slice(block.range.startOffset, block.range.endOffset)).toBe('```js\nx\n```');
  });
});

describe('M3 canonical 生成（删除保真字段后仍语义等价、非 raw 回显）', () => {
  it('空 code block：删除保真字段后仍生成闭合空代码块', () => {
    const canonical = generateDocument(stripFidelity(parseMarkdown('```\n```\n')));
    const reparsed = parseMarkdown(canonical).blocks[0];
    expect(reparsed?.type).toBe('codeBlock');
    if (reparsed?.type === 'codeBlock') {
      expect(reparsed.code).toBe('');
      expect(reparsed.closed).toBe(true);
    }
  });

  it('代码内容含围栏串：按内容选择足够长围栏，不静默丢代码', () => {
    const source = '````md\n```\n````\n';
    const canonical = generateDocument(stripFidelity(parseMarkdown(source)));
    const reparsed = parseMarkdown(canonical).blocks[0];
    expect(reparsed?.type).toBe('codeBlock');
    if (reparsed?.type === 'codeBlock') {
      expect(reparsed.code).toBe('```');
      expect(reparsed.lang).toBe('md');
    }
    // 更长围栏串：canonical 围栏必须 > 内容最长反引号串
    const six = stripFidelity(parseMarkdown('```````\n`````\n```````\n'));
    const canonicalSix = generateDocument(six);
    const reparsedSix = parseMarkdown(canonicalSix).blocks[0];
    expect(reparsedSix?.type).toBe('codeBlock');
    if (reparsedSix?.type === 'codeBlock') expect(reparsedSix.code).toBe('`````');
  });

  it('未闭合代码块保留未闭合语义', () => {
    const ast = stripFidelity(parseMarkdown('```\nx\n'));
    expect(ast.blocks[0]).toMatchObject({ type: 'codeBlock', closed: false });
    const reparsed = parseMarkdown(generateDocument(ast)).blocks[0];
    expect(reparsed).toMatchObject({ type: 'codeBlock', code: 'x', closed: false });
  });

  it('普通文本/行内构造在删除保真字段后语义等价', () => {
    const source = '# H\n\n**b** *i* `c` [l](https://e.test)\n\n- x\n- y\n\n1. 一\n2. 二\n\n> q\n';
    const stripped = stripFidelity(parseMarkdown(source));
    const reparsed = parseMarkdown(generateDocument(stripped));
    expect(reparsed.blocks.map((block) => block.type)).toEqual(parseMarkdown(source).blocks.map((block) => block.type));
  });
});

describe('M6 thematic break：前导/尾随空白保真', () => {
  for (const source of ['  ---  \n', '---   \n', ' *** \n', '\t___\t\n', '---\n\n  ***  \n']) {
    it(`thematic round-trip: ${JSON.stringify(source)}`, () => {
      expect(round(source)).toBe(source);
    });
  }
  it('marker 保存整行原文', () => {
    expect(parseMarkdown('  ---  \n').blocks[0]).toMatchObject({ type: 'thematicBreak', marker: '  ---  ' });
  });
});

describe('M5 旧导出兼容：RawListItem 别名', () => {
  it('旧类型名可 import 且字段与 RawListItemData 一致', () => {
    const item: RawListItem = {
      marker: '-',
      markerSpace: ' ',
      indent: '',
      segments: [],
      range: { startLine: 1, endLine: 1, startOffset: 0, endOffset: 0 },
    };
    expect(item.marker).toBe('-');
  });
});

describe('降级语法内容不丢（可 round-trip 的按原文保留）', () => {
  const degradedCases = [
    '![alt](https://e.test/a.png)\n',
    '| a | b |\n| --- | --- |\n',
    '<script>alert(1)</script>\n',
    '$a^2$\n',
    '[[target]]\n',
    '```mermaid\ngraph TD\n```\n',
    '---\ntitle: x\n---\n',
    '- a\n  - b\n',
    '- [ ] todo\n',
  ];
  for (const source of degradedCases) {
    it(`degraded round-trip: ${JSON.stringify(source)}`, () => {
      expect(round(source)).toBe(source);
    });
  }
  it('行内图片降级为 text 节点（不产生 image 节点）', () => {
    expect(paragraphInlineTypes('before ![alt](u) after\n')).toEqual(['text']);
  });
});
