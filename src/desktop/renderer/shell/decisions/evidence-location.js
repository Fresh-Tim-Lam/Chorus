/**
 * evidence-location 兼容入口：实现已收敛到 contracts/decision/evidence-anchor.ts。
 * 保留全部导出名，调用方无需改动。
 */
export {
  MAX_LINE,
  BLOCK_ID_RE,
  isValidLine,
  isBlockId,
  splitLegacyAnchor,
  normalizeEvidenceLocation,
  locateToken,
  lineBadge,
  linePhrase,
} from '../../../../contracts/decision/evidence-locate/evidence-anchor.ts';
