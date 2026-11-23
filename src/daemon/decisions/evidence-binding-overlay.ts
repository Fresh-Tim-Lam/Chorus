/**
 * D-138：证据绑定 overlay（append-only 运行数据）。
 * 不改写 decisions.jsonl；读侧按 (workspaceId, decisionId, evidenceIndex, previousRefHash)
 * 用最新绑定覆盖 journal 中的旧 ref。
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { readJsonObjectTolerant } from '../../runtime/dispatch/jsonl.js';
import { withBoardLock } from '../../tasks/board-lock.js';
import type { DecisionEvidence, DecisionRecord } from '../../contracts/decision/validation.js';
import type { EvidenceRef, EvidenceResolveStatus } from '../../contracts/decision/evidence-binding.js';

export const EVIDENCE_BINDING_SCHEMA = 'chorus/evidence-binding/v1';
export const EVIDENCE_REVIEW_SCHEMA = 'chorus/evidence-review/v1';

export interface EvidenceBindingRecord {
  schema: typeof EVIDENCE_BINDING_SCHEMA;
  workspaceId: string;
  decisionId: string;
  evidenceIndex: number;
  path: string;
  previousRefHash: string;
  nextRefHash: string;
  status: EvidenceResolveStatus;
  fromLine: number | null;
  toLine: number | null;
  at: number;
  source: 'file-write' | 'cli' | 'watcher' | 'test';
  nextRef?: EvidenceRef;
  reason?: string;
  reviewRequired?: boolean;
  consumerIds?: string[];
}

export interface EvidenceReviewRecord {
  schema: typeof EVIDENCE_REVIEW_SCHEMA;
  workspaceId: string;
  decisionId: string;
  evidenceIndex: number;
  path: string;
  reviewedRefHashes: string[];
  actor: 'user';
  at: number;
  reason?: string;
}

export function evidenceBindingsFile(rootDir: string): string {
  return path.join(path.resolve(rootDir), '.chorus', 'evidence-bindings.jsonl');
}

export function evidenceBindingsLockFile(rootDir: string): string {
  return path.join(path.resolve(rootDir), '.chorus', 'evidence-bindings.lock');
}

export function workspaceIdForRoot(rootDir: string): string {
  const result = readJsonObjectTolerant(path.join(path.resolve(rootDir), '.chorus', 'workspace.json'));
  const id = typeof result.value?.id === 'string' && result.value.id.trim() !== '' ? result.value.id.trim() : '';
  return id || path.basename(path.resolve(rootDir)) || 'workspace';
}

export function refHash(ref: unknown): string {
  const normalized = ref && typeof ref === 'object' ? ref : {};
  return JSON.stringify(normalized);
}

function isRecord(value: unknown): value is EvidenceBindingRecord {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<EvidenceBindingRecord>;
  return item.schema === EVIDENCE_BINDING_SCHEMA
    && typeof item.workspaceId === 'string'
    && typeof item.decisionId === 'string'
    && Number.isInteger(item.evidenceIndex)
    && typeof item.previousRefHash === 'string';
}

function isReviewRecord(value: unknown): value is EvidenceReviewRecord {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<EvidenceReviewRecord>;
  return item.schema === EVIDENCE_REVIEW_SCHEMA
    && typeof item.workspaceId === 'string'
    && typeof item.decisionId === 'string'
    && Number.isInteger(item.evidenceIndex)
    && Array.isArray(item.reviewedRefHashes)
    && item.actor === 'user';
}

export function readEvidenceBindings(rootDir: string): { records: EvidenceBindingRecord[]; skipped: number; missing: boolean } {
  const file = evidenceBindingsFile(rootDir);
  if (!existsSync(file)) return { records: [], skipped: 0, missing: true };
  const records: EvidenceBindingRecord[] = [];
  let skipped = 0;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (line.trim() === '') continue;
    try {
      const value: unknown = JSON.parse(line);
      if (isRecord(value)) records.push(value);
      else skipped += 1;
    } catch {
      skipped += 1;
    }
  }
  return { records, skipped, missing: false };
}

export function appendEvidenceBinding(rootDir: string, record: EvidenceBindingRecord): void {
  const file = evidenceBindingsFile(rootDir);
  mkdirSync(path.dirname(file), { recursive: true });
  appendFileSync(file, `${JSON.stringify(record)}\n`);
}

export function readEvidenceReviews(rootDir: string): EvidenceReviewRecord[] {
  const file = evidenceBindingsFile(rootDir);
  if (!existsSync(file)) return [];
  const records: EvidenceReviewRecord[] = [];
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (line.trim() === '') continue;
    try {
      const value: unknown = JSON.parse(line);
      if (isReviewRecord(value)) records.push(value);
    } catch { /* skip: shared overlay file may contain other record shapes */ }
  }
  return records;
}

export function appendEvidenceReview(rootDir: string, record: EvidenceReviewRecord): void {
  const file = evidenceBindingsFile(rootDir);
  mkdirSync(path.dirname(file), { recursive: true });
  appendFileSync(file, `${JSON.stringify(record)}\n`);
}

