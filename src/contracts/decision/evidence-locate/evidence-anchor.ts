/** 证据定位锚点的唯一实现：path#L / #block ↔ location；旧 renderer 模块只做 re-export。 */

export const MAX_LINE = 1_000_000;
export const BLOCK_ID_RE = /^[A-Za-z0-9._:-]{1,120}$/;

export interface EvidenceLocation {
  startLine?: number;
  endLine?: number;
  blockId?: string;
}

export function isValidLine(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_LINE;
}

export function isBlockId(value: unknown): value is string {
  return typeof value === 'string' && BLOCK_ID_RE.test(value);
}

export function splitLegacyAnchor(rawPath: unknown): { path: string; location: (EvidenceLocation & { invalid?: string }) | null } {
  if (typeof rawPath !== 'string') return { path: '', location: null };
  const hashIndex = rawPath.indexOf('#');
  if (hashIndex < 0) return { path: rawPath.trim(), location: null };
  const path = rawPath.slice(0, hashIndex).trim();
  const fragment = rawPath.slice(hashIndex + 1).trim();
  return { path, location: parseFragment(fragment) };
}

function parseFragment(fragment: string): (EvidenceLocation & { invalid?: string }) | null {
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

export function normalizeEvidenceLocation(value: unknown): EvidenceLocation | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as EvidenceLocation;
  const startLine = isValidLine(candidate.startLine) ? candidate.startLine : undefined;
  const endRaw = isValidLine(candidate.endLine) ? candidate.endLine : undefined;
  const endLine = startLine !== undefined && endRaw !== undefined && endRaw >= startLine ? endRaw : undefined;
  const blockId = isBlockId(candidate.blockId) ? candidate.blockId : undefined;
  if (startLine === undefined && blockId === undefined) return null;
  return { ...(startLine === undefined ? {} : { startLine }), ...(endLine === undefined ? {} : { endLine }), ...(blockId === undefined ? {} : { blockId }) };
}

export function locateToken(path: unknown, location: unknown): string {
  const clean = typeof path === 'string' ? path : '';
  const normalized = normalizeEvidenceLocation(location);
  if (!normalized || !clean) return clean;
  if (normalized.blockId && normalized.startLine === undefined) return `${clean}#block:${normalized.blockId}`;
  const start = normalized.startLine;
  const end = normalized.endLine;
  return end === undefined || end === start ? `${clean}#L${start}` : `${clean}#L${start}-L${end}`;
}

export function lineBadge(location: unknown): string {
  const normalized = normalizeEvidenceLocation(location);
  if (!normalized || normalized.startLine === undefined) return '';
  const end = normalized.endLine;
  return end === undefined || end === normalized.startLine ? `L${normalized.startLine}` : `L${normalized.startLine}–L${end}`;
}

export function linePhrase(location: unknown): string {
  const normalized = normalizeEvidenceLocation(location);
  if (!normalized || normalized.startLine === undefined) return '';
  const end = normalized.endLine;
  return end === undefined || end === normalized.startLine ? `第${normalized.startLine}行` : `第${normalized.startLine}–${end}行`;
}
