/**
 * 决策持久存储（S3-3d）：append-only `.chorus/decisions.jsonl`，锁内追加、last-write-wins 读取。
 *
 * - create 以 idempotencyKey 幂等（同 key 返回已有）；
 * - resolve/cancel 只能把 pending → resolved/cancelled，revision+1；agent 不能 resolve 由 HTTP 层强制；
 * - expiresAt 到期的记录在读取时展示为 expired（不自动拍板、不自动执行 defaultAction）；
 * - 重启/新 store 实例从文件恢复 pending 与历史；坏行跳过不白屏。
 */
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { withBoardLock } from '../../tasks/board-lock.js';
import { buildUpdateRecord } from './decision-update.js';
import {
  DECISION_SCHEMA,
  type DecisionCancelInput,
  type DecisionInput,
  type DecisionRecord,
  type DecisionResolveInput,
  type DecisionStatus,
  type DecisionUpdateInput,
} from '../../contracts/decision/validation.js';

export const DECISIONS_RELATIVE = ['.chorus', 'decisions.jsonl'] as const;
const LOCK_RELATIVE = ['.chorus', 'decisions.lock'] as const;

export interface DecisionStoreOptions {
  rootDir: string;
  now?: () => number;
  lockTimeoutMs?: number;
}

export interface DecisionListOptions {
  status?: DecisionStatus;
  limit?: number;
}

export interface DecisionCreateResult {
  decision: DecisionRecord;
  idempotent: boolean;
}

export type DecisionFailureCode = 'not-found' | 'not-pending' | 'expired' | 'invalid-action' | 'option-required' | 'option-not-found' | 'revision-conflict' | 'invalid-options' | 'invalid-update';

export interface DecisionMutationSuccess {
  ok: true;
  decision: DecisionRecord;
}

export interface DecisionMutationFailure {
  ok: false;
  code: DecisionFailureCode;
  detail: string;
  decision?: DecisionRecord;
}

export type DecisionMutation = DecisionMutationSuccess | DecisionMutationFailure;

export interface DecisionReadResult {
  decisions: DecisionRecord[];
  skippedLines: number;
  missing: boolean;
}

function decisionsFile(rootDir: string): string {
  return path.join(path.resolve(rootDir), ...DECISIONS_RELATIVE);
}

function decisionsLockFile(rootDir: string): string {
  return path.join(path.resolve(rootDir), ...LOCK_RELATIVE);
}

