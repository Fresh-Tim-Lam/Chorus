/**
 * task-256：resolved 且未 landed 的用户拍板更正（append-only）。
 *
 * 只改 resolution.action/optionId/note 与 summary；保留 previousResolution、
 * revision+1、actor='user'、理由固定「用户更正拍板」、status/resolution 审计不变。
 * 白名单外字段由 amend-validation 拒绝；本模块负责 store 侧状态与乐观锁复核。
 */
import type {
  DecisionAmendField,
  DecisionAmendInput,
  DecisionRecordAmendable,
  DecisionResolutionAmendment,
} from '../../contracts/decision/amendment.js';
import type { DecisionRecord, DecisionResolution } from '../../contracts/decision/validation.js';
import type { DecisionMutation } from './decision-store.js';

export const AMEND_REASON = '用户更正拍板';

export interface DecisionAmendedMetric {
  ts: number;
  kind: 'decision.amended';
  decisionId: string;
  workspaceId?: string;
  previousRevision: number;
  revision: number;
  previousResolution: Pick<DecisionResolution, 'action' | 'optionId'>;
  newResolution: Pick<DecisionResolution, 'action' | 'optionId'>;
  reason: typeof AMEND_REASON;
  actor: 'user';
  requiresReexecution: true;
  eventDeliveryFailed?: boolean;
}

export interface AmendmentDeliveryFailureEvent {
  ts: number;
  kind: 'amendment.event-delivery-failed';
  decisionId: string;
  revision: number;
  detail: string;
}

export type DecisionAmendEvent = DecisionAmendedMetric | AmendmentDeliveryFailureEvent;

/** metrics 只含 id/revision/action 摘要；note/summary 正文不进日志。 */
export function buildDecisionAmendedMetric(previous: DecisionRecord, next: DecisionRecord, ts: number, workspaceId?: string): DecisionAmendedMetric {
  return {
    ts,
    kind: 'decision.amended',
    decisionId: next.id,
    ...(workspaceId === undefined ? {} : { workspaceId }),
    previousRevision: previous.revision,
    revision: next.revision,
    previousResolution: { action: previous.resolution?.action ?? 'approve', ...(previous.resolution?.optionId ? { optionId: previous.resolution.optionId } : {}) },
    newResolution: { action: next.resolution?.action ?? 'approve', ...(next.resolution?.optionId ? { optionId: next.resolution.optionId } : {}) },
    reason: AMEND_REASON,
    actor: 'user',
    requiresReexecution: true,
  };
}

function changedFields(current: DecisionRecordAmendable, input: DecisionAmendInput): DecisionAmendField[] {
  const before = current.resolution;
  const fields: DecisionAmendField[] = [];
  if (before?.action !== input.action) fields.push('action');
  if (normalize(before?.optionId) !== normalize(input.optionId)) fields.push('optionId');
  if (normalize(before?.note) !== normalize(input.note)) fields.push('note');
  if (normalize(current.summary) !== normalize(input.summary)) fields.push('summary');
  return fields;
}

function normalize(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

/** 纯记录构造：不写盘、不取锁；写入由 DecisionStore.amend 在锁内完成。 */
export function buildAmendRecord(current: DecisionRecordAmendable, input: DecisionAmendInput, now: number): DecisionMutation {
  if (current.status !== 'resolved') {
    return { ok: false, code: 'not-resolved', detail: `decision is ${current.status}; pending uses PATCH`, decision: current };
  }
  const state = current.executionState ?? 'not_landed';
  if (state === 'landed') return { ok: false, code: 'already-landed', detail: 'decision already landed; open a superseding decision', decision: current };
  if (state === 'in_progress') {
    // D-125 RA1：in_progress 允许更正，但必须带 confirm 凭证（UI 强二次确认另行提示返工风险）。
    if (input.confirm !== 'affects-execution') return { ok: false, code: 'confirmation-required', detail: 'in_progress amendment requires confirmation', decision: current };
  }
  if (input.expectedRevision !== current.revision) {
    return { ok: false, code: 'revision-conflict', detail: `revision conflict: expected ${input.expectedRevision}, current ${current.revision}`, decision: current };
  }
  const previousResolution = current.resolution;
  if (!previousResolution) return { ok: false, code: 'not-resolved', detail: 'resolved decision has no resolution', decision: current };
  if (input.action === 'choose' && current.kind !== 'choose') return { ok: false, code: 'invalid-action', detail: 'choose action requires kind=choose', decision: current };
  if (input.action === 'choose' && input.optionId === undefined) return { ok: false, code: 'option-required', detail: 'choose action requires optionId', decision: current };
  if (input.optionId !== undefined && !(current.options ?? []).some((option) => option.id === input.optionId)) {
    return { ok: false, code: 'option-not-found', detail: `option not found: ${input.optionId}`, decision: current };
  }
  if (input.confirm !== 'affects-execution') return { ok: false, code: 'confirmation-required', detail: "confirm must be 'affects-execution'", decision: current };
  const fields = changedFields(current, input);
  if (fields.length === 0) return { ok: false, code: 'invalid-amendment', detail: 'amendment does not change any allowed field', decision: current };
  const summaryChanged = fields.includes('summary');
  const nextSummary = input.summary ?? current.summary;
  const resolution: DecisionResolution = {
    action: input.action,
    ...(input.optionId === undefined ? {} : { optionId: input.optionId }),
    ...(input.note === undefined ? {} : { note: input.note }),
    actor: 'user',
    at: now,
    revision: current.revision + 1,
  };
  const amendment: DecisionResolutionAmendment = {
    actor: 'user',
    at: now,
    revision: current.revision + 1,
    reason: AMEND_REASON,
    previousResolution,
    ...(summaryChanged ? { previousSummary: current.summary } : {}),
    executionStateAtAmendment: state,
    confirm: 'affects-execution',
    fields,
  };
  const next: DecisionRecordAmendable = {
    ...current,
    summary: nextSummary,
    resolution,
    previousResolution,
    ...(summaryChanged ? { previousSummary: current.summary } : {}),
    amendment,
    revision: current.revision + 1,
    updatedAt: now,
  };
  return { ok: true, decision: next };
}
