/**
 * 行内文本的转义/偏移换算（AST 语义层，供 parser 与 position 共用）。
 *
 * 约定：`TextInline.raw` 是源码原始切片，`TextInline.value` 是解码后文本；
 * 两者不等长时，差异**只**来自反斜杠转义（parser 的转义字符集见 `ESCAPABLE_CHARS`）。
 * 该约定让 position 能在不重新解析 Markdown 的前提下把 value 偏移 ↔ raw 偏移双向换算。
 */
export const ESCAPABLE_CHARS: ReadonlySet<string> = new Set([
  '\\', '`', '*', '_', '{', '}', '[', ']', '(', ')', '#', '+', '-', '.', '!', '|', '>', '~',
]);

export function isEscapable(char: string | undefined): boolean {
  return char !== undefined && ESCAPABLE_CHARS.has(char);
}

/** 原始切片 → 解码文本（仅反斜杠转义）。 */
export function unescapeTextRaw(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const char = raw[i];
    if (char === '\\' && isEscapable(raw[i + 1])) {
      out += raw[i + 1];
      i += 1;
    } else if (char !== undefined) {
      out += char;
    }
  }
  return out;
}

/**
 * raw 偏移 → value 偏移（用于 source→rendered）。
 *
 * 转义对 `\x` 在 value 中只占 1 个字符；落在 `\` 或 `x` 上时都归属该转义对对应的 value 字符
 * （偏移等于该字符的 value 索引），保证被转义字符的 source 位置能映射到它的 rendered 位置；
 * 落在转义对之后则归属其后一个 value 字符。`\` 与 `x` 的一对二自然歧义按此契约处理。
 */
export function valueOffsetForRawOffset(raw: string, rawOffset: number): number {
  let value = 0;
  let i = 0;
  while (i < rawOffset && i < raw.length) {
    if (raw[i] === '\\' && isEscapable(raw[i + 1])) {
      if (rawOffset === i || rawOffset === i + 1) return value;
      i += 2;
      value += 1;
    } else {
      i += 1;
      value += 1;
    }
  }
  return value;
}

/**
 * value 偏移 → raw 偏移（value 偏移必须落在字符边界）。
 *
 * 转义对 `\x`：value 字符对应两个 raw 位置；这里返回**被转义字符 `x` 本身**的 raw 偏移
 * （而不是反斜杠），使 rendered→source→rendered 与被转义字符的 source→rendered→source 都恒等；
 * 反斜杠本身由 `valueOffsetForRawOffset` 归到同一个 value 字符（一对二边界）。
 */
export function rawOffsetForValueOffset(raw: string, valueOffset: number): number {
  let value = 0;
  let i = 0;
  while (value < valueOffset && i < raw.length) {
    if (raw[i] === '\\' && isEscapable(raw[i + 1])) {
      i += 2;
      value += 1;
      continue;
    }
    i += 1;
    value += 1;
  }
  // 循环停在目标 value 字符的 raw 起点：若该字符由转义对表示，返回被转义字符本身的位置。
  if (i < raw.length && raw[i] === '\\' && isEscapable(raw[i + 1])) return i + 1;
  return i;
}
