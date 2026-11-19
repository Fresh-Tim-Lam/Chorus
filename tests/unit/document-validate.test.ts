import { describe, expect, it } from 'vitest';
import { parseMarkdown } from '../../src/document/formats/markdown/parser';
import { generateDocument } from '../../src/document/formats/markdown/source-gen/index';
import { compileDocument } from '../../src/document/compiler/index';
import { validateDocumentRanges } from '../../src/document/validate/index';
import { renderedToSourceOffset, sourceToRenderedOffset, buildPositionIndex, renderedOffsetToSource } from '../../src/document/position/index';
import type { DocumentAst, ParagraphBlock } from '../../src/document/ast/types';

const SRC = '# H\n\npara a**b**c `co` [l](https://e.test) 尾\n\n> q1\n> q2\n\n- i1\n- i2\n\n```js\nx\n```\n\n---\n';

function cloneAst(source = SRC): DocumentAst {
  return structuredClone(parseMarkdown(source)) as DocumentAst;
}

function codesOf(ast: DocumentAst, source: string): string[] {
  return validateDocumentRanges(ast, source).issues.map((issue) => issue.code);
}

describe('validateDocumentRanges：合法文档全部通过', () => {
  const validCases = [
    SRC,
    'a\r\nb\r\n',
    '> a\r\n> b\r\n',
    '- a\r\n  b\r\n',
    '```\n```\n',
    '```\nx\n`````\n',
    '  ---  \n',
    '![alt](u)\n',
    '---\ntitle: x\n---\n',
    'a\n  \nb\n\n\n',
  ];
  for (const source of validCases) {
    it(`valid: ${JSON.stringify(source).slice(0, 40)}`, () => {
      const result = validateDocumentRanges(parseMarkdown(source), source);
      expect(result.issues).toEqual([]);
      expect(result.ok).toBe(true);
    });
  }

  it('compileDocument 的 AST 也通过校验', () => {
    const compiled = compileDocument('# a\n\nb **c**\n');
    expect(validateDocumentRanges(compiled.ast, '# a\n\nb **c**\n')).toMatchObject({ ok: true, issues: [] });
  });
});

describe('validateDocumentRanges：篡改/非法 range 必须被发现（负例）', () => {
  it('缺 range ⇒ missing-range', () => {
    const ast = cloneAst('abc\n');
    const paragraph = ast.blocks[0] as ParagraphBlock;
    delete paragraph.children[0]!.range;
    expect(codesOf(ast, 'abc\n')).toContain('missing-range');
  });

  it('start > end ⇒ start-after-end', () => {
    const ast = cloneAst('abc\n');
    const paragraph = ast.blocks[0] as ParagraphBlock;
    paragraph.children[0]!.range = { startLine: 1, endLine: 1, startOffset: 3, endOffset: 1 };
    expect(codesOf(ast, 'abc\n')).toContain('start-after-end');
  });

  it('offset 越界 ⇒ range-out-of-bounds', () => {
    const ast = cloneAst('abc\n');
    ast.blocks[0]!.range = { startLine: 1, endLine: 1, startOffset: 0, endOffset: 99 };
    expect(codesOf(ast, 'abc\n')).toContain('range-out-of-bounds');
  });

  it('行号与 offset 不一致 ⇒ line-offset-mismatch', () => {
    const ast = cloneAst('# h\n\nabc\n');
    ast.blocks[1]!.range = { ...ast.blocks[1]!.range, startLine: 2, endLine: 3 };
    const codes = codesOf(ast, '# h\n\nabc\n');
    expect(codes).toContain('line-offset-mismatch');
  });

  it('篡改子节点 range 到父内容区外 ⇒ child-outside-parent / source-slice-mismatch', () => {
    const ast = cloneAst('# h\n');
    const heading = ast.blocks[0];
    if (heading?.type !== 'heading') throw new Error('expected heading');
    heading.children[0]!.range = { startLine: 1, endLine: 1, startOffset: 0, endOffset: 1 };
    const codes = codesOf(ast, '# h\n');
    expect(codes.some((code) => code === 'child-outside-parent' || code === 'source-slice-mismatch')).toBe(true);
  });

  it('篡改 text 的 value（raw 缺省）⇒ source-slice-mismatch', () => {
    const ast = cloneAst('abc\n');
    const paragraph = ast.blocks[0] as ParagraphBlock;
    if (paragraph.children[0]?.type !== 'text') throw new Error('expected text');
    paragraph.children[0].value = 'xyz';
    expect(codesOf(ast, 'abc\n')).toContain('source-slice-mismatch');
  });

  it('篡改顶层 block range ⇒ source-slice-mismatch（生成文本与源码切片不等）', () => {
    const ast = cloneAst('abc\n');
    ast.blocks[0]!.range = { ...ast.blocks[0]!.range, endOffset: 2, endLine: 1 };
    expect(codesOf(ast, 'abc\n')).toContain('source-slice-mismatch');
  });

  it('重复 block id ⇒ duplicate-block-id', () => {
    const ast = cloneAst('# a\n\nb\n');
    ast.blocks[1]!.id = ast.blocks[0]!.id;
    expect(codesOf(ast, '# a\n\nb\n')).toContain('duplicate-block-id');
  });

  it('文档尾部元数据不一致 ⇒ document-metadata-mismatch', () => {
    const ast = cloneAst('abc\n\n');
    ast.trailingText = 'WRONG';
    expect(codesOf(ast, 'abc\n\n')).toContain('document-metadata-mismatch');
    const ast2 = cloneAst('abc\n\n');
    ast2.trailingNewlines = 99;
    expect(codesOf(ast2, 'abc\n\n')).toContain('document-metadata-mismatch');
  });

  it('块顺序重叠 ⇒ block-order', () => {
    const ast = cloneAst('abc\n\ndef\n');
    ast.blocks[1]!.range = { ...ast.blocks[1]!.range, startOffset: 0, startLine: 1 };
    expect(codesOf(ast, 'abc\n\ndef\n')).toContain('block-order');
  });
});

