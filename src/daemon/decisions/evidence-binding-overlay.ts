/**
 * D-138：证据绑定 overlay（append-only 运行数据）。
 * 不改写 decisions.jsonl；读侧按 (workspaceId, decisionId, evidenceIndex, previousRefHash)
 * 用最新绑定覆盖 journal 中的旧 ref。
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { readJsonObjectTolerant } from '../../runtime/dispatch/jsonl.js';
import type { DecisionEvidence, DecisionRecord } from '../../contracts/decision/validation.js';
import type { EvidenceRef, EvidenceResolveStatus } from '../../contracts/decision/evidence-binding.js';

export const EVIDENCE_BINDING_SCHEMA = 'chorus/evidence-binding/v1';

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
