import { describe, expect, it } from 'vitest';
import { compileDocument } from '../../../src/document/compiler/index.js';
import { parseMarkdown } from '../../../src/document/formats/markdown/parser/index.js';
import { generateDocument } from '../../../src/document/formats/markdown/source-gen/index.js';
import { validateDocumentRanges } from '../../../src/document/validate/index.js';

const SRC = [
  '---',
  'title: Reading',
  '---',
  '',
  '# Reading',
  '',
  '| Name | Value |',
  '| :--- | ---: |',
  '| alpha | **1** |',
  '| beta | 2 |',
  '',
  '- [x] done',
  '- [ ] todo',
  '  - nested one',
  '  - nested two',
  '',
].join('\n');

describe('Markdown 阅读骨架：表格/嵌套/任务/frontmatter', () => {
  it('parses frontmatter, table, task and nested lists into AST nodes', () => {
    const ast = parseMarkdown(SRC);
    expect(ast.blocks[0]).toMatchObject({ type: 'frontmatter', raw: '---\ntitle: Reading\n---' });
    const table = ast.blocks.find((block) => block.type === 'table');
    expect(table).toBeTruthy();
    if (table?.type !== 'table') return;
    expect(table.alignments).toEqual(['left', 'right']);
    expect(table.header.cells).toHaveLength(2);
    expect(table.rows).toHaveLength(2);
    const list = ast.blocks.find((block) => block.type === 'list');
    expect(list?.type).toBe('list');
    if (list?.type !== 'list') return;
    expect(list.items[0]?.task).toEqual({ checked: true, marker: '[x]' });
    expect(list.items[1]?.task).toEqual({ checked: false, marker: '[ ]' });
    const nested = list.items[1]?.children.find((child) => child.type === 'list');
    expect(nested?.type).toBe('list');
    if (nested?.type === 'list') expect(nested.items).toHaveLength(2);
  });

  it('renders safe table/task/heading HTML and keeps source blocks', () => {
    const result = compileDocument(SRC);
    expect(result.html).toContain('<table>');
    expect(result.html).toContain('<th align="left"');
    expect(result.html).toContain('<td align="right"');
    expect(result.html).toContain('<input type="checkbox" disabled checked');
    expect(result.html).toContain('<ul><li');
    expect(result.html).toContain('<h1 id="reading">Reading');
    const types = result.sourceMap.blocks.map((entry) => entry.type);
    expect(types).toContain('frontmatter');
    expect(types).toContain('table');
    expect(types).toContain('list');
    const tableEntry = result.sourceMap.blocks.find((entry) => entry.type === 'table');
    expect(tableEntry?.text).toContain('| Name | Value |');
    expect(tableEntry?.range.startLine).toBe(7);
  });

  it('round-trips and validates ranges for the new block types', () => {
    const ast = parseMarkdown(SRC);
    expect(generateDocument(ast)).toBe(SRC);
    expect(validateDocumentRanges(ast, SRC).issues).toEqual([]);
  });

  it('escapes table cell HTML rather than executing it', () => {
    const result = compileDocument('| a |\n| --- |\n| <img src=x onerror=alert(1)> |\n');
    expect(result.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(result.html).not.toContain('<img');
  });
});
