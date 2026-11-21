/**
 * Pre-Read 摘要 append-only 存储（A2）：`.chorus/agents/pre-read/summaries/<protocol_id>/<version>.json`。
 *
 * - version 新文件；同版本不覆盖摘要正文/hash；approve/deprecate 只改状态/审批元数据；
 * - 每次写前重读并在 `.lock` 内串行；坏文件/ hash 不符 fail closed；
 * - S1–S5 待拍板，MVP 默认 owner 自批、不删历史版本、无认证（approved_by 仅审计）。
 */
import { createHash } from 'node:crypto';
import { closeSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeSync } from 'node:fs';
import path from 'node:path';
import { withBoardLock } from '../../tasks/board-lock.js';
import {
  PROTOCOL_SUMMARY_SCHEMA,
  type ProtocolSummaryArtifact,
  type SummaryFreshness,
  type SummaryFreshnessContext,
} from '../../contracts/pre-read/protocol.js';
import { evaluateSummaryFreshness, validateProtocolSummaryArtifact, validateProtocolSummaryRef } from '../../contracts/pre-read/validation.js';

export const SUMMARIES_RELATIVE = ['.chorus', 'agents', 'pre-read', 'summaries'] as const;
const LOCK_RELATIVE = ['.chorus', 'agents', 'pre-read', 'summaries.lock'] as const;

export type SummaryFailureCode = 'missing' | 'corrupt' | 'version-exists' | 'not-draft' | 'already-approved' | 'already-deprecated' | 'owner-only' | 'invalid-actor' | 'invalid-note' | 'no-approved';
const PROTOCOL_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
export function isSafeProtocolId(protocolId: unknown): protocolId is string { return typeof protocolId === 'string' && PROTOCOL_ID_PATTERN.test(protocolId); }

export interface SummaryStoreOptions {
  rootDir: string;
  now?: () => number;
  lockTimeoutMs?: number;
}

export interface SubmitSummaryInput {
  protocolId: string;
  protocolHash: string;
  summaryText: string;
  clauseRefs: string[];
  by: string;
}

export interface SummariesResult<T> {
  ok: true;
  value: T;
}
export interface SummariesFailure {
  ok: false;
  code: SummaryFailureCode;
  detail: string;
}
export type SummariesOperation<T> = SummariesResult<T> | SummariesFailure;

export interface VersionList {
  versions: ProtocolSummaryArtifact[];
  corrupt: string[];
}

