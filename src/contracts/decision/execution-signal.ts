/**
 * D-144：决策落地信号的显式契约。
 * 只允许显式 decisionRefs；不按标题、正文或模糊文本猜测决策。
 */
import type { ExecutionEvidenceRef } from './amendment.js';

export const EXECUTION_SIGNAL_KINDS = ['task.completed', 'acceptance.approved', 'lead-mark'] as const;
export type DecisionExecutionSignalKind = (typeof EXECUTION_SIGNAL_KINDS)[number];
export type ExecutionAmendState = 'not_landed' | 'in_progress' | 'landed';

export interface DecisionExecutionSignalInput {
  signalId: string;
  kind: DecisionExecutionSignalKind;
  ref: string;
  decisionRefs: string[];
  workspaceId?: string;
  at?: number;
  state?: ExecutionAmendState;
  changedBy?: string;
  note?: string;
  evidence?: ExecutionEvidenceRef[];
  taskRefs?: string[];
}

const DECISION_REF_RE = /^D-\d+$/;

export function normalizeDecisionRefs(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const ref = item.trim();
    if (!DECISION_REF_RE.test(ref) || out.includes(ref)) continue;
    out.push(ref);
  }
  return out;
}

export function validateExecutionSignalInput(value: unknown, now = Date.now()): { ok: true; value: DecisionExecutionSignalInput } | { ok: false; detail: string } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return { ok: false, detail: 'execution signal must be an object' };
  const raw = value as Record<string, unknown>;
  if (typeof raw.signalId !== 'string' || raw.signalId.trim() === '') return { ok: false, detail: 'signalId is required' };
  if (typeof raw.kind !== 'string' || !(EXECUTION_SIGNAL_KINDS as readonly string[]).includes(raw.kind)) return { ok: false, detail: 'execution signal kind invalid' };
  if (typeof raw.ref !== 'string' || raw.ref.trim() === '') return { ok: false, detail: 'execution signal ref is required' };
  const decisionRefs = normalizeDecisionRefs(raw.decisionRefs);
  if (decisionRefs.length === 0) return { ok: false, detail: 'explicit decisionRefs are required' };
  if (raw.workspaceId !== undefined && (typeof raw.workspaceId !== 'string' || raw.workspaceId.trim() === '')) return { ok: false, detail: 'workspaceId must be a non-empty string' };
  const at = raw.at === undefined ? now : raw.at;
  if (typeof at !== 'number' || !Number.isFinite(at)) return { ok: false, detail: 'at must be epoch ms' };
  if (raw.state !== undefined && !['not_landed', 'in_progress', 'landed'].includes(String(raw.state))) return { ok: false, detail: 'state invalid' };
  if (raw.changedBy !== undefined && typeof raw.changedBy !== 'string') return { ok: false, detail: 'changedBy must be string' };
  if (raw.note !== undefined && typeof raw.note !== 'string') return { ok: false, detail: 'note must be string' };
  if (raw.evidence !== undefined && !Array.isArray(raw.evidence)) return { ok: false, detail: 'evidence must be an array' };
  if (raw.taskRefs !== undefined && (!Array.isArray(raw.taskRefs) || raw.taskRefs.some((item) => typeof item !== 'string'))) return { ok: false, detail: 'taskRefs must be string[]' };
  return {
    ok: true,
    value: {
      signalId: raw.signalId.trim(),
      kind: raw.kind as DecisionExecutionSignalKind,
      ref: raw.ref.trim(),
      decisionRefs,
      ...(typeof raw.workspaceId === 'string' ? { workspaceId: raw.workspaceId.trim() } : {}),
      at,
      ...(raw.state === undefined ? {} : { state: raw.state as ExecutionAmendState }),
      ...(typeof raw.changedBy === 'string' ? { changedBy: raw.changedBy } : {}),
      ...(typeof raw.note === 'string' ? { note: raw.note } : {}),
      ...(Array.isArray(raw.evidence) ? { evidence: raw.evidence as ExecutionEvidenceRef[] } : {}),
      ...(Array.isArray(raw.taskRefs) ? { taskRefs: raw.taskRefs as string[] } : {}),
    },
  };
}