function isDecisionRecord(value: unknown): value is DecisionRecord {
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

function nextDecisionId(records: DecisionRecord[]): string {
  let max = 0;
  for (const record of records) {
    const match = /^D-(\d+)$/.exec(record.id);
    if (match?.[1]) max = Math.max(max, Number.parseInt(match[1], 10));
  }
  return `D-${String(max + 1).padStart(4, '0')}`;
}

export class DecisionStore {
  readonly rootDir: string;
  readonly decisionsFile: string;
  readonly lockFile: string;

  private readonly now: () => number;
  private readonly lockTimeoutMs: number | undefined;

  constructor(options: DecisionStoreOptions) {
    this.rootDir = path.resolve(options.rootDir);
    this.decisionsFile = decisionsFile(this.rootDir);
    this.lockFile = decisionsLockFile(this.rootDir);
    this.now = options.now ?? Date.now;
    this.lockTimeoutMs = options.lockTimeoutMs;
  }

  /** 读取全部最新快照，status=expired 按 expiresAt 计算（不写盘、不自动拍板）。 */
  read(): DecisionReadResult {
    let text: string;
    try {
      text = readFileSync(this.decisionsFile, 'utf8');
    } catch {
      return { decisions: [], skippedLines: 0, missing: true };
    }
    const latest = new Map<string, DecisionRecord>();
    let skippedLines = 0;
    for (const line of text.split(/\r?\n/)) {
      if (line.trim() === '') continue;
      try {
        const value: unknown = JSON.parse(line);
        if (!isDecisionRecord(value)) {
          skippedLines += 1;
          continue;
        }
        latest.set(value.id, value);
      } catch {
        skippedLines += 1;
      }
    }
    const now = this.now();
    const decisions = [...latest.values()].map((record) => this.effective(record, now));
    return { decisions, skippedLines, missing: false };
  }

  list(options: DecisionListOptions = {}): DecisionRecord[] {
    const limit = Math.max(1, Math.min(200, options.limit ?? 100));
    const decisions = this.read().decisions.filter((record) => options.status === undefined || record.status === options.status);
    const rank: Record<DecisionStatus, number> = { pending: 0, expired: 1, resolved: 2, cancelled: 3 };
    decisions.sort((left, right) => rank[left.status] - rank[right.status] || right.updatedAt - left.updatedAt);
    return decisions.slice(0, limit);
  }

  get(id: string): DecisionRecord | undefined {
    return this.read().decisions.find((record) => record.id === id);
  }

  /** 同 idempotencyKey 返回已有；并发创建由 withBoardLock 串行化。 */
  create(input: DecisionInput): DecisionCreateResult {
    return withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, () => {
      const records = this.read().decisions;
      const existing = records.find((record) => record.idempotencyKey === input.idempotencyKey);
      if (existing) return { decision: existing, idempotent: true };
      const now = this.now();
      const record: DecisionRecord = {
        ...input,
        schema: DECISION_SCHEMA,
        id: nextDecisionId(records),
        revision: 1,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      this.append(record);
      return { decision: record, idempotent: false };
    });
  }

  /** 用户 resolve：pending → resolved（revision+1）；已 resolved/cancelled/expired 返回失败。 */
  resolve(id: string, input: DecisionResolveInput, actor: 'user' = 'user'): DecisionMutation {
    return withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, () => {
      const current = this.read().decisions.find((record) => record.id === id);
      if (!current) return { ok: false, code: 'not-found', detail: `decision not found: ${id}` };
      if (current.status !== 'pending') return { ok: false, code: current.status === 'expired' ? 'expired' : 'not-pending', detail: `decision is ${current.status}`, decision: current };
      if (input.action === 'choose' && current.kind !== 'choose') return { ok: false, code: 'invalid-action', detail: 'choose action requires kind=choose', decision: current };
      if (input.action === 'choose' && input.optionId === undefined) return { ok: false, code: 'option-required', detail: 'choose action requires optionId', decision: current };
      const optionIds = new Set((current.options ?? []).map((option) => option.id));
      if (input.optionId !== undefined && !optionIds.has(input.optionId)) {
        return { ok: false, code: 'option-not-found', detail: `option not found: ${input.optionId}`, decision: current };
      }
      const now = this.now();
      const record: DecisionRecord = {
        ...current,
        revision: current.revision + 1,
        status: 'resolved',
        updatedAt: now,
        resolution: { action: input.action, ...(input.optionId === undefined ? {} : { optionId: input.optionId }), ...(input.note === undefined ? {} : { note: input.note }), actor, at: now, revision: current.revision + 1 },
      };
      this.append(record);
      return { ok: true, decision: record };
    });
  }

  /**
   * ???? pending ??:append ? revision + lastEdit;???/?????? code,??????
   */
  update(id: string, input: DecisionUpdateInput): DecisionMutation {
    const run = withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, (): DecisionMutation => {
      const current = this.read().decisions.find((record) => record.id === id);
      if (!current) return { ok: false, code: 'not-found', detail: 'decision not found: ' + id };
      const result = buildUpdateRecord(current, input, this.now());
      if (!result.ok) return result;
      this.append(result.decision);
      return { ok: true, decision: result.decision };
    });
    return run ?? { ok: false, code: 'invalid-update', detail: 'lock unavailable' };
  }

  /** agent 取消自己的 pending；记录原因与 actor。 */
  cancel(id: string, input: DecisionCancelInput): DecisionMutation {
    return withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, () => {
      const current = this.read().decisions.find((record) => record.id === id);
      if (!current) return { ok: false, code: 'not-found', detail: `decision not found: ${id}` };
      if (current.status !== 'pending') return { ok: false, code: current.status === 'expired' ? 'expired' : 'not-pending', detail: `decision is ${current.status}`, decision: current };
      const now = this.now();
      const record: DecisionRecord = {
        ...current,
        revision: current.revision + 1,
        status: 'cancelled',
        updatedAt: now,
        cancellation: { reason: input.reason, actor: input.actor ?? 'agent', at: now, revision: current.revision + 1 },
      };
      this.append(record);
      return { ok: true, decision: record };
    });
  }

  private effective(record: DecisionRecord, now: number): DecisionRecord {
    if (record.status === 'pending' && typeof record.expiresAt === 'number' && record.expiresAt <= now) {
      return { ...record, status: 'expired' };
    }
    return record;
  }

  private append(record: DecisionRecord): void {
    mkdirSync(path.dirname(this.decisionsFile), { recursive: true });
    appendFileSync(this.decisionsFile, `${JSON.stringify(record)}\n`);
  }
}
