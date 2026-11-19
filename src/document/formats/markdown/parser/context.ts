/**
 * block id 分配器：与既有实现保持同一序列（`b1`、`b2`…），list item 段落沿用
 * 「先分配块 id，再逐项分配」的顺序，保证既有 `data-block-id` 断言不回归。
 */
export interface BlockParseContext {
  nextId(): string;
}

export function createBlockIdAllocator(prefix = 'b'): () => string {
  let counter = 0;
  return () => {
    counter += 1;
    return `${prefix}${counter}`;
  };
}
