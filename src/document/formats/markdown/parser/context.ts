/**
 * block 解析上下文：id 分配器 + 文档换行符风格（跨行 inline 的换行 raw/range 需要它）。
 */
import type { LineEnding } from '../../../ast/document.js';

export interface BlockParseContext {
  nextId(): string;
  lineEnding: LineEnding;
}

export function createBlockIdAllocator(prefix = 'b'): () => string {
  let counter = 0;
  return () => {
    counter += 1;
    return `${prefix}${counter}`;
  };
}
