/** 源码行 ↔ 预览 block 的纯坐标换算：1-based 行、end-start+1 分母。 */
export const clamp01 = (value) => Math.max(0, Math.min(1, Number(value) || 0));

export function blockFraction(line, start, end) {
  return clamp01((Number(line) - Number(start)) / (Number(end) - Number(start) + 1));
}

export function lineFromBlockFraction(start, end, fraction) {
  const begin = Number(start) || 1;
  const finish = Math.max(begin, Number(end) || begin);
  return begin + Math.min(finish - begin, Math.floor(clamp01(fraction) * (finish - begin + 1)));
}

export function lineToBlock(blocks, line) {
  if (!blocks.length) return null;
  const value = Math.max(1, Number(line) || 1);
  for (const block of blocks) if (value >= block.start && value <= block.end) return { ...block, fraction: blockFraction(value, block.start, block.end) };
  const nearest = blocks.reduce((best, block) => (Math.abs(block.start - value) < Math.abs(best.start - value) ? block : best), blocks[0]);
  return { ...nearest, fraction: 0 };
}

export function blockToLine(blocks, blockId, fraction = 0) {
  const block = blocks.find((item) => item.id === blockId) ?? blocks[0];
  if (!block) return 1;
  return lineFromBlockFraction(block.start, block.end, fraction);
}