export interface EvidenceReviewAckInput {
  workspaceId: string;
  decisionId: string;
  evidenceIndices: number[];
  reviewedRefHashes: string[];
  reason?: string;
  now?: () => number;
  lockTimeoutMs?: number;
}

export interface EvidenceReviewAckResult {
  ok: true;
  workspaceId: string;
  decisionId: string;
  evidenceIndices: number[];
  reviewedRefHashes: string[];
  at: number;
  records: number;
}

/** D-139：用户显式“我已重审”；append-only，不改 journal、不改 resolution/status。 */
export function ackEvidenceReview(rootDir: string, input: EvidenceReviewAckInput): EvidenceReviewAckResult {
  const workspaceId = String(input.workspaceId ?? '').trim();
  const decisionId = String(input.decisionId ?? '').trim();
  const indices = Array.isArray(input.evidenceIndices) ? [...new Set(input.evidenceIndices.filter((value) => Number.isInteger(value) && value >= 0))] : [];
  const hashes = Array.isArray(input.reviewedRefHashes) ? [...new Set(input.reviewedRefHashes.filter((value) => typeof value === 'string' && value !== ''))] : [];
  if (!workspaceId || !decisionId || indices.length === 0 || hashes.length === 0) {
    throw new Error('invalid evidence review ack');
  }
  const at = (input.now ?? Date.now)();
  return withBoardLock({ path: evidenceBindingsLockFile(rootDir), timeoutMs: input.lockTimeoutMs }, () => {
    for (const evidenceIndex of indices) {
      appendEvidenceReview(rootDir, {
        schema: EVIDENCE_REVIEW_SCHEMA,
        workspaceId,
        decisionId,
        evidenceIndex,
        path: '',
        reviewedRefHashes: hashes,
        actor: 'user',
        at,
        ...(typeof input.reason === 'string' && input.reason.trim() !== '' ? { reason: input.reason.trim().slice(0, 500) } : {}),
      });
    }
    return { ok: true, workspaceId, decisionId, evidenceIndices: indices, reviewedRefHashes: hashes, at, records: indices.length };
  });
}

export function latestBindingMap(records: EvidenceBindingRecord[]): Map<string, EvidenceBindingRecord> {
  const map = new Map<string, EvidenceBindingRecord>();
  for (const record of records) {
    map.set(`${record.workspaceId}|${record.decisionId}|${record.evidenceIndex}|${record.previousRefHash}`, record);
  }
  return map;
}

/** 用最新 overlay 覆盖 journal 证据；不修改输入对象，不写盘。 */
export function withEvidenceBindings(record: DecisionRecord, workspaceId: string, latest: Map<string, EvidenceBindingRecord>): DecisionRecord {
  if (!Array.isArray(record.evidence) || record.evidence.length === 0) return record;
  let changed = false;
  const evidence = record.evidence.map((item, index) => {
    const binding = latest.get(`${workspaceId}|${record.id}|${index}|${refHash(item)}`);
    if (!binding?.nextRef) return item;
    changed = true;
    const next = { ...item, ...binding.nextRef } as DecisionEvidence;
    return next;
  });
  return changed ? { ...record, evidence } : record;
}

/** D-139：根据最新 binding + ack 派生决策重审状态；不改输入/不写盘。 */
export function withEvidenceReviewState(record: DecisionRecord, workspaceId: string, bindingRecords: EvidenceBindingRecord[], reviewRecords: EvidenceReviewRecord[]): DecisionRecord {
  if (!Array.isArray(record.evidence) || record.evidence.length === 0) return record;
  const affected: NonNullable<DecisionRecord['evidenceReview']>['affected'] = [];
  let latestAt = 0;
  for (let index = 0; index < record.evidence.length; index += 1) {
    const binding = bindingRecords
      .filter((item) => item.workspaceId === workspaceId && item.decisionId === record.id && item.evidenceIndex === index)
      .sort((a, b) => a.at - b.at)
      .at(-1);
    if (!binding?.reviewRequired || !['rebound', 'stale', 'unbound'].includes(binding.status)) continue;
    const ack = reviewRecords
      .filter((item) => item.workspaceId === workspaceId && item.decisionId === record.id && item.evidenceIndex === index)
      .sort((a, b) => a.at - b.at)
      .at(-1);
    if (ack && ack.at >= binding.at && ack.reviewedRefHashes.includes(binding.nextRefHash)) continue;
    affected.push({
      index,
      path: binding.path,
      status: binding.status,
      fromLine: binding.fromLine,
      toLine: binding.toLine,
      refHash: binding.nextRefHash,
      ...(binding.reason ? { reason: binding.reason } : {}),
    });
    latestAt = Math.max(latestAt, binding.at);
  }
  if (affected.length === 0) return record;
  return { ...record, evidenceReviewState: 're-review', evidenceReview: { affected, at: latestAt } };
}
