import { describe, expect, it } from 'vitest';
import { parseMarkdown } from '../../src/document/formats/markdown/parser';
import {
  buildPositionIndex,
  renderedOffsetToSource,
  renderedTextForBlock,
  renderedTextForItem,
  renderedToSourceOffset,
  sourceOffsetToRendered,
  sourceToRenderedOffset,
  offsetToLineColumn,
  lineColumnToOffset,
  buildLineIndex,
} from '../../src/document/position/index';
import { paragraphBlock, textInline } from '../../src/document/ast/create';
import type { BlockNode, ParagraphBlock } from '../../src/document/ast/types';

const SRC = '# 标题\n\n段落 a**粗**b `co` [链](https://e.test) 尾\n\n- 项一\n- 项二\n';

function document() {
  const ast = parseMarkdown(SRC);
  const index = buildPositionIndex(ast);
  const paragraph = ast.blocks[1] as ParagraphBlock;
  const list = ast.blocks[2] as Extract<BlockNode, { type: 'list' }>;
  return { ast, index, paragraph, list };
}

describe('position：source 坐标换算', () => {
  it('offset ↔ {line,column} 双向一致（1-based 行、0-based 列）', () => {
    const index = buildLineIndex(SRC);
    expect(offsetToLineColumn(index, 0)).toEqual({ line: 1, column: 0 });
    expect(offsetToLineColumn(index, SRC.indexOf('段落'))).toEqual({ line: 3, column: 0 });
    expect(lineColumnToOffset(index, 3, 0)).toBe(SRC.indexOf('段落'));
    for (const offset of [0, 5, 10, 20, SRC.length - 1]) {
      const position = offsetToLineColumn(index, offset);
      expect(lineColumnToOffset(index, position.line, position.column)).toBe(offset);
    }
  });
});

describe('position：AST 索引查询', () => {
  it('blockAtOffset/blockAtLine/inlineAtOffset（最深优先）', () => {
    const { index, paragraph } = document();
    expect(index.blockAtOffset(0)?.type).toBe('heading');
    expect(index.blockAtOffset(SRC.indexOf('段落'))?.id).toBe(paragraph.id);
    expect(index.blockAtLine(1)?.type).toBe('heading');
    expect(index.blockAtLine(999)).toBeUndefined();
    const charOffset = SRC.indexOf('粗');
    const location = index.inlineAtOffset(charOffset);
    expect(location?.node.type).toBe('text');
    expect(location?.blockId).toBe(paragraph.id);
    expect(location?.path[0]).toBe(1);
    // 边界：定位到 `**` 起点时归 strong（更深），而不是外层段落。
    const strongStart = SRC.indexOf('**');
    expect(index.inlineAtOffset(strongStart)?.node.type).toBe('strong');
    expect(index.inlineEntriesForBlock(paragraph.id).length).toBeGreaterThan(5);
  });
});

describe('position：rendered ↔ source 双向映射', () => {
  it('段落 rendered 全文口径 = DOM textContent（无 Markdown 标记）', () => {
    const { paragraph } = document();
    expect(renderedTextForBlock(paragraph)).toBe('段落 a粗b co 链 尾');
  });

  it('段落内每个 rendered 偏移都能往返映射回同一 rendered 偏移', () => {
    const { paragraph } = document();
    const rendered = renderedTextForBlock(paragraph);
    for (let offset = 0; offset <= rendered.length; offset += 1) {
      const sourceOffset = renderedToSourceOffset(paragraph, offset);
      expect(sourceOffset, `rendered ${offset}`).toBeDefined();
      expect(sourceToRenderedOffset(paragraph, sourceOffset!), `source ${sourceOffset}`).toBe(offset);
    }
  });

  it('列表内容映射到内容（不含 `- ` 前缀）', () => {
    const { list } = document();
    expect(renderedTextForItem(list.items[0]!)).toBe('项一');
    expect(renderedToSourceOffset(list, 0)).toBe(SRC.indexOf('项一'));
    expect(renderedToSourceOffset(list, 2)).toBe(SRC.indexOf('项二'));
    expect(sourceToRenderedOffset(list, SRC.indexOf('项二'))).toBe(2);
    expect(renderedTextForBlock(list)).toBe('项一项二');
  });

  it('文档级双向 API：sourceOffsetToRendered ↔ renderedOffsetToSource', () => {
    const { index, paragraph } = document();
    // 用 rendered 可表示的严格内部字符（inlineCode 内容起点），边界（定界符）不承诺 source→rendered→source 恒等。
    const sourceOffset = SRC.indexOf('co');
    const rendered = sourceOffsetToRendered(index, sourceOffset);
    expect(rendered?.blockId).toBe(paragraph.id);
    expect(rendered?.blockRenderedLength).toBe(renderedTextForBlock(paragraph).length);
    expect(renderedOffsetToSource(index, paragraph.id, rendered!.offset)).toBe(sourceOffset);
    expect(sourceOffsetToRendered(index, 0)?.blockId).toBe(index.ast.blocks[0]?.id);
  });
});

describe('position：负例（缺字段/越界/被篡改的 AST 必须暴露）', () => {
  it('节点缺 range ⇒ undefined（不伪造 0 位置）', () => {
    const block = paragraphBlock('b1', [textInline('abc')], {
      startLine: 1, endLine: 1, startOffset: 0, endOffset: 3,
    });
    expect(renderedToSourceOffset(block, 1)).toBeUndefined();
    expect(sourceToRenderedOffset(block, 1)).toBeUndefined();
  });

  it('未知 blockId / 越界 rendered 偏移 ⇒ undefined', () => {
    const { index, paragraph } = document();
    expect(renderedOffsetToSource(index, 'nope', 0)).toBeUndefined();
    expect(renderedToSourceOffset(paragraph, 999)).toBeUndefined();
  });

  it('篡改 range 后映射结果随之偏移（不允许静默「修正」）', () => {
    const { paragraph } = document();
    const first = paragraph.children[0];
    expect(first?.range).toBeDefined();
    first!.range = { startLine: 3, endLine: 3, startOffset: first!.range!.startOffset + 10, endOffset: first!.range!.endOffset + 10 };
    const mapped = renderedToSourceOffset(paragraph, 0);
    expect(mapped).toBe(first!.range.startOffset);
    expect(mapped).not.toBe(SRC.indexOf('段落'));
  });
});
