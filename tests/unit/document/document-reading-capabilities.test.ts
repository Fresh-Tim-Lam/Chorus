import { describe, expect, it } from 'vitest';
import { parseMarkdown } from '../../../src/document/formats/markdown/parser/index.js';
import { MARKDOWN_CAPABILITIES } from '../../../src/document/formats/markdown/capabilities/index.js';

describe('阅读增强能力矩阵（S1a）', () => {
  it('table/nested-list/task-list/frontmatter are declared supported', () => {
    for (const id of ['table', 'nested-list', 'task-list', 'frontmatter']) {
      expect(MARKDOWN_CAPABILITIES.entries.find((entry) => entry.id === id)?.tier, id).toBe('supported');
    }
  });

  it('supported 声明与 AST 实际产出一致', () => {
    const samples: Record<string, [string, (doc: ReturnType<typeof parseMarkdown>) => boolean]> = {
      table: ['| a | b |\n| --- | --- |\n| 1 | 2 |', (doc) => doc.blocks[0]?.type === 'table'],
      'nested-list': ['- a\n  - b', (doc) => { const list = doc.blocks[0]; return list?.type === 'list' && list.items[0]?.children.some((child) => child.type === 'list') === true; }],
      'task-list': ['- [x] done', (doc) => { const list = doc.blocks[0]; return list?.type === 'list' && list.items[0]?.task?.checked === true; }],
      frontmatter: ['---\ntitle: x\n---', (doc) => doc.blocks[0]?.type === 'frontmatter'],
    };
    for (const [id, [source, predicate]] of Object.entries(samples)) {
      expect(predicate(parseMarkdown(source)), id).toBe(true);
    }
  });
});
