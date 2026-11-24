/**
 * D-144: apply explicit execution signals to decision landing state.
 * Signals never alter resolution/status and never claim team re-execution.
 */
import type { DecisionRecordAmendable } from '../../contracts/decision/amendment.js';
import type { DecisionExecutionSignalInput } from '../../contracts/decision/execution-signal.js';
import { validateExecutionSignalInput } from '../../contracts/decision/execution-signal.js';
import { applyExecutionSignal, validateExecutionEvidenceRef, type ExecutionSignal } from './decision-execution.js';
import { workspaceIdForRoot } from './evidence-binding-overlay.js';
import { DecisionStore } from './decision-store.js';
import {
  appendExecutionSignalRecord,
  readExecutionSignalIds,
  type ExecutionSignalRecord,
} from './execution-signal-journal.js';

export interface ExecutionSignalMutation {
  ok: boolean;
  changed: boolean;
  duplicate: boolean;
  code?: string;
  detail?: string;
  decision?: DecisionRecordAmendable;
}

function failure(rootDir: string, base: ExecutionSignalRecord, code: string, detail: string): ExecutionSignalMutation {
  appendExecutionSignalRecord(rootDir, { ...base, status: 'failed', code, detail });
  return { ok: false, changed: false, duplicate: false, code, detail };
}

export function applyDecisionExecutionSignal(
  rootDir: string,
  decisionId: string,
  input: unknown,
  now = Date.now(),
): ExecutionSignalMutation {
  const validated = validateExecutionSignalInput(input, now);
  if (!validated.ok) {
    return {
      ok: false, changed: false, duplicate: false, code: 'invalid-signal', detail: validated.detail,
    };
  }
  const signalInput = validated.value;
  const at = signalInput.at ?? now;
  const workspaceId = workspaceIdForRoot(rootDir);
  const base: ExecutionSignalRecord = {
    schema: 'chorus/decision-execution-signal/v1',
    signalId: signalInput.signalId,
    decisionId,
    kind: signalInput.kind,
    ref: signalInput.ref,
    ...(signalInput.workspaceId === undefined ? {} : { workspaceId: signalInput.workspaceId }),
    at,
    status: 'failed',
  };
  if (signalInput.workspaceId !== undefined && signalInput.workspaceId !== workspaceId) {
    return failure(rootDir, base, 'cross-workspace', `signal workspace ${signalInput.workspaceId} != ${workspaceId}`);
  }
  if (!signalInput.decisionRefs.includes(decisionId)) {
    return failure(rootDir, base, 'missing-decision-ref', `decisionRefs do not include ${decisionId}`);
  }
  if (readExecutionSignalIds(rootDir).has(signalInput.signalId)) {
    return { ok: true, changed: false, duplicate: true, code: 'duplicate-signal', detail: 'signal already applied' };
  }
  const store = new DecisionStore({ rootDir, now: () => at });
  const current = store.get(decisionId);
  if (!current) return failure(rootDir, base, 'not-found', `unknown decision ${decisionId}`);
  if (current.status !== 'resolved') return failure(rootDir, base, 'not-resolved', 'only resolved decisions can advance execution');

  let signal: ExecutionSignal;
  if (signalInput.kind === 'lead-mark') {
    const evidence = signalInput.evidence ?? [{ kind: 'lead-mark' as const, ref: signalInput.ref, workspaceId, at }];
    for (const ref of evidence) {
      const checked = validateExecutionEvidenceRef(ref);
      if (!checked.ok) return failure(rootDir, base, 'invalid-evidence', checked.detail);
    }
    signal = {
      kind: 'human-override',
      state: signalInput.state ?? 'landed',
      changedBy: signalInput.changedBy ?? 'lead',
      note: signalInput.note ?? `lead-mark ${signalInput.ref}`,
      evidence,
    };
  } else {
    signal = {
      kind: 'execution-evidence',
      evidence: [{ kind: signalInput.kind, ref: signalInput.ref, workspaceId, at }],
      taskRefs: signalInput.taskRefs ?? [signalInput.ref],
    };
  }
  const applied = applyExecutionSignal(current, signal, at);
  if (!applied.ok) return failure(rootDir, base, applied.code, applied.detail);
  if (!applied.changed) {
    appendExecutionSignalRecord(rootDir, {
      ...base,
      status: 'skipped',
      previousState: current.executionState,
      nextState: applied.decision.executionState,
      code: 'no-advance',
      detail: 'signal did not change execution state',
    });
    return { ok: true, changed: false, duplicate: false, code: 'no-advance', detail: 'signal did not change execution state', decision: applied.decision };
  }
  const next: DecisionRecordAmendable = {
    ...applied.decision,
    revision: current.revision + 1,
    updatedAt: at,
  };
  const committed = store.commitExecutionRecord(next, current.revision);
  if (!committed.ok) return failure(rootDir, base, committed.code, committed.detail);
  appendExecutionSignalRecord(rootDir, {
    ...base,
    status: 'applied',
    previousState: current.executionState,
    nextState: next.executionState,
  });
  return { ok: true, changed: true, duplicate: false, decision: next };
}
