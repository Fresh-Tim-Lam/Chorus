/**
 * 证据定位锚点：path + `#L12-L30` / `#L12` / `#block:<id>` ↔ `location{startLine,endLine,blockId}`，
 * 以及链接显示用的 token/badge/aria 文案。纯函数（无 DOM）；路径安全规则仍由 `normalizeEvidencePath` 唯一拥有。
 */
export const MAX_LINE = 1_000_000;
export const BLOCK_ID_RE = /^[A-Za-z0-9._:-]{1,120}$/;

export function isValidLine(value) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_LINE;
}

export function isBlockId(value) {
  return typeof value === 'string' && BLOCK_ID_RE.test(value);
}

/** 解析 legacy `path#L12-L30` / `path#L12` / `path#block:abc`；无 `#` 返回 null location。 */
export function splitLegacyAnchor(rawPath) {
  if (typeof rawPath !== 'string') return { path: '', location: null };
  const hashIndex = rawPath.indexOf('#');
  if (hashIndex < 0) return { path: rawPath.trim(), location: null };
  const path = rawPath.slice(0, hashIndex).trim();
  const fragment = rawPath.slice(hashIndex + 1).trim();
  return { path, location: parseFragment(fragment) };
}

function parseFragment(fragment) {
  if (!fragment) return null;
  const blockMatch = /^block:(.+)$/.exec(fragment);
  if (blockMatch) return isBlockId(blockMatch[1]) ? { blockId: blockMatch[1] } : { invalid: 'block-id' };
  const lineMatch = /^L(\d+)(?:-L?(\d+))?$/i.exec(fragment);
  if (!lineMatch) return { invalid: 'fragment' };
  const startLine = Number(lineMatch[1]);
  const endLine = lineMatch[2] === undefined ? undefined : Number(lineMatch[2]);
  if (!isValidLine(startLine)) return { invalid: 'line-range' };
  if (endLine !== undefined && (!isValidLine(endLine) || endLine < startLine)) return { invalid: 'line-range' };
  return { startLine, ...(endLine === undefined ? {} : { endLine }) };
}

/** 归一化并校验 location；非法部分整体丢弃（返回 null），绝不 clamp/伪造。 */
export function normalizeEvidenceLocation(value) {
  if (!value || typeof value !== 'object') return null;
  const startLine = isValidLine(value.startLine) ? value.startLine : undefined;
  const endRaw = isValidLine(value.endLine) ? value.endLine : undefined;
  const endLine = startLine !== undefined && endRaw !== undefined && endRaw >= startLine ? endRaw : undefined;
  const blockId = isBlockId(value.blockId) ? value.blockId : undefined;
  if (startLine === undefined && blockId === undefined) return null;
  return { ...(startLine === undefined ? {} : { startLine }), ...(endLine === undefined ? {} : { endLine }), ...(blockId === undefined ? {} : { blockId }) };
}

/** 人类可读 token：`path#L12-L30`（无 anchor 返回 path）。 */
export function locateToken(path, location) {
  const clean = typeof path === 'string' ? path : '';
  const normalized = normalizeEvidenceLocation(location);
  if (!normalized || !clean) return clean;
  if (normalized.blockId && normalized.startLine === undefined) return `${clean}#block:${normalized.blockId}`;
  const start = normalized.startLine;
  const end = normalized.endLine;
  return end === undefined || end === start ? `${clean}#L${start}` : `${clean}#L${start}-L${end}`;
}

/** 行号 badge 文案：`L12–L30` / `L12`；无 anchor 返回空串（不显示 badge）。 */
export function lineBadge(location) {
  const normalized = normalizeEvidenceLocation(location);
  if (!normalized || normalized.startLine === undefined) return '';
  const end = normalized.endLine;
  return end === undefined || end === normalized.startLine ? `L${normalized.startLine}` : `L${normalized.startLine}–L${end}`;
}

/** aria/tooltip 文案片段：`第12–30行`；无 anchor 返回空串。 */
export function linePhrase(location) {
  const normalized = normalizeEvidenceLocation(location);
  if (!normalized || normalized.startLine === undefined) return '';
  const end = normalized.endLine;
  return end === undefined || end === normalized.startLine ? `第${normalized.startLine}行` : `第${normalized.startLine}–${end}行`;
}

