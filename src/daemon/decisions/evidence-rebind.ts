/**
 * D-138：证据文件变更后的程序化重绑传播。
 * 逐条 resolve；rebound 追加 overlay，stale/unbound 追加状态记录；不改写 decisions.jsonl。
 */
import { EventEmitter } from 'node:events';
import path from 'node:path';
import type { DecisionEvidence } from '../../contracts/decision/validation.js';
import type { EvidenceRef, EvidenceResolveStatus } from '../../contracts/decision/evidence-binding.js';
import { EVIDENCE_REBOUND_CHANNEL, EVIDENCE_REVIEW_REQUIRED_CHANNEL } from '../../contracts/decision/evidence-channels.js';
import { sha256HexSync } from '../../contracts/decision/evidence-locate/evidence-primitives.js';
import { resolveEvidenceBindingTarget } from '../../contracts/decision/evidence-locate/evidence-resolve.js';
import { withBoardLock } from '../../tasks/board-lock.js';
import { DecisionStore } from './decision-store.js';
import {
  appendEvidenceBinding,
  EVIDENCE_BINDING_SCHEMA,
  evidenceBindingsLockFile,
  refHash,
  workspaceIdForRoot,
  type EvidenceBindingRecord,
} from './evidence-binding-overlay.js';

export interface EvidenceReboundPayload {
  workspaceId: string;
  path: string;
  rebound: string[];
  stale: string[];
  unbound: string[];
  decisionIds: string[];
  skipped: number;
  source: string;
  reviewRequired: boolean;
  consumerIds: string[];
}

export interface EvidenceReviewRequiredPayload extends EvidenceReboundPayload {
  at: number;
}

export interface RebindOptions {
  rootDir: string;
  path: string;
  newContent: string;
  workspaceId?: string;
  source?: EvidenceBindingRecord['source'];
  now?: () => number;
  lockTimeoutMs?: number;
  blockLines?: Record<string, number>;
}

export interface RebindSummary extends EvidenceReboundPayload {
  at: number;
  records: number;
}

const emitter = new EventEmitter();
emitter.setMaxListeners(32);

export function onEvidenceRebound(listener: (payload: EvidenceReboundPayload) => void): () => void {
  emitter.on(EVIDENCE_REBOUND_CHANNEL, listener);
  return () => emitter.off(EVIDENCE_REBOUND_CHANNEL, listener);
}

export function emitEvidenceRebound(payload: EvidenceReboundPayload): void {
  emitter.emit(EVIDENCE_REBOUND_CHANNEL, payload);
  const emitterProcess = process as unknown as { emit?: (event: string, ...args: unknown[]) => boolean };
  if (typeof emitterProcess.emit === 'function') emitterProcess.emit(EVIDENCE_REBOUND_CHANNEL, payload);
}

export function onEvidenceReviewRequired(listener: (payload: EvidenceReviewRequiredPayload) => void): () => void {
  emitter.on(EVIDENCE_REVIEW_REQUIRED_CHANNEL, listener);
  return () => emitter.off(EVIDENCE_REVIEW_REQUIRED_CHANNEL, listener);
}

export function emitEvidenceReviewRequired(payload: EvidenceReviewRequiredPayload): void {
  emitter.emit(EVIDENCE_REVIEW_REQUIRED_CHANNEL, payload);
  const emitterProcess = process as unknown as { emit?: (event: string, ...args: unknown[]) => boolean };
  if (typeof emitterProcess.emit === 'function') emitterProcess.emit(EVIDENCE_REVIEW_REQUIRED_CHANNEL, payload);
}

const cleanPath = (value: string) => path.posix.normalize(String(value ?? '').replace(/\\/g, '/'));

