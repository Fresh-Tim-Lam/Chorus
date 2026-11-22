/**
 * Memoria vendor B2 — 数学占位保护
 * 上游：Memoria markdown-preview.js 的 protectDisplayBlocks/protectMath/protectInlineMath/findInlineMathClose
 * commit：bcb5df957e6ca63ad938e12de4647d165dc12680；原 sha256 见 UPSTREAM.md
 * 原行范围：51-184、2467-2535
 * 许可：AGPL-3.0（LICENSE-MEMORIA-AGPL.txt）
 * 修改：TS 化；B2 仅保留基础块级/行内公式保护与恢复，删除 MathJax 自动重试。
 */
export interface MathBlock {
  kind: 'block' | 'inline';
  tex: string;
}
export interface ProtectedMath {
  markdown: string;
  blocks: MathBlock[];
}

const INLINE_START = '\uE000MI';
const INLINE_END = '\uE001';
const BLOCK_PREFIX = 'MEMORIA_MATH_BLOCK_';
const LITERAL_DOLLAR = '\uE002LITERAL_DOLLAR\uE003';

/** 把 $$...$$、\[...\]、\(...\)、$...$ 换成占位符；fenced code 内不处理。 */
export function protectMath(body: string): ProtectedMath {
  const blocks: MathBlock[] = [];
  const lines = String(body ?? '').replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inFence = false;
  let inIndented = false;
  let inComment = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    if (inComment) { out.push(line); if (line.includes('-->')) inComment = false; continue; }
    if (line.includes('<!--')) { out.push(line); if (!line.includes('-->')) inComment = true; continue; }
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }
    if (inFence) { out.push(line); continue; }
    if (inIndented && line.trim() === '') { out.push(line); continue; }
    inIndented = false;
    if (/^( {4}|\t)/.test(line) && (i === 0 || (lines[i - 1] ?? '').trim() === '')) {
      inIndented = true;
      out.push(line);
      continue;
    }
    if (line.trim() === '$$') {
      let j = i + 1;
      while (j < lines.length && lines[j]?.trim() !== '$$') j += 1;
      if (j < lines.length) {
        const index = blocks.push({ kind: 'block', tex: sanitizeBlockTex(lines.slice(i + 1, j).join('\n')) }) - 1;
        out.push(`${BLOCK_PREFIX}${index}`);
        for (let k = i + 1; k <= j; k += 1) out.push('');
        i = j;
        continue;
      }
    }
    out.push(protectLine(line, blocks));
  }
  return { markdown: out.join('\n'), blocks };
}

/** 把普通文本中的转义美元保护为不可被 Markdown 吞掉的占位符；恢复为 \$ 交给 MathJax processEscapes。 */
function protectEscapedDollars(text: string): string {
  let out = '';
  for (let index = 0; index < text.length;) {
    if (text[index] !== '\\') { out += text[index]; index += 1; continue; }
    let end = index;
    while (text[end] === '\\') end += 1;
    const count = end - index;
    if (text[end] === '$' && count % 2 === 1) {
      out += `${'\\'.repeat(count - 1)}${LITERAL_DOLLAR}`;
      index = end + 1;
    } else {
      out += text.slice(index, end);
      index = end;
    }
  }
  return out;
}

function isEscaped(text: string, index: number): boolean {
  let count = 0;
  for (let cursor = index - 1; cursor >= 0 && text[cursor] === '\\'; cursor -= 1) count += 1;
  return count % 2 === 1;
}

function findClose(text: string, start: number, token: string): number {
  for (let index = start; index <= text.length - token.length; index += 1) {
    if (text.startsWith(token, index) && !isEscaped(text, index)) return index;
  }
  return -1;
}

