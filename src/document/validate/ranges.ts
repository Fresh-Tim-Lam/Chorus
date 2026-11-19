/**
 * `validateDocumentRanges(ast, source)`：纯校验 API（只读、不抛错）。
 *
 * 三层：
 * 1. 结构（range 存在/有序/父子包含/兄弟不重叠/block 顺序/id 唯一）；
 * 2. 源码一致（叶子节点切片 = raw/value、顶层 block 切片 = source-gen 输出、文档尾部 = trailingText）；
 * 3. 文档元数据（根 range = 整个源码、块间 gapBefore/gapText 与源码空行一致）。
 *
 * 已知限制：混合换行属能力矩阵声明的降级，本校验不升级为错误（gap/根 range 比较会忽略 EOL 风格差异）；
 * 未覆盖「同时改 raw+range+value」的语义篡改。
 */
import type { DocumentAst } from '../ast/document.js';
import type { BlockNode, InlineNode, ListItem } from '../ast/types.js';
import { isInlineNode, walkAst } from '../ast/visit.js';
import { countLineEndings } from '../formats/markdown/lexer/lines.js';
import { generateBlock } from '../formats/markdown/source-gen/block.js';
import { buildLineIndex, lineCountOf, offsetToLineColumn } from '../position/source.js';
import {
  expectedLengthOfLeaf,
  headingContentBounds,
  inlineContentBounds,
  isRangeWellFormed,
  isValidBlockStructure,
  isValidItemStructure,
} from '../position/structure.js';

export type RangeIssueCode =
  | 'missing-range'
  | 'start-after-end'
  | 'range-out-of-bounds'
  | 'line-out-of-bounds'
  | 'line-offset-mismatch'
  | 'sibling-overlap'
  | 'child-outside-parent'
  | 'raw-length-mismatch'
  | 'source-slice-mismatch'
  | 'block-order'
  | 'duplicate-block-id'
  | 'duplicate-item-id'
  | 'root-range-mismatch'
  | 'gap-metadata-mismatch'
  | 'document-metadata-mismatch';

export interface RangeValidationIssue {
  code: RangeIssueCode;
  message: string;
  path: number[];
  blockId?: string;
}

export interface RangeValidationResult {
  ok: boolean;
  issues: RangeValidationIssue[];
}

const MAX_ISSUES = 100;

/** 换行风格归一：混合 LF/CRLF 是能力矩阵声明的降级，不作为错误。 */
function normalizeEol(text: string): string {
  return text.replace(/\r\n/g, '\n');
}

