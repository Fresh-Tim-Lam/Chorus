import { describe, expect, it } from 'vitest';
import { parseMarkdown } from '../../src/document/formats/markdown/parser';
import { generateDocument } from '../../src/document/formats/markdown/source-gen/index';
import { walkAst } from '../../src/document/ast/visit';
import type { DocumentAst } from '../../src/document/ast/document';

/** 支持矩阵内的 round-trip 语料（含空行、文件尾换行、前缀保真）。 */
const ROUND_TRIP_CASES: Array<[string, string]> = [
  ['空文档', ''],
  ['仅换行', '\n'],
  ['标题', '# 标题\n'],
  ['标题收尾井号', '## 标题 ##\n'],
  ['段落与行内', '段落 **粗体** 与 *斜体*、~~删除~~、`code`、[链接](https://e.test/a)。\n'],
  ['同段落多行', '第一行\n第二行\n第三行\n'],
  ['引用', '> 引用一\n> 引用二\n'],
  ['引用无空格前缀', '>a\n>b\n'],
  ['无序列表', '- 一\n- 二\n'],
  ['有序列表（保留手工序号）', '2) 甲\n3) 乙\n'],
  ['围栏代码', '```js\nconst x = 1;\n```\n'],
  ['未闭合围栏到文末', '~~~text\n未闭合\n'],
  ['水平线', '---\n\n***\n\n___\n'],
  ['空行与文件尾', '\n\n# 前导空行\n\n\n尾随\n\n\n'],
  ['CRLF 文档', 'a\r\n\r\nb\r\n'],
  ['转义', String.raw`转义 \* \_ \` \[ \\` + '\n'],
  ['前后紧邻块', '# A\n- x\n> q\n---\n'],
];

describe('source-gen：round-trip（generate(parse(src)) === src）', () => {
  for (const [name, source] of ROUND_TRIP_CASES) {
    it(`逐字节往返：${name}`, () => {
      const ast = parseMarkdown(source);
      expect(generateDocument(ast)).toBe(source);
    });
  }

  it('大文档（多块 + 空行）整体逐字节往返', () => {
    const source = [
      '# 标题',
      '',
      '段落 **粗** *斜* `代码` [链接](https://e.test) ~~删~~。',
      '',
      '> 引用',
      '',
      '- 一',
      '- 二',
      '',
      '1. 首',
      '2. 次',
      '',
      '```js',
      'const x = 1;',
      '```',
      '',
      '---',
      '',
    ].join('\n');
    expect(generateDocument(parseMarkdown(source))).toBe(source);
  });
});

describe('source-gen：不依赖 raw 回显的规范生成路径（防假 round-trip）', () => {
  const FIDELITY_KEYS = [
    'raw', 'delimiter', 'marker', 'markerSpace', 'fence', 'info', 'closed',
    'indent', 'prefixes', 'separator', 'closingHashes', 'number', 'codeLines', 'closingFence',
  ];

  function stripFidelity(ast: DocumentAst): DocumentAst {
    const clone = structuredClone(ast) as unknown as Record<string, unknown>;
    walkAst(clone as unknown as DocumentAst, (node) => {
      for (const key of FIDELITY_KEYS) delete (node as unknown as Record<string, unknown>)[key];
    });
    return clone as unknown as DocumentAst;
  }

  function normalize(ast: DocumentAst): unknown {
    return ast.blocks.map((block) => {
      const base: Record<string, unknown> = { type: block.type };
      if (block.type === 'heading') base.level = block.level;
      if (block.type === 'codeBlock') base.code = block.code;
      if (block.type === 'list') base.ordered = block.ordered;
      if (block.type === 'list') base.items = block.items.map((item) => item.children.map((child) => inlineOf(child)));
      if (block.type === 'heading' || block.type === 'paragraph') base.children = block.children.map(inlineOf);
      if (block.type === 'blockquote') base.children = block.children.map((child) => normalize({ ...ast, blocks: [child] }));
      return base;
    });
  }

  function inlineOf(block: unknown): unknown {
    const typed = block as { type: string; children?: unknown[]; value?: string; href?: string };
    const out: Record<string, unknown> = { type: typed.type };
    if (typed.value !== undefined) out.value = typed.value;
    if (typed.href !== undefined) out.href = typed.href;
    if (typed.children) out.children = typed.children.map(inlineOf);
    return out;
  }

  it('删除全部保真字段后仍生成合法规范 Markdown，且再解析语义等价', () => {
    const source = '# H\n\n**b** *i* `c` [l](https://e.test)\n\n- x\n- y\n\n1. 一\n2. 二\n\n> q\n\n```js\nk\n```\n';
    const parsed = parseMarkdown(source);
    const canonical = generateDocument(stripFidelity(parsed));
    expect(canonical.length).toBeGreaterThan(0);
    const reparsed = parseMarkdown(canonical);
    expect(normalize(reparsed)).toEqual(normalize(parsed));
  });

  it('规范路径会转义行内特殊字符（不会把 text 再解析成标记）', () => {
    const doc = parseMarkdown('a \\* b\n');
    const stripped = stripFidelity(doc);
    const canonical = generateDocument(stripped);
    expect(canonical).toContain('\\*');
    const reparsed = parseMarkdown(canonical);
    const first = reparsed.blocks[0];
    expect(first?.type).toBe('paragraph');
    expect(normalize(reparsed)).toEqual(normalize(stripped));
  });
});