/** 裸 $...$/$$...$$ 扫描：转义优先（奇数反斜杠），code span 已先保护。 */
function scanDollarMath(text: string, blocks: MathBlock[]): string {
  let out = '';
  let index = 0;
  while (index < text.length) {
    if (text[index] !== '$' || isEscaped(text, index)) { out += text[index]; index += 1; continue; }
    const doubled = text[index + 1] === '$';
    const token = doubled ? '$$' : '$';
    const end = findClose(text, index + token.length, token);
    if (end < 0) { out += text[index]; index += 1; continue; }
    const body = text.slice(index + token.length, end);
    if (!body || (doubled && body.includes('$'))) { out += text[index]; index += 1; continue; }
    out += doubled ? stashBlock(blocks, body) : stashInline(blocks, body);
    index = end + token.length;
  }
  return out;
}

function protectCodeSpan(part: string, blocks: MathBlock[]): string {
  const inner = part.slice(1, -1).trim();
  const doubled = inner.startsWith('$$');
  if (!inner || (!doubled && !inner.startsWith('$'))) return part;
  const token = doubled ? '$$' : '$';
  if (!inner.endsWith(token) || inner.length <= token.length * 2) return part;
  const body = inner.slice(token.length, -token.length);
  for (let index = 0; index < body.length; index += 1) {
    if (body[index] === '$' && !isEscaped(body, index)) return part;
  }
  return doubled ? stashBlock(blocks, body) : stashInline(blocks, body);
}

function protectLine(line: string, blocks: MathBlock[]): string {
  return line.split(/(`[^`]*`)/).map((part) => {
    if (part.startsWith('`') && part.endsWith('`')) return protectCodeSpan(part, blocks);
    let text = protectEscapedDollars(part);
    text = text.replace(/\\\[([\s\S]+?)\\\]/g, (_, tex: string) => stashBlock(blocks, tex));
    text = text.replace(/\\\(([\s\S]+?)\\\)/g, (_, tex: string) => stashInline(blocks, tex));
    return scanDollarMath(text, blocks);
  }).join('');
}

/** 源文档偶有 \[ ... $x$ ... \] 的嵌套定界符/CJK 文本；清理后再交给 MathJax，避免整块静默不渲染。 */
function sanitizeBlockTex(tex: string): string {
  if (!tex.includes('$')) return tex;
  let text = tex.replace(/(?<!\\)\$([^$\n]+?)\$/g, (_match: string, inner: string) => inner);
  text = text.replace(/[\u4e00-\u9fff][\u4e00-\u9fff \t，。、；：（）“”‘’《》]*/g, (run: string) => `\\text{${run.trimEnd()}}`);
  return text.replace(/\\tag\s+\{/g, '\\tag{');
}

function stashBlock(blocks: MathBlock[], tex: string): string {
  const index = blocks.push({ kind: 'block', tex: sanitizeBlockTex(tex) }) - 1;
  return `${BLOCK_PREFIX}${index}`;
}
function stashInline(blocks: MathBlock[], tex: string): string {
  const index = blocks.push({ kind: 'inline', tex }) - 1;
  return `${INLINE_START}${index}${INLINE_END}`;
}

/** 将占位符还原为 MathJax 可处理的 \(...\)/\[...\] 包裹。 */
export function restoreMath(html: string, blocks: readonly MathBlock[]): string {
  let out = String(html);
  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index]!;
    const escaped = escapeMath(block.tex.trim());
    const token = block.kind === 'block' ? `${BLOCK_PREFIX}${index}` : `${INLINE_START}${index}${INLINE_END}`;
    const replacement = block.kind === 'block'
      ? `<div class="math math-display" data-math-kind="block">\\[${escaped}\\]</div>`
      : `<span class="math math-inline" data-math-kind="inline">\\(${escaped}\\)</span>`;
    if (block.kind === 'block') {
      const wrapped = new RegExp(`<p([^>]*)>\\s*${token}\\s*</p>`, 'g');
      out = out.replace(wrapped, (_match: string, attrs: string) => replacement.replace('<div ', `<div${attrs} `));
    }
    out = out.split(token).join(replacement);
  }
  return out.split(LITERAL_DOLLAR).join('\\$');
}

function escapeMath(tex: string): string {
  return tex.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
