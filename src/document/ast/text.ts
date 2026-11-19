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

/** raw 偏移 → value 偏移；落在转义对中间时归属已完成的 value 字符之后。 */
export function valueOffsetForRawOffset(raw: string, rawOffset: number): number {
  let value = 0;
  let i = 0;
  while (i < rawOffset && i < raw.length) {
    i += raw[i] === '\\' && isEscapable(raw[i + 1]) ? 2 : 1;
    value += 1;
  }
  return value;
}

/** value 偏移 → raw 偏移（value 偏移必须落在字符边界）。 */
export function rawOffsetForValueOffset(raw: string, valueOffset: number): number {
  let value = 0;
  let i = 0;
  while (value < valueOffset && i < raw.length) {
    i += raw[i] === '\\' && isEscapable(raw[i + 1]) ? 2 : 1;
    value += 1;
  }
  return i;
}