export function validateDocumentRanges(ast: DocumentAst, source: string): RangeValidationResult {
  const issues: RangeValidationIssue[] = [];
  const push = (code: RangeIssueCode, message: string, path: number[], blockId?: string): void => {
    if (issues.length < MAX_ISSUES) issues.push({ code, message, path, ...(blockId !== undefined ? { blockId } : {}) });
  };
  const lineIndex = buildLineIndex(source);
  const maxLine = lineCountOf(lineIndex);

  // 根 range：parser 总填充（覆盖 [0, source.length] 与 1..max(1,lineCount)）；validator 视其为必需。
  const rootRange = ast.range;
  if (!rootRange) {
    push('missing-range', 'document root range is missing (parser always fills it)', []);
  } else if (rootRange.startOffset > rootRange.endOffset || rootRange.startLine > rootRange.endLine) {
    push('start-after-end', 'document root range start after end', []);
  } else if (!isRangeWellFormed(rootRange)) {
    push('missing-range', 'document root range is not well-formed', []);
  } else if (
    rootRange.startOffset !== 0 ||
    rootRange.endOffset !== source.length ||
    rootRange.startLine !== 1 ||
    rootRange.endLine !== Math.max(1, maxLine)
  ) {
    push(
      'root-range-mismatch',
      `document root range ${JSON.stringify(rootRange)} != full source [0,${source.length}) lines 1-${Math.max(1, maxLine)}`,
      [],
    );
  }

  const validateRange = (node: BlockNode | InlineNode | ListItem, path: number[]): boolean => {
    const range = node.range;
    const label = 'id' in node ? node.id : (node as InlineNode).type;
    if (!range) {
      push('missing-range', `node lacks range (${label})`, path, 'id' in node ? node.id : undefined);
      return false;
    }
    if (range.startOffset > range.endOffset || range.startLine > range.endLine) {
      push('start-after-end', `range start after end (${label})`, path, 'id' in node ? node.id : undefined);
      return false;
    }
    if (!isRangeWellFormed(range)) {
      push('missing-range', `node lacks a well-formed range (${label})`, path, 'id' in node ? node.id : undefined);
      return false;
    }
    if (range.startOffset > source.length || range.endOffset > source.length) {
      push('range-out-of-bounds', `range [${range.startOffset},${range.endOffset}) exceeds source length ${source.length}`, path);
      return false;
    }
    if (range.startLine > maxLine || range.endLine > maxLine) {
      push('line-out-of-bounds', `range lines ${range.startLine}-${range.endLine} exceed source lines ${maxLine}`, path);
      return false;
    }
    const startLine = offsetToLineColumn(lineIndex, range.startOffset).line;
    if (startLine !== range.startLine) {
      push('line-offset-mismatch', `start offset ${range.startOffset} is line ${startLine}, range says ${range.startLine}`, path);
      return false;
    }
    if (range.endOffset > range.startOffset) {
      const endLine = offsetToLineColumn(lineIndex, range.endOffset - 1).line;
      if (endLine !== range.endLine) {
        push('line-offset-mismatch', `end offset ${range.endOffset} is line ${endLine}, range says ${range.endLine}`, path);
        return false;
      }
    }
    return true;
  };

  const sliceOf = (range: { startOffset: number; endOffset: number }): string => source.slice(range.startOffset, range.endOffset);

  const checkLeafSlice = (node: InlineNode, path: number[]): void => {
    const range = node.range;
    if (!range) return;
    const slice = sliceOf(range);
    if (node.type === 'text') {
      const expected = node.raw ?? node.value;
      if (slice !== expected) push('source-slice-mismatch', `text slice ${JSON.stringify(slice)} != ${JSON.stringify(expected)}`, path);
      return;
    }
    if (node.type === 'inlineCode') {
      const expected = node.raw ?? (node.delimiter !== undefined ? `${node.delimiter}${node.value}${node.delimiter}` : undefined);
      if (expected !== undefined && slice !== expected) push('source-slice-mismatch', 'inlineCode slice mismatch', path);
      return;
    }
    if (node.type === 'lineBreak') {
      const expected = node.raw;
      if (expected !== undefined && slice !== expected) push('source-slice-mismatch', 'lineBreak slice mismatch', path);
      return;
    }
    if (node.type === 'link' && node.raw !== undefined && slice !== node.raw) {
      push('source-slice-mismatch', 'link slice mismatch', path);
    }
  };

  const inlineBoundsForParent = (parent: BlockNode | InlineNode | ListItem | null): { start: number; end: number } | undefined => {
    if (!parent) return undefined;
    if ('type' in parent) {
      if (parent.type === 'heading') return headingContentBounds(parent);
      if (parent.type === 'paragraph') return { start: parent.range.startOffset, end: parent.range.endOffset };
      if (isInlineNode(parent)) return inlineContentBounds(parent);
      return undefined;
    }
    return { start: parent.range.startOffset, end: parent.range.endOffset };
  };

  let previousInline: { parentPath: string; end: number } | undefined;
  walkAst(ast, (node, path, parent) => {
    if (!('type' in node)) {
      if (!validateRange(node, path)) return;
      if (!isValidItemStructure(node)) push('block-order', 'list item structure invalid', path);
      return;
    }
    if (node.type === 'document') return;
    if (!validateRange(node, path)) return;
    if (isInlineNode(node)) {
      checkLeafSlice(node, path);
      const expected = expectedLengthOfLeaf(node);
      const range = node.range;
      if (expected !== undefined && range && range.endOffset - range.startOffset !== expected) {
        push('raw-length-mismatch', `${node.type} range length ${range.endOffset - range.startOffset} != raw/value ${expected}`, path);
      }
      const parentPath = path.slice(0, -1).join('.');
      const bounds = inlineBoundsForParent(parent as BlockNode | InlineNode | ListItem | null);
      if (bounds && range && (range.startOffset < bounds.start || range.endOffset > bounds.end)) {
        push('child-outside-parent', 'inline node outside parent content bounds', path);
      }
      if (range) {
        if (previousInline?.parentPath === parentPath && previousInline.end > range.startOffset) {
          push('sibling-overlap', 'inline siblings overlap or out of order', path);
        }
        previousInline = { parentPath, end: range.endOffset };
      }
      return;
    }
    if (!isValidBlockStructure(node)) push('block-order', 'block structure/order invalid', path, node.id);
  });

  // block/item id 唯一性 + 顶层 block 顺序 + gap 元数据 + 源码字节一致性。
  const seenIds = new Set<string>();
  const registerBlockIds = (block: BlockNode): void => {
    if (seenIds.has(block.id)) push('duplicate-block-id', `duplicate block id ${block.id}`, []);
    seenIds.add(block.id);
    if (block.type === 'blockquote') block.children.forEach(registerBlockIds);
    else if (block.type === 'list') {
      for (const item of block.items) {
        if (seenIds.has(item.id)) push('duplicate-item-id', `duplicate list item id ${item.id}`, []);
        seenIds.add(item.id);
        item.children.forEach(registerBlockIds);
      }
    }
  };
  const eol = ast.lineEnding ?? '\n';
  let previousBlockEnd = -1;
  ast.blocks.forEach((block, index) => {
    registerBlockIds(block);
    if (block.range.startOffset < previousBlockEnd) push('block-order', 'top-level blocks overlap or out of order', [index], block.id);
    previousBlockEnd = block.range.endOffset;
    if (!isRangeWellFormed(block.range) || block.range.endOffset > source.length) return;

    // gap 元数据：块间原始空行必须与 gapBefore/gapText 一致（首块从 0 起算）。
    const gapBefore = block.gapBefore ?? 0;
    if (!Number.isInteger(gapBefore) || gapBefore < 0) {
      push('gap-metadata-mismatch', `block ${block.id} gapBefore=${String(gapBefore)} is invalid`, [index], block.id);
    } else if (block.gapText !== undefined && block.gapText.length !== gapBefore) {
      push('gap-metadata-mismatch', `block ${block.id} gapText.length=${block.gapText.length} != gapBefore=${gapBefore}`, [index], block.id);
    } else {
      const previous = index > 0 ? ast.blocks[index - 1] : undefined;
      const previousValid = previous === undefined || isRangeWellFormed(previous.range);
      if (previousValid) {
        const regionStart = index === 0 ? 0 : (previous?.range.endOffset ?? 0);
        const expected =
          (index === 0 ? '' : eol) +
          Array.from({ length: gapBefore }, (_, k) => `${block.gapText?.[k] ?? ''}${eol}`).join('');
        const actual = source.slice(regionStart, block.range.startOffset);
        if (normalizeEol(actual) !== normalizeEol(expected)) {
          push('gap-metadata-mismatch', `block ${block.id} gap region ${JSON.stringify(actual)} != ${JSON.stringify(expected)}`, [index], block.id);
        }
      }
    }

    const generated = generateBlock(block, { lineEnding: eol });
    const slice = sliceOf(block.range);
    if (generated !== slice) {
      push('source-slice-mismatch', `block ${block.id} source slice != generated text`, [index], block.id);
    }
  });

  // 文档尾部一致性。
  const lastEnd = ast.blocks.length > 0 ? (ast.blocks[ast.blocks.length - 1]?.range.endOffset ?? 0) : 0;
  const tail = source.slice(lastEnd);
  if (ast.trailingText !== undefined && ast.trailingText !== tail) {
    push('document-metadata-mismatch', 'trailingText != source tail', []);
  }
  if (ast.trailingNewlines !== undefined && ast.trailingNewlines !== countLineEndings(tail)) {
    push('document-metadata-mismatch', 'trailingNewlines != source tail line endings', []);
  }

  return { ok: issues.length === 0, issues };
}
