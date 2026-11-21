/**
 * 块生成旧入口：实际逻辑在 `source-gen/reading.ts`；保留 generateBlock / canonicalFenceFor / GenerateContext。
 */
import type { BlockNode } from '../../../ast/types.js';
import { canonicalFenceFor as canonicalFence, generateBlock as generateReadingBlock, type GenerateContext as ReadingContext } from './reading.js';

export type GenerateContext = ReadingContext;

export function generateBlock(block: BlockNode, ctx: GenerateContext): string {
  return generateReadingBlock(block, ctx);
}

export function canonicalFenceFor(code: string): string {
  return canonicalFence(code);
}
