/** D-114/D-140：证据 location 唯一校验口径。产品必须有 location；test 显式 legacy 标记才可无 location。 */
import type { DecisionEvidence, DecisionEvidenceLocator } from './protocol.js';

export type EvidenceValidation<T> = { ok: true; value: T } | { ok: false; detail: string };
type Category = 'product' | 'test';

const MAX_EVIDENCE = 10;
const MAX_LABEL = 120;
const MAX_EXCERPT = 1000;
const MAX_PATH = 500;
const MAX_LINE = 1_000_000;
const BLOCK_ID_RE = /^[A-Za-z0-9._:-]{1,120}$/;
const fail = <T>(detail: string): EvidenceValidation<T> => ({ ok: false, detail });
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const readString = (record: Record<string, unknown>, key: string, min: number, max: number): string | null => {
  const value = record[key];
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length >= min && trimmed.length <= max ? trimmed : null;
};
const readOptional = (record: Record<string, unknown>, key: string, max: number): string | undefined | null => {
  if (record[key] === undefined) return undefined;
  if (typeof record[key] !== 'string') return null;
  const trimmed = (record[key] as string).trim();
  return trimmed.length <= max ? trimmed : null;
};

function validateLocation(value: unknown, index: number): EvidenceValidation<DecisionEvidenceLocator | undefined> {
  if (value === undefined) return { ok: true, value: undefined };
  if (!isRecord(value)) return fail(`evidence[${index}].location must be an object`);
  const line = (raw: unknown) => (typeof raw === 'number' && Number.isInteger(raw) && raw >= 1 && raw <= MAX_LINE ? raw : null);
  const start = value.startLine === undefined ? undefined : line(value.startLine);
  const end = value.endLine === undefined ? undefined : line(value.endLine);
  if (value.startLine !== undefined && start === null) return fail(`evidence[${index}].location.startLine must be a positive integer`);
  if (value.endLine !== undefined && end === null) return fail(`evidence[${index}].location.endLine must be a positive integer`);
  if (end !== null && end !== undefined && start === null) return fail(`evidence[${index}].location.endLine requires startLine`);
  if (start !== null && end !== null && start !== undefined && end !== undefined && end < start) return fail(`evidence[${index}].location.endLine must be >= startLine`);
  let blockId: string | undefined;
  if (value.blockId !== undefined) {
    if (typeof value.blockId !== 'string' || !BLOCK_ID_RE.test(value.blockId)) return fail(`evidence[${index}].location.blockId must match ${BLOCK_ID_RE}`);
    blockId = value.blockId;
  }
  if (start === null || (start === undefined && blockId === undefined)) return fail(`evidence[${index}].location requires startLine or blockId`);
  return { ok: true, value: { ...(start === undefined ? {} : { startLine: start }), ...(end === undefined || end === null ? {} : { endLine: end }), ...(blockId ? { blockId } : {}) } };
}

export function validateEvidence(value: unknown, category: Category): EvidenceValidation<DecisionEvidence[]> {
  if (value === undefined) return { ok: true, value: [] };
  if (!Array.isArray(value) || value.length > MAX_EVIDENCE) return fail(`evidence must be an array of <=${MAX_EVIDENCE}`);
  const evidence: DecisionEvidence[] = [];
  for (const [index, item] of value.entries()) {
    if (!isRecord(item)) return fail(`evidence[${index}] must be an object`);
    const label = readString(item, 'label', 1, MAX_LABEL);
    if (label === null) return fail(`evidence[${index}].label must be 1..${MAX_LABEL} chars`);
    const path = readOptional(item, 'path', MAX_PATH);
    const excerpt = readOptional(item, 'excerpt', MAX_EXCERPT);
    if (path === null || excerpt === null) return fail(`evidence[${index}] path/excerpt too long`);
    if (item.legacyLocateByExcerpt !== undefined && item.legacyLocateByExcerpt !== true) return fail(`evidence[${index}].legacyLocateByExcerpt must be true when present`);
    const legacy = item.legacyLocateByExcerpt === true;
    if (path && (path.includes('#') || path.includes('\\'))) return fail(`evidence[${index}].path must not contain an anchor; use location`);
    if (path && (path.startsWith('/') || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(path) || path.split('/').includes('..'))) return fail(`evidence[${index}].path must be workspace-relative`);
    const location = validateLocation(item.location, index);
    if (!location.ok) return location;
    const hasLocation = location.value !== undefined;
    if (legacy && (category !== 'test' || !path || hasLocation)) return fail(`evidence[${index}].legacyLocateByExcerpt is only allowed for category=test evidence without location`);
    if (path && !hasLocation) {
      if (category === 'product') return fail(`evidence[${index}].location is required when path is set`);
      if (!legacy) return fail(`evidence[${index}].legacyLocateByExcerpt is required for test evidence without location`);
    }
    if (!path && hasLocation) return fail(`evidence[${index}].location requires path`);
    if (!path && legacy) return fail(`evidence[${index}].legacyLocateByExcerpt requires path`);
    evidence.push({ label, ...(path ? { path } : {}), ...(excerpt ? { excerpt } : {}), ...(hasLocation ? { location: location.value } : {}), ...(legacy ? { legacyLocateByExcerpt: true as const } : {}) });
  }
  return { ok: true, value: evidence };
}