function blockLinesFromContent(content: string): Record<string, number> {
  const lines: Record<string, number> = {};
  const pattern = /data-chorus-block-id="([^"]+)"|data-src-start-line="(\d+)"/g;
  const matches = [...content.matchAll(pattern)];
  for (let i = 0; i < matches.length; i += 1) {
    const block = matches[i]?.[1];
    if (!block) continue;
    for (let j = i + 1; j < Math.min(i + 6, matches.length); j += 1) {
      const start = matches[j]?.[2];
      if (start) {
        lines[block] = Number(start);
        break;
      }
    }
  }
  return lines;
}

/** 扫描工作区所有决策中引用该文件的证据并传播重绑。 */
export function rebindEvidenceRefsForFile(options: RebindOptions): RebindSummary {
  const rootDir = path.resolve(options.rootDir);
  const workspaceId = options.workspaceId ?? workspaceIdForRoot(rootDir);
  const now = options.now ?? Date.now;
  const at = now();
  const targetPath = cleanPath(options.path);
  const fileSha256 = sha256HexSync(options.newContent);
  return withBoardLock({ path: evidenceBindingsLockFile(rootDir), timeoutMs: options.lockTimeoutMs }, () => {
    const store = new DecisionStore({ rootDir, now, lockTimeoutMs: options.lockTimeoutMs });
    const decisions = store.read().decisions;
    const blockLines = options.blockLines ?? blockLinesFromContent(options.newContent);
    const payload: EvidenceReboundPayload = { workspaceId, path: targetPath, rebound: [], stale: [], unbound: [], decisionIds: [], skipped: 0, source: options.source ?? 'test', reviewRequired: false, consumerIds: [] };
    let records = 0;
    for (const decision of decisions) {
      for (const [index, raw] of (decision.evidence ?? []).entries()) {
        const ref = raw as EvidenceRef;
        if (cleanPath(ref?.path ?? '') !== targetPath) continue;
        const resolved = resolveEvidenceBindingTarget(ref, options.newContent, { blockLines, excerptMatcher: 'line' });
        if (resolved.status === 'legacy' || resolved.status === 'exact') {
          payload.skipped += 1;
          continue;
        }
        const currentBinding = ref.binding;
        const nextLocation = (resolved.location ?? ref.location ?? { startLine: resolved.toLine ?? 1 }) as EvidenceRef['location'];
        const nextRef = (resolved.status === 'rebound'
          ? { ...ref, location: nextLocation, binding: { path: currentBinding?.path ?? ref.path ?? targetPath, location: nextLocation, fileSha256, excerptHash: currentBinding?.excerptHash ?? '', status: 'rebound', fromLine: resolved.fromLine, toLine: resolved.toLine, message: resolved.message, reboundAt: at } }
          : { ...ref, unbound: true, unboundReason: `${resolved.status}:${resolved.message}` }) as EvidenceRef;
        const record: EvidenceBindingRecord = {
          schema: EVIDENCE_BINDING_SCHEMA,
          workspaceId,
          decisionId: decision.id,
          evidenceIndex: index,
          path: targetPath,
          previousRefHash: refHash(ref),
          nextRefHash: refHash(nextRef),
          status: resolved.status as EvidenceResolveStatus,
          fromLine: resolved.fromLine,
          toLine: resolved.toLine,
          at,
          source: options.source ?? 'test',
          nextRef,
          reason: resolved.message,
          reviewRequired: true,
          consumerIds: [decision.id],
        };
        appendEvidenceBinding(rootDir, record);
        records += 1;
        if (resolved.status === 'rebound') payload.rebound.push(decision.id);
        else if (resolved.status === 'stale') payload.stale.push(decision.id);
        else payload.unbound.push(decision.id);
      }
    }
    payload.decisionIds = [...new Set([...payload.rebound, ...payload.stale, ...payload.unbound])];
    payload.consumerIds = payload.decisionIds;
    payload.reviewRequired = payload.decisionIds.length > 0;
    if (payload.decisionIds.length > 0) {
      emitEvidenceRebound(payload);
      emitEvidenceReviewRequired({ ...payload, at });
    }
    return { ...payload, at, records };
  });
}
