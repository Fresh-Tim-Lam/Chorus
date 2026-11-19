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

  it('篡改 range 造成结构非法 ⇒ 映射返回 undefined（不静默修正、不伪造）', () => {
    const { paragraph } = document();
    const first = paragraph.children[0];
    expect(first?.range).toBeDefined();
    // 把首个子节点整体移出父段落内容区：结构非法，位置映射必须拒绝。
    first!.range = { startLine: 3, endLine: 3, startOffset: first!.range!.startOffset + 1000, endOffset: first!.range!.endOffset + 1000 };
    expect(renderedToSourceOffset(paragraph, 0)).toBeUndefined();
    expect(sourceToRenderedOffset(paragraph, SRC.indexOf('段落'))).toBeUndefined();
  });

  it('start > end 的结构非法 range ⇒ 映射 undefined', () => {
    const { paragraph } = document();
    const first = paragraph.children[0];
    first!.range = { startLine: 3, endLine: 3, startOffset: first!.range!.startOffset + 2, endOffset: first!.range!.startOffset };
    expect(renderedToSourceOffset(paragraph, 0)).toBeUndefined();
  });
});

describe('position：转义文本的双向映射（M4-R1 回归）', () => {
  const ESCAPED = 'a \\*q\n';

  it('转义文本 rendered→source→rendered 对每个 rendered 偏移恒等', () => {
    const paragraph = parseMarkdown(ESCAPED).blocks[0] as ParagraphBlock;
    const text = renderedTextForBlock(paragraph);
    expect(text).toBe('a *q');
    const bad: string[] = [];
    for (let offset = 0; offset <= text.length; offset += 1) {
      const sourceOffset = renderedToSourceOffset(paragraph, offset);
      if (sourceOffset === undefined) {
        bad.push(`r${offset}->undefined`);
        continue;
      }
      const back = sourceToRenderedOffset(paragraph, sourceOffset);
      if (back !== offset) bad.push(`r${offset}->s${sourceOffset}->r${back}`);
    }
    expect(bad).toEqual([]);
  });

  it('转义文本 source→rendered→source：被转义字符映射到其 rendered 字符（含 offset3）', () => {
    const paragraph = parseMarkdown(ESCAPED).blocks[0] as ParagraphBlock;
    // 源码 'a \*q\n'：0='a'、1=' '、2='\'、3='*'（被转义内容）、4='q'；rendered='a *q'。
    // 被转义字符 offset3 必须映射到 rendered 2（'*'），不能落到后面的 q。
    expect(sourceToRenderedOffset(paragraph, 3)).toBe(2);
    expect(renderedToSourceOffset(paragraph, 2)).toBe(3);
    // 普通字符与反斜杠之外的位置保持恒等。
    for (const sourceOffset of [0, 1, 4]) {
      const renderedOffset = sourceToRenderedOffset(paragraph, sourceOffset);
      expect(renderedOffset).toBeDefined();
      expect(renderedToSourceOffset(paragraph, renderedOffset!)).toBe(sourceOffset);
    }
    // 反斜杠本身是“一对二”的边界：映射到它转义的 rendered 字符（不是错映射到 q），
    // 但 source→rendered→source 不承诺在反斜杠位置恒等。
    expect(sourceToRenderedOffset(paragraph, 2)).toBe(2);
    expect(renderedToSourceOffset(paragraph, 2)).toBe(3);
  });

  it('多个转义/开头转义：每个被转义字符都映射到自己的 rendered 位置', () => {
    const paragraph = parseMarkdown('\\*a \\_b\\_ c\\\\d\n').blocks[0] as ParagraphBlock;
    const text = renderedTextForBlock(paragraph);
    // rendered→source→rendered 全 offset 恒等。
    for (let offset = 0; offset <= text.length; offset += 1) {
      const sourceOffset = renderedToSourceOffset(paragraph, offset);
      expect(sourceOffset).toBeDefined();
      expect(sourceToRenderedOffset(paragraph, sourceOffset!)).toBe(offset);
    }
    // 扫描 text.raw：每个转义对的第二个字符（被转义字符）的 source 位置 → 其 value 索引 → 再回源。
    const node = paragraph.children[0];
    if (node?.type !== 'text' || node.raw === undefined) throw new Error('expected single text node with raw');
    const raw = node.raw;
    const base = node.range!.startOffset;
    let valueIndex = 0;
    let pairs = 0;
    for (let i = 0; i < raw.length; i += 1) {
      if (raw[i] === '\\' && raw[i + 1] !== undefined) {
        const escapedSourceOffset = base + i + 1;
        expect(sourceToRenderedOffset(paragraph, escapedSourceOffset)).toBe(valueIndex);
        expect(renderedToSourceOffset(paragraph, valueIndex)).toBe(escapedSourceOffset);
        pairs += 1;
        i += 1;
        valueIndex += 1;
      } else {
        valueIndex += 1;
      }
    }
    expect(pairs).toBe(4);
  });
});
