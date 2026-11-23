/** 决策 journal 的纯 I/O 助手（从 decision-store.ts 拆出，保持棘轮基线只减不增）。 */
import path from 'node:path';
import { DECISION_SCHEMA, type DecisionRecord } from '../../contracts/decision/validation.js';

export const DECISIONS_RELATIVE = ['.chorus', 'decisions.jsonl'] as const;
export const LOCK_RELATIVE = ['.chorus', 'decisions.lock'] as const;

export function decisionsFile(rootDir: string): string {
  return path.join(path.resolve(rootDir), ...DECISIONS_RELATIVE);
}

export function decisionsLockFile(rootDir: string): string {
  return path.join(path.resolve(rootDir), ...LOCK_RELATIVE);
}

export function isDecisionRecord(value: unknown): value is DecisionRecord {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return record.schema === DECISION_SCHEMA
    && typeof record.id === 'string'
    && typeof record.idempotencyKey === 'string'
    && typeof record.title === 'string'
    && typeof record.summary === 'string'
    && typeof record.kind === 'string'
    && typeof record.blocking === 'boolean'
    && typeof record.revision === 'number'
    && typeof record.createdAt === 'number'
    && typeof record.updatedAt === 'number'
    && (record.status === 'pending' || record.status === 'resolved' || record.status === 'cancelled' || record.status === 'expired');
}

export function nextDecisionId(records: DecisionRecord[]): string {
  let max = 0;
  for (const record of records) {
    const match = /^D-(\d+)$/.exec(record.id);
    if (match?.[1]) max = Math.max(max, Number.parseInt(match[1], 10));
  }
  return `D-${String(max + 1).padStart(4, '0')}`;
}
