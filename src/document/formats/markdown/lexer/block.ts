/**
 * 块级扫描编排：空行 gap 累计 → 按行首形态分派 → 产出 `RawBlock[]`。
 *
 * 产出供 parser/block/ 使用；本文件只做「块边界与原始切片」，不构造 AST。
 */
import type { LineEnding } from '../../../ast/document.js';
import { rangeOfLines, countTrailingNewlines, detectLineEnding, isBlankLine, splitSourceLines, type SourceLine } from './lines.js';
import type { LexedDocument, RawBlock, RawHeading, RawParagraph, RawSegment } from './raw-types.js';
import { FENCE_RE, HEADING_RE, HR_RE, LIST_RE, QUOTE_RE, scanFence, scanList, scanQuote, startsBlock } from './block-scanners.js';

function makeHeading(match: RegExpExecArray, line: SourceLine, lines: SourceLine[], index: number, gapBefore: number): RawHeading {
  const indent = match[1] ?? '';
  const hashes = match[2] ?? '#';
  const separator = match[3] ?? ' ';
  const rest = match[4] ?? '';
  let content = rest;
  let closingHashes = '';
  const close = /[ \t]+#+[ \t]*$/.exec(rest);
  if (close && close.index > 0) {
    content = rest.slice(0, close.index);
    closingHashes = rest.slice(close.index);
  }
  const contentStart = line.startOffset + indent.length + hashes.length + separator.length;
  const segment: RawSegment = { text: content, line: line.number, startOffset: contentStart, endOffset: line.endOffset };
  return {
    kind: 'heading',
    level: hashes.length,
    indent,
    separator,
    content: segment,
    closingHashes,
    range: rangeOfLines(lines, index, index),
    gapBefore,
  };
}

function paragraphSegments(lines: SourceLine[], start: number, end: number): RawSegment[] {
  const segments: RawSegment[] = [];
  for (let i = start; i <= end; i += 1) {
    const line = lines[i];
    if (line) segments.push({ text: line.text, line: line.number, startOffset: line.startOffset, endOffset: line.endOffset });
  }
  return segments;
}

/** 扫描 Markdown 为带源码范围与保真字段的 RawBlock 列表。 */
export function lexMarkdown(source: string): LexedDocument {
  const lines = splitSourceLines(source);
  const blocks: RawBlock[] = [];
  let index = 0;
  let pendingGap = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (!line) break;
    if (isBlankLine(line)) {
      pendingGap += 1;
      index += 1;
      continue;
    }
    const gapBefore = pendingGap;
    pendingGap = 0;
    const fence = FENCE_RE.exec(line.text);
    if (fence) {
      const scanned = scanFence(lines, index);
      scanned.block.gapBefore = gapBefore;
      blocks.push(scanned.block);
      index = scanned.next;
      continue;
    }
    const heading = HEADING_RE.exec(line.text);
    if (heading) {
      blocks.push(makeHeading(heading, line, lines, index, gapBefore));
      index += 1;
      continue;
    }
    if (HR_RE.test(line.text)) {
      blocks.push({ kind: 'thematicBreak', marker: line.text.trim(), range: rangeOfLines(lines, index, index), gapBefore });
      index += 1;
      continue;
    }
    if (QUOTE_RE.test(line.text)) {
      const scanned = scanQuote(lines, index);
      scanned.block.gapBefore = gapBefore;
      blocks.push(scanned.block);
      index = scanned.next;
      continue;
    }
    if (LIST_RE.test(line.text)) {
      const scanned = scanList(lines, index);
      scanned.block.gapBefore = gapBefore;
      blocks.push(scanned.block);
      index = scanned.next;
      continue;
    }
    const paragraphStart = index;
    while (index < lines.length) {
      const current = lines[index];
      if (!current || isBlankLine(current)) break;
      if (index > paragraphStart && startsBlock(current)) break;
      index += 1;
    }
    const block: RawParagraph = {
      kind: 'paragraph',
      segments: paragraphSegments(lines, paragraphStart, index - 1),
      range: rangeOfLines(lines, paragraphStart, index - 1),
      gapBefore,
    };
    blocks.push(block);
  }
  const lineEnding: LineEnding = detectLineEnding(source);
  return { blocks, lines, lineCount: lines.length, trailingNewlines: countTrailingNewlines(source), lineEnding };
}
