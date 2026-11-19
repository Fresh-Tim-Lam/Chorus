/**
 * delimiter 配对：同 marker 的栈式最近配对。
 *
 * 只回答「哪个开标记对应哪个闭标记」，不关心语义（strong/emphasis/strike 由调用方按 marker 决定）。
 * 未配对的开标记不出现在返回值中 → 调用方降级为 text（内容不丢）。
 */
import type { InlineToken } from '../../lexer/inline.js';

export function pairDelimiters(tokens: InlineToken[]): Map<number, number> {
  const pairs = new Map<number, number>();
  const stacks = new Map<string, number[]>();
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (!token || token.type !== 'delimiter') continue;
    const stack = stacks.get(token.marker) ?? [];
    const open = stack.pop();
    if (open === undefined) {
      stack.push(index);
    } else {
      pairs.set(open, index);
    }
    stacks.set(token.marker, stack);
  }
  return pairs;
}