describe('position 对结构非法 range 返回 undefined（不 clamp、不伪造）', () => {
  it('越界 rendered/source offset ⇒ undefined', () => {
    const ast = parseMarkdown('abc\n');
    const paragraph = ast.blocks[0] as ParagraphBlock;
    expect(renderedToSourceOffset(paragraph, 99)).toBeUndefined();
    expect(renderedToSourceOffset(paragraph, -1)).toBeUndefined();
    expect(sourceToRenderedOffset(paragraph, 99)).toBeUndefined();
    expect(sourceToRenderedOffset(paragraph, -1)).toBeUndefined();
  });

  it('缺 range 的节点 ⇒ 容器映射 undefined', () => {
    const ast = cloneAst('abc\n');
    const paragraph = ast.blocks[0] as ParagraphBlock;
    delete paragraph.children[0]!.range;
    expect(renderedToSourceOffset(paragraph, 0)).toBeUndefined();
    expect(sourceToRenderedOffset(paragraph, 0)).toBeUndefined();
  });

  it('篡改子节点 range 导致结构非法 ⇒ 映射 undefined', () => {
    const ast = cloneAst('# h\n');
    const heading = ast.blocks[0];
    if (heading?.type !== 'heading') throw new Error('expected heading');
    heading.children[0]!.range = { startLine: 1, endLine: 1, startOffset: 0, endOffset: 1 };
    expect(renderedToSourceOffset(heading, 1)).toBeUndefined();
    expect(sourceToRenderedOffset(heading, 0)).toBeUndefined();
  });

  it('嵌套 block 进入 blockById 且可映射（renderer/source-map/position 一致）', () => {
    const ast = parseMarkdown('# h\n\n> q1\n> q2\n\n- i1\n- i2\n');
    const index = buildPositionIndex(ast);
    const quote = ast.blocks[1];
    const list = ast.blocks[2];
    if (quote?.type !== 'blockquote' || list?.type !== 'list') throw new Error('unexpected ast');
    const quoteInner = quote.children[0]!;
    const listInner = list.items[0]!.children[0]!;
    expect(index.blockById.has(quoteInner.id)).toBe(true);
    expect(index.blockById.has(listInner.id)).toBe(true);
    expect(renderedOffsetToSource(index, quoteInner.id, 0)).toBeDefined();
    expect(renderedOffsetToSource(index, listInner.id, 0)).toBeDefined();
    expect(renderedOffsetToSource(index, 'nope', 0)).toBeUndefined();
  });
});