export function sha256Bytes(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

export function summaryRefFor(protocolId: string, version: number): string {
  if (!isSafeProtocolId(protocolId) || !Number.isInteger(version) || version < 1) throw new Error('invalid protocol_id/version');
  return path.posix.join(...SUMMARIES_RELATIVE, protocolId, `${version}.json`);
}

function summaryDir(rootDir: string, protocolId: string): string {
  return path.join(path.resolve(rootDir), ...SUMMARIES_RELATIVE, protocolId);
}
function summaryFile(rootDir: string, protocolId: string, version: number): string {
  return path.join(summaryDir(rootDir, protocolId), `${version}.json`);
}
function lockFile(rootDir: string): string {
  return path.join(path.resolve(rootDir), ...LOCK_RELATIVE);
}

function atomicWrite(file: string, content: string, exclusive: boolean): void {
  mkdirSync(path.dirname(file), { recursive: true });
  if (exclusive) {
    const fd = openSync(file, 'wx');
    try { writeSync(fd, content); } finally { closeSync(fd); }
    return;
  }
  const temp = `${file}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const fd = openSync(temp, 'w');
  try { writeSync(fd, content); } finally { closeSync(fd); }
  renameSync(temp, file);
}

function versionFileExists(file: string): boolean {
  try {
    return statSync(file).isFile();
  } catch {
    return false;
  }
}

export class PreReadSummaryStore {
  readonly rootDir: string;
  readonly lockFile: string;
  private readonly now: () => number;
  private readonly lockTimeoutMs: number | undefined;

  constructor(options: SummaryStoreOptions) {
    this.rootDir = path.resolve(options.rootDir);
    this.lockFile = lockFile(this.rootDir);
    this.now = options.now ?? Date.now;
    this.lockTimeoutMs = options.lockTimeoutMs;
  }

  summaryPath(protocolId: string, version: number): string {
    if (!isSafeProtocolId(protocolId) || !Number.isInteger(version) || version < 1) throw new Error('invalid protocol_id/version');
    return summaryFile(this.rootDir, protocolId, version);
  }

  readVersion(protocolId: string, version: number): SummariesOperation<ProtocolSummaryArtifact> {
    if (!isSafeProtocolId(protocolId) || !Number.isInteger(version) || version < 1) return { ok: false, code: 'corrupt', detail: 'invalid protocol_id/version' };
    const file = summaryFile(this.rootDir, protocolId, version);
    let text: string;
    try {
      text = readFileSync(file, 'utf8');
    } catch (error) {
      return { ok: false, code: 'missing', detail: `summary v${version} unreadable: ${error instanceof Error ? error.message : String(error)}` };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      return { ok: false, code: 'corrupt', detail: `summary v${version} invalid JSON: ${error instanceof Error ? error.message : String(error)}` };
    }
    const validation = validateProtocolSummaryArtifact(parsed);
    if (!validation.ok) return { ok: false, code: 'corrupt', detail: validation.detail };
    const artifact = validation.value;
    if (artifact.protocol_id !== protocolId || artifact.summary_version !== version) {
      return { ok: false, code: 'corrupt', detail: 'artifact identity does not match path' };
    }
    if (artifact.summary_ref !== summaryRefFor(protocolId, version)) {
      return { ok: false, code: 'corrupt', detail: 'summary_ref does not match storage path' };
    }
    if (artifact.summary_hash !== sha256Bytes(artifact.summary_text)) {
      return { ok: false, code: 'corrupt', detail: 'summary_hash does not match summary_text' };
    }
    return { ok: true, value: artifact };
  }

  listVersions(protocolId: string): VersionList {
    if (!isSafeProtocolId(protocolId)) return { versions: [], corrupt: ['invalid protocol_id'] };
    let names: string[] = [];
    try {
      names = readdirSync(summaryDir(this.rootDir, protocolId)).filter((name) => /^\d+\.json$/.test(name));
    } catch {
      return { versions: [], corrupt: [] };
    }
    const versions: ProtocolSummaryArtifact[] = [];
    const corrupt: string[] = [];
    for (const name of names.sort((left, right) => Number.parseInt(left, 10) - Number.parseInt(right, 10))) {
      const version = Number.parseInt(name, 10);
      const result = this.readVersion(protocolId, version);
      if (result.ok) versions.push(result.value);
      else corrupt.push(name);
    }
    return { versions, corrupt };
  }

  listProtocols(): string[] {
    const root = path.join(this.rootDir, ...SUMMARIES_RELATIVE);
    try {
      return readdirSync(root).filter((name) => !name.startsWith('.') && statSync(path.join(root, name)).isDirectory()).sort();
    } catch {
      return [];
    }
  }

  /** 当前 approved = 最高 approved version；corrupt/无 approved 均不返回旧版本（fail closed）。 */
  currentApproved(protocolId: string): SummariesOperation<ProtocolSummaryArtifact> {
    if (!isSafeProtocolId(protocolId)) return { ok: false, code: 'corrupt', detail: 'invalid protocol_id' };
    const listed = this.listVersions(protocolId);
    if (listed.corrupt.length > 0) return { ok: false, code: 'corrupt', detail: `corrupt summary versions: ${listed.corrupt.join(',')}` };
    const approved = listed.versions.filter((artifact) => artifact.summary_status === 'approved').at(-1);
    if (!approved) return { ok: false, code: 'no-approved', detail: `no approved summary for ${protocolId}` };
    return { ok: true, value: approved };
  }

  submit(input: SubmitSummaryInput): SummariesOperation<ProtocolSummaryArtifact> {
    if (!isSafeProtocolId(input.protocolId)) return { ok: false, code: 'corrupt', detail: 'invalid protocol_id' };
    return withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, () => {
      const listed = this.listVersions(input.protocolId);
      if (listed.corrupt.length > 0) return { ok: false, code: 'corrupt', detail: `corrupt summary versions: ${listed.corrupt.join(',')}` };
      const version = (listed.versions.at(-1)?.summary_version ?? 0) + 1;
      if (versionFileExists(summaryFile(this.rootDir, input.protocolId, version))) {
        return { ok: false, code: 'version-exists', detail: `summary v${version} already exists` };
      }
      const at = this.now();
      const summaryText = input.summaryText.trim();
      const artifact = {
        schema: PROTOCOL_SUMMARY_SCHEMA,
        protocol_id: input.protocolId,
        protocol_hash: input.protocolHash.toLowerCase(),
        summary_ref: summaryRefFor(input.protocolId, version),
        summary_version: version,
        summary_hash: sha256Bytes(summaryText),
        summary_status: 'draft' as const,
        clause_refs: input.clauseRefs,
        summary_text: summaryText,
        submitted_by: input.by,
        created_at: at,
        updated_at: at,
      };
      const validation = validateProtocolSummaryArtifact(artifact);
      if (!validation.ok) return { ok: false, code: 'corrupt', detail: validation.detail };
      atomicWrite(summaryFile(this.rootDir, input.protocolId, version), `${JSON.stringify(validation.value, null, 2)}\n`, true);
      return { ok: true, value: validation.value };
    });
  }

  approve(protocolId: string, version: number, by: string, note?: string): SummariesOperation<ProtocolSummaryArtifact> {
    if (!isSafeProtocolId(protocolId) || !Number.isInteger(version) || version < 1) return { ok: false, code: 'corrupt', detail: 'invalid protocol_id/version' };
    if (note !== undefined && note.trim().length > 200) return { ok: false, code: 'invalid-note', detail: 'approval_note must be <=200 chars' };
    return withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, () => {
      const read = this.readVersion(protocolId, version);
      if (!read.ok) return read;
      const current = read.value;
      if (current.summary_status === 'approved') return { ok: false, code: 'already-approved', detail: `summary v${version} is already approved` };
      if (current.summary_status === 'deprecated') return { ok: false, code: 'already-deprecated', detail: `summary v${version} is deprecated` };
      if (typeof by !== 'string' || by.trim().length === 0) return { ok: false, code: 'invalid-actor', detail: 'approved_by is required' };
      if (by.trim() !== current.submitted_by) return { ok: false, code: 'owner-only', detail: 'only the summary owner can approve' };
      const at = this.now();
      const next: ProtocolSummaryArtifact = { ...current, summary_status: 'approved', approved_by: by.trim(), approved_at: at, ...(note?.trim() ? { approval_note: note.trim().slice(0, 200) } : {}), updated_at: at };
      const validation = validateProtocolSummaryArtifact(next);
      if (!validation.ok) return { ok: false, code: 'corrupt', detail: validation.detail };
      atomicWrite(summaryFile(this.rootDir, protocolId, version), `${JSON.stringify(validation.value, null, 2)}\n`, false);
      return { ok: true, value: validation.value };
    });
  }

  deprecate(protocolId: string, version: number, by?: string): SummariesOperation<ProtocolSummaryArtifact> {
    if (!isSafeProtocolId(protocolId) || !Number.isInteger(version) || version < 1) return { ok: false, code: 'corrupt', detail: 'invalid protocol_id/version' };
    return withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, () => {
      const read = this.readVersion(protocolId, version);
      if (!read.ok) return read;
      const current = read.value;
      if (current.summary_status === 'deprecated') return { ok: false, code: 'already-deprecated', detail: `summary v${version} is already deprecated` };
      if (by !== undefined && by.trim() !== current.submitted_by && by.trim() !== current.approved_by) {
        return { ok: false, code: 'owner-only', detail: 'only the summary owner can deprecate' };
      }
      const next: ProtocolSummaryArtifact = { ...current, summary_status: 'deprecated', updated_at: this.now() };
      atomicWrite(summaryFile(this.rootDir, protocolId, version), `${JSON.stringify(next, null, 2)}\n`, false);
      return { ok: true, value: next };
    });
  }

  /** 用当前 protocol hash / 最新 approved 版本检查 ref；fail closed。 */
  checkFreshness(protocolId: string, ref: unknown, context: Omit<SummaryFreshnessContext, 'artifact' | 'latest_approved_version'>): SummaryFreshness {
    if (!isSafeProtocolId(protocolId)) return { fresh: false, reason: 'invalid-ref', detail: 'invalid protocol_id' };
    const refValidation = validateProtocolSummaryRef(ref);
    if (!refValidation.ok) return { fresh: false, reason: 'invalid-ref', detail: refValidation.detail };
    if (refValidation.value.protocol_id !== protocolId) return { fresh: false, reason: 'invalid-ref', detail: 'ref protocol_id does not match store protocol' };
    const read = this.readVersion(protocolId, refValidation.value.summary_version);
    if (!read.ok) return { fresh: false, reason: 'missing-artifact', detail: read.detail };
    const approved = this.currentApproved(protocolId);
    const freshness: SummaryFreshnessContext = {
      ...context,
      artifact: { summary_hash: read.value.summary_hash, summary_status: read.value.summary_status, summary_version: read.value.summary_version },
      ...(approved.ok ? { latest_approved_version: approved.value.summary_version } : {}),
    };
    return evaluateSummaryFreshness(ref, freshness);
  }
}
