/** ProtocolSummaryRef / 摘要工件纯校验与 stale 判定（无文件/网络副作用）。 */
import {
  PROTOCOL_SUMMARY_STATUSES,
  PROTOCOL_SUMMARY_SCHEMA,
  type ProtocolSummaryArtifact,
  type ProtocolSummaryRef,
  type SummaryFreshness,
  type SummaryFreshnessContext,
} from './protocol.js';

export type SummaryValidation<T> = { ok: true; value: T } | { ok: false; detail: string };

export const SUMMARY_LIMITS = {
  protocolId: 128,
  hash: 64,
  summaryRef: 500,
  clauseRefs: 20,
  clauseRef: 200,
  approvedBy: 200,
  approvalNote: 200,
  summaryText: 8000,
  submittedBy: 200,
  version: 1_000_000_000,
} as const;

function fail<T>(detail: string): SummaryValidation<T> {
  return { ok: false, detail };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(record: Record<string, unknown>, key: string, min: number, max: number): string | null {
  const value = record[key];
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length >= min && trimmed.length <= max ? trimmed : null;
}

function readOptionalString(record: Record<string, unknown>, key: string, max: number): string | undefined | null {
  if (record[key] === undefined) return undefined;
  if (typeof record[key] !== 'string') return null;
  const trimmed = (record[key] as string).trim();
  return trimmed.length <= max ? trimmed : null;
}

/** 拒绝 key/secret 形态内容；不把自由文本误当结构化安全边界。 */
export function containsSensitiveData(value: unknown): boolean {
  const text = JSON.stringify(value ?? '');
  return /sk-[A-Za-z0-9_-]{8,}/.test(text)
    || /DEEPSEEK_API_KEY/i.test(text)
    || /Authorization\s*:\s*Bearer/i.test(text)
    || /(?:^|["'\s:])(?:password|passwd|secret|api[_-]?key)\s*[:=]/i.test(text)
    || /Bearer\s+[A-Za-z0-9._-]{12,}/i.test(text);
}

function isSha256(value: string): boolean {
  return /^[a-f0-9]{64}$/i.test(value);
}

function isSafeRelativeRef(value: string): boolean {
  if (value.length === 0 || value.length > SUMMARY_LIMITS.summaryRef) return false;
  if (value.startsWith('/') || value.includes('\\') || value.includes('\0')) return false;
  if (/^[A-Za-z]:/.test(value)) return false;
  return !value.split('/').some((segment) => segment === '' || segment === '.' || segment === '..');
}

function readClauseRefs(value: unknown): SummaryValidation<string[]> {
  if (!Array.isArray(value) || value.length === 0 || value.length > SUMMARY_LIMITS.clauseRefs) {
    return fail(`clause_refs must be an array of 1..${SUMMARY_LIMITS.clauseRefs}`);
  }
  const refs: string[] = [];
  for (const [index, item] of value.entries()) {
    if (typeof item !== 'string') return fail(`clause_refs[${index}] must be a string`);
    const ref = item.trim();
    if (ref.length === 0 || ref.length > SUMMARY_LIMITS.clauseRef) return fail(`clause_refs[${index}] must be 1..${SUMMARY_LIMITS.clauseRef} chars`);
    refs.push(ref);
  }
  return { ok: true, value: refs };
}

function readApproval(record: Record<string, unknown>, status: ProtocolSummaryRef['summary_status']): SummaryValidation<Pick<ProtocolSummaryRef, 'approved_by' | 'approved_at' | 'approval_note'>> {
  const approvedBy = readOptionalString(record, 'approved_by', SUMMARY_LIMITS.approvedBy);
  const approvalNote = readOptionalString(record, 'approval_note', SUMMARY_LIMITS.approvalNote);
  if (approvedBy === null || approvalNote === null) return fail('approved_by/approval_note too long');
  let approvedAt: number | undefined;
  if (record.approved_at !== undefined) {
    if (typeof record.approved_at !== 'number' || !Number.isFinite(record.approved_at) || record.approved_at <= 0) return fail('approved_at must be a positive epoch ms number');
    approvedAt = record.approved_at;
  }
  if (status === 'approved' && (!approvedBy || approvedAt === undefined)) return fail('approved summary requires approved_by and approved_at');
  return { ok: true, value: { ...(approvedBy ? { approved_by: approvedBy } : {}), ...(approvedAt === undefined ? {} : { approved_at: approvedAt }), ...(approvalNote ? { approval_note: approvalNote } : {}) } };
}

export function validateProtocolSummaryRef(value: unknown): SummaryValidation<ProtocolSummaryRef> {
  if (!isRecord(value)) return fail('summary ref must be an object');
  if (containsSensitiveData(value)) return fail('summary ref contains key/secret-like content');
  const protocolId = readString(value, 'protocol_id', 1, SUMMARY_LIMITS.protocolId);
  if (protocolId === null || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(protocolId)) return fail(`protocol_id must match [A-Za-z0-9][A-Za-z0-9._-]{0,${SUMMARY_LIMITS.protocolId - 1}}`);
  const protocolHash = readString(value, 'protocol_hash', SUMMARY_LIMITS.hash, SUMMARY_LIMITS.hash);
  if (protocolHash === null || !isSha256(protocolHash)) return fail('protocol_hash must be 64 hex chars');
  const summaryRef = readString(value, 'summary_ref', 1, SUMMARY_LIMITS.summaryRef);
  if (summaryRef === null || !isSafeRelativeRef(summaryRef)) return fail('summary_ref must be a safe relative path/ID');
  if (typeof value.summary_version !== 'number' || !Number.isInteger(value.summary_version) || value.summary_version < 1 || value.summary_version > SUMMARY_LIMITS.version) return fail('summary_version must be an integer >= 1');
  const summaryHash = readString(value, 'summary_hash', SUMMARY_LIMITS.hash, SUMMARY_LIMITS.hash);
  if (summaryHash === null || !isSha256(summaryHash)) return fail('summary_hash must be 64 hex chars');
  const status = value.summary_status;
  if (typeof status !== 'string' || !(PROTOCOL_SUMMARY_STATUSES as readonly string[]).includes(status)) return fail(`summary_status must be one of ${PROTOCOL_SUMMARY_STATUSES.join('/')}`);
  const clauseRefs = readClauseRefs(value.clause_refs);
  if (!clauseRefs.ok) return clauseRefs;
  const approval = readApproval(value, status as ProtocolSummaryRef['summary_status']);
  if (!approval.ok) return approval;
  return {
    ok: true,
    value: {
      protocol_id: protocolId,
      protocol_hash: protocolHash.toLowerCase(),
      summary_ref: summaryRef,
      summary_version: value.summary_version,
      summary_hash: summaryHash.toLowerCase(),
      summary_status: status as ProtocolSummaryRef['summary_status'],
      clause_refs: clauseRefs.value,
      ...approval.value,
    },
  };
}

export function validateProtocolSummaryArtifact(value: unknown): SummaryValidation<ProtocolSummaryArtifact> {
  if (!isRecord(value)) return fail('summary artifact must be an object');
  if (value.schema !== PROTOCOL_SUMMARY_SCHEMA) return fail(`schema must be ${PROTOCOL_SUMMARY_SCHEMA}`);
  const refValidation = validateProtocolSummaryRef(value);
  if (!refValidation.ok) return refValidation;
  if (containsSensitiveData(value)) return fail('summary artifact contains key/secret-like content');
  const summaryText = readString(value, 'summary_text', 1, SUMMARY_LIMITS.summaryText);
  if (summaryText === null) return fail(`summary_text must be 1..${SUMMARY_LIMITS.summaryText} chars`);
  const submittedBy = readString(value, 'submitted_by', 1, SUMMARY_LIMITS.submittedBy);
  if (submittedBy === null) return fail(`submitted_by must be 1..${SUMMARY_LIMITS.submittedBy} chars`);
  const createdAt = value.created_at;
  const updatedAt = value.updated_at;
  if (typeof createdAt !== 'number' || !Number.isFinite(createdAt) || createdAt <= 0) return fail('created_at must be a positive epoch ms number');
  if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt < createdAt) return fail('updated_at must be >= created_at');
  return { ok: true, value: { ...refValidation.value, schema: PROTOCOL_SUMMARY_SCHEMA, summary_text: summaryText, submitted_by: submittedBy, created_at: createdAt, updated_at: updatedAt } };
}

export function evaluateSummaryFreshness(ref: unknown, context: SummaryFreshnessContext): SummaryFreshness {
  const validation = validateProtocolSummaryRef(ref);
  if (!validation.ok) return { fresh: false, reason: 'invalid-ref', detail: validation.detail };
  const value = validation.value;
  if (!isSha256(context.current_protocol_hash)) return { fresh: false, reason: 'protocol-hash-mismatch', detail: 'current protocol hash is invalid' };
  if (!context.artifact) return { fresh: false, reason: 'missing-artifact', detail: 'summary artifact is missing' };
  if (value.protocol_hash !== context.current_protocol_hash.toLowerCase()) {
    return { fresh: false, reason: 'protocol-hash-mismatch', detail: 'protocol_hash does not match current protocol source' };
  }
  if (value.summary_hash !== context.artifact.summary_hash.toLowerCase()) {
    return { fresh: false, reason: 'summary-hash-mismatch', detail: 'summary_hash does not match artifact bytes' };
  }
  if (value.summary_version !== context.artifact.summary_version) {
    return { fresh: false, reason: 'summary-version-mismatch', detail: 'summary_version does not match artifact version' };
  }
  if (value.summary_status !== 'approved' || context.artifact.summary_status !== 'approved') {
    return { fresh: false, reason: 'status-not-approved', detail: `summary_status is ${value.summary_status}` };
  }
  if (context.latest_approved_version !== undefined && value.summary_version < context.latest_approved_version) {
    return { fresh: false, reason: 'superseded', detail: `summary v${value.summary_version} superseded by v${context.latest_approved_version}` };
  }
  const configured = context.configured;
  if (configured?.protocol_hash !== undefined && configured.protocol_hash.toLowerCase() !== value.protocol_hash) {
    return { fresh: false, reason: 'configured-protocol-hash-mismatch', detail: 'configured protocol_hash differs' };
  }
  if (configured?.summary_version !== undefined && configured.summary_version !== value.summary_version) {
    return { fresh: false, reason: 'configured-summary-version-mismatch', detail: 'configured summary_version differs' };
  }
  if (configured?.summary_hash !== undefined && configured.summary_hash.toLowerCase() !== value.summary_hash) {
    return { fresh: false, reason: 'configured-summary-hash-mismatch', detail: 'configured summary_hash differs' };
  }
  return { fresh: true };
}