describe('M4-R2 document root range 校验（缺失/非法/与 source 不一致必须报）', () => {
  it('parse 产出的 root range 合法（含空文档/CRLF/尾随换行）', () => {
    for (const source of ['abc\n', '', 'a\r\nb\r\n', '# h\n\nx\n']) {
      expect(validateDocumentRanges(parseMarkdown(source), source)).toMatchObject({ ok: true, issues: [] });
    }
  });

  it('缺失 root range ⇒ missing-range', () => {
    const ast = cloneAst('abc\n');
    delete ast.range;
    expect(codesOf(ast, 'abc\n')).toContain('missing-range');
  });

  it('root range offset 被篡改 ⇒ root-range-mismatch', () => {
    const ast = cloneAst('abc\n');
    ast.range = { startLine: 1, endLine: 2, startOffset: 5, endOffset: 6 };
    expect(codesOf(ast, 'abc\n')).toContain('root-range-mismatch');
  });

  it('root range 行号被篡改 ⇒ root-range-mismatch', () => {
    const ast = cloneAst('abc\n');
    ast.range = { ...ast.range!, startLine: 2, endLine: 3 };
    expect(codesOf(ast, 'abc\n')).toContain('root-range-mismatch');
    const ast2 = cloneAst('abc\n');
    ast2.range = { ...ast2.range!, endLine: 1 };
    expect(codesOf(ast2, 'abc\n')).toContain('root-range-mismatch');
  });

  it('root range start>end ⇒ start-after-end', () => {
    const ast = cloneAst('abc\n');
    ast.range = { startLine: 1, endLine: 1, startOffset: 4, endOffset: 0 };
    expect(codesOf(ast, 'abc\n')).toContain('start-after-end');
  });
});

describe('M4-R3 gapBefore/gapText 与源码空行一致性', () => {
  it('合法 gap（LF/CRLF/前导空白行）通过', () => {
    for (const source of ['a\n\nb\n', 'a\r\n\r\nb\r\n', '\n\n# h\n', 'a\n  \nb\n']) {
      expect(validateDocumentRanges(parseMarkdown(source), source)).toMatchObject({ ok: true, issues: [] });
    }
  });

  it('篡改 gapBefore ⇒ gap-metadata-mismatch', () => {
    const ast = cloneAst('a\n\nb\n');
    ast.blocks[1]!.gapBefore = 0;
    expect(codesOf(ast, 'a\n\nb\n')).toContain('gap-metadata-mismatch');
  });

  it('篡改 gapText ⇒ gap-metadata-mismatch', () => {
    const ast = cloneAst('a\n\nb\n');
    ast.blocks[1]!.gapText = ['WRONG'];
    expect(codesOf(ast, 'a\n\nb\n')).toContain('gap-metadata-mismatch');
    const ast2 = cloneAst('a\n \nb\n');
    ast2.blocks[1]!.gapText = ['WRONG'];
    expect(codesOf(ast2, 'a\n \nb\n')).toContain('gap-metadata-mismatch');
  });

  it('gapText 长度与 gapBefore 不一致 ⇒ gap-metadata-mismatch', () => {
    const ast = cloneAst('a\n\n\nb\n');
    ast.blocks[1]!.gapText = [''];
    expect(codesOf(ast, 'a\n\n\nb\n')).toContain('gap-metadata-mismatch');
  });

  it('篡改 gap 后 generateDocument 不再等于源码（validator 负责暴露）', () => {
    const ast = cloneAst('a\n\nb\n');
    ast.blocks[1]!.gapBefore = 0;
    expect(generateDocument(ast)).toBe('a\nb\n');
    expect(codesOf(ast, 'a\n\nb\n')).not.toEqual([]);
  });
});

describe('M4-R4 口径 B：结构索引查询不做守卫，validate 负责', () => {
  it('结构篡改后 buildPositionIndex 查询仍命中（documented），validate 报 issue', () => {
    const ast = cloneAst('abc\n');
    const paragraph = ast.blocks[0] as ParagraphBlock;
    paragraph.children[0]!.range = { startLine: 1, endLine: 1, startOffset: 0, endOffset: 1 };
    const index = buildPositionIndex(ast);
    // 口径 B：索引是结构查询，不校验结构 ⇒ 命中即返回（调用方应先 validate）。
    expect(index.blockAtOffset(1)).toBeDefined();
    expect(index.blockAtLine(1)).toBeDefined();
    expect(index.inlineAtOffset(1)).toBeDefined();
    // 而换算函数拒绝结构非法 AST。
    expect(renderedToSourceOffset(paragraph, 0)).toBeUndefined();
    expect(validateDocumentRanges(ast, 'abc\n').issues.length).toBeGreaterThan(0);
  });
});

describe('M4-R3b list item id 唯一性', () => {
  it('重复 ListItem id ⇒ duplicate-item-id', () => {
    const ast = cloneAst('- a\n- b\n');
    const list = ast.blocks[0];
    if (list?.type !== 'list' || list.items.length !== 2) throw new Error('expected list');
    list.items[1]!.id = list.items[0]!.id;
    expect(codesOf(ast, '- a\n- b\n')).toContain('duplicate-item-id');
  });
});
