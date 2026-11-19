/**
 * Markdown AST 解析（S3-3e，MVP 子集）：RawBlock + 行内文本 → 带源码范围的 DocumentAst。
 * 不支持 raw HTML、图片、公式、Mermaid、表格、缩进代码块、嵌套列表；unsupported 在 README 声明。
 */
import type {
  BlockNode,
  DocumentAst,
  InlineNode,
  ListBlock,
  ListItem,
  ParagraphBlock,
  SourceRange,
} from '../../types.js';
import { lexMarkdown, type RawBlock } from './lexer.js';

const SPECIALS = new Set(['\\', '`', '*', '_', '~', '[', '\n']);
const ESCAPABLE = new Set(['\\', '`', '*', '_', '{', '}', '[', ']', '(', ')', '#', '+', '-', '.', '!', '|', '>', '~']);

function text(value: string): InlineNode {
  return { type: 'text', value };
}

function findClosing(textValue: string, marker: string, from: number): number {
  let index = from;
  while (index < textValue.length) {
    const found = textValue.indexOf(marker, index);
    if (found === -1) return -1;
    if (textValue.startsWith('\\', found - 1)) {
      index = found + marker.length;
      continue;
    }
    return found;
  }
  return -1;
}

function parseInline(textValue: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let buffer = '';
  const flush = (): void => {
    if (buffer !== '') {
      nodes.push(text(buffer));
      buffer = '';
    }
  };
  let index = 0;
  scan: while (index < textValue.length) {
    const char = textValue[index] ?? '';
    if (char === '\\' && index + 1 < textValue.length) {
      const next = textValue[index + 1] ?? '';
      if (ESCAPABLE.has(next)) {
        buffer += next;
        index += 2;
        continue;
      }
    }
    if (char === '\n') {
      flush();
      nodes.push({ type: 'lineBreak' });
      index += 1;
      continue;
    }
    if (char === '`') {
      let run = 1;
      while (textValue[index + run] === '`') run += 1;
      const marker = '`'.repeat(run);
      const close = findClosing(textValue, marker, index + run);
      if (close !== -1) {
        flush();
        nodes.push({ type: 'inlineCode', value: textValue.slice(index + run, close) });
        index = close + run;
        continue;
      }
    }
    for (const marker of ['**', '__', '~~']) {
      if (!textValue.startsWith(marker, index)) continue;
      const close = findClosing(textValue, marker, index + marker.length);
      if (close === -1) continue;
      flush();
      const children = parseInline(textValue.slice(index + marker.length, close));
      if (marker === '~~') nodes.push({ type: 'strikethrough', children });
      else nodes.push({ type: 'strong', children });
      index = close + marker.length;
      continue scan;
    }
    if (index < textValue.length && (textValue[index] === '*' || textValue[index] === '_')) {
      // 上面的 strong 循环没有消费时，才尝试单字符 emphasis。
      const before = nodes[nodes.length - 1];
      if (!(before?.type === 'text' && textValue[index] === '*')) {
        const marker = textValue[index] ?? '';
        const close = findClosing(textValue, marker, index + 1);
        if (close !== -1 && close > index + 1) {
          flush();
          nodes.push({ type: 'emphasis', children: parseInline(textValue.slice(index + 1, close)) });
          index = close + 1;
          continue scan;
        }
      }
    }
    if (char === '[') {
      const rest = textValue.slice(index);
      const match = /^\[([^\]]*)\]\(([^()\s]*)(?:\s+"[^"]*")?\)/.exec(rest);
      if (match) {
        flush();
        nodes.push({ type: 'link', href: match[2] ?? '', children: parseInline(match[1] ?? '') });
        index += match[0].length;
        continue;
      }
    }
    buffer += char;
    index += 1;
    // 避免 strong 循环消费后外层继续把同位置字符加进 buffer：循环内 break 后 index 已前进。
    if (SPECIALS.has(char) === false) continue;
  }
  flush();
  return nodes;
}

export interface ParsedMarkdown extends DocumentAst {
  sourceLines: number;
}

export function parseMarkdown(source: string): ParsedMarkdown {
  const lexed = lexMarkdown(source);
  let counter = 0;
  const nextId = (): string => {
    counter += 1;
    return `b${counter}`;
  };

  const makeParagraph = (rawText: string, range: SourceRange): ParagraphBlock => ({
    type: 'paragraph',
    id: nextId(),
    range,
    children: parseInline(rawText),
  });

  const makeList = (raw: Extract<RawBlock, { kind: 'list' }>): ListBlock => {
    const blockId = nextId();
    const items: ListItem[] = raw.items.map((item, itemIndex) => ({
      id: `${blockId}-i${itemIndex + 1}`,
      range: item.range,
      children: [makeParagraph(item.text, item.range)],
    }));
    return { type: 'list', id: blockId, range: raw.range, ordered: raw.ordered, start: raw.start, items };
  };

  const blocks: BlockNode[] = lexed.blocks.map((raw) => {
    switch (raw.kind) {
      case 'heading':
        return { type: 'heading', id: nextId(), range: raw.range, level: raw.level, children: parseInline(raw.text) };
      case 'paragraph':
        return makeParagraph(raw.text, raw.range);
      case 'code':
        return { type: 'codeBlock', id: nextId(), range: raw.range, lang: raw.lang, code: raw.code };
      case 'blockquote':
        return { type: 'blockquote', id: nextId(), range: raw.range, children: [makeParagraph(raw.text, raw.range)] };
      case 'list':
        return makeList(raw);
      case 'thematicBreak':
        return { type: 'thematicBreak', id: nextId(), range: raw.range };
    }
  });

  return { type: 'document', format: 'markdown', sourceLines: lexed.lineCount, blocks };
}

/** 供测试/未来 inline 同步定位使用：解析单个段落文本。 */
export function parseInlineMarkdown(textValue: string): InlineNode[] {
  return parseInline(textValue);
}
