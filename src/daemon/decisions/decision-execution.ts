/**
 * task-256：决策落地状态（executionState）读取派生与信号推进（纯逻辑）。
 *
 * - 权威顺序：human-override > execution-evidence > task-signal > resolve-default > legacy-default；
 * - landed 为终态：低优先级信号不覆盖、不因 task 重开自动降级（D-125 RA2 需人工回滚）；
 * - 带 path 的落地证据必须有 location（D-114），裸 path 拒绝；
 * - 读取层为旧记录派生 not_landed + legacy-default，不写回 journal。
 */
import type {
  DecisionExecution,
  DecisionExecutionSource,
  DecisionExecutionStateValue,
  DecisionRecordAmendable,
  ExecutionEvidenceRef,
} from '../../contracts/decision/amendment.js';
import type { DecisionRecord } from '../../contracts/decision/validation.js';

const SOURCE_RANK: Record<DecisionExecutionSource, number> = {
  'human-override': 4,
  'execution-evidence': 3,
  'task-signal': 2,
  'resolve-default': 1,
  'legacy-default': 0,
};

const BLOCK_ID_RE = /^[A-Za-z0-9._:-]{1,120}$/;
const MAX_LINE = 1_000_000;

export type ExecutionSignal =
  | { kind: 'task-signal'; taskId: string; workspaceId?: string; decisionRefs?: string[] }
  | { kind: 'execution-evidence'; evidence: ExecutionEvidenceRef[]; taskRefs?: string[] }
  | { kind: 'human-override'; state: DecisionExecutionStateValue; changedBy: string; note: string; evidence?: ExecutionEvidenceRef[] };

export type ExecutionApplyResult =
  | { ok: true; decision: DecisionRecordAmendable; changed: boolean }
  | { ok: false; code: string; detail: string };

/** 旧记录读取派生：缺 executionState 时补 not_landed + legacy-default；不写盘。 */
export function withDerivedExecution(record: DecisionRecordAmendable, now = record.updatedAt): DecisionRecordAmendable {
  if (record.executionState !== undefined) return record;
  const state: DecisionExecutionStateValue = record.execution?.state ?? 'not_landed';
  return {
    ...record,
    executionState: state,
    execution: record.execution ?? { state: 'not_landed', source: 'legacy-default', changedAt: now },
  };
}

/** D-114 同形校验：path 必须配 location；行号正整数、endLine>=startLine、blockId 合法。 */
export function validateExecutionEvidenceRef(ref: unknown): { ok: true; value: ExecutionEvidenceRef } | { ok: false; detail: string } {
  if (typeof ref !== 'object' || ref === null || Array.isArray(ref)) return { ok: false, detail: 'execution evidence must be an object' };
  const value = ref as Record<string, unknown>;
  if (typeof value.kind !== 'string' || !['task.completed', 'acceptance.approved', 'lead-mark', 'user-mark', 'manual'].includes(value.kind)) {
    return { ok: false, detail: 'execution evidence kind invalid' };
  }
  if (typeof value.ref !== 'string' || value.ref.trim() === '') return { ok: false, detail: 'execution evidence ref required' };
  if (typeof value.at !== 'number' || !Number.isFinite(value.at)) return { ok: false, detail: 'execution evidence at must be epoch ms' };
  if (value.workspaceId !== undefined && typeof value.workspaceId !== 'string') return { ok: false, detail: 'execution evidence workspaceId must be string' };
  if (value.path !== undefined && typeof value.path !== 'string') return { ok: false, detail: 'execution evidence path must be string' };
  const location = value.location;
  if (value.path !== undefined && (location === undefined || location === null || typeof location !== 'object' || Array.isArray(location))) {
    return { ok: false, detail: 'execution evidence with path requires location (D-114)' };
  }
  let checkedLocation: ExecutionEvidenceRef['location'];
  if (location !== undefined && location !== null) {
    const loc = location as Record<string, unknown>;
    let startLine: number | undefined;
    let endLine: number | undefined;
    let blockId: string | undefined;
    if (loc.startLine !== undefined) {
      if (typeof loc.startLine !== 'number' || !Number.isInteger(loc.startLine) || loc.startLine < 1 || loc.startLine > MAX_LINE) return { ok: false, detail: 'location.startLine must be a positive integer' };
      startLine = loc.startLine;
    }
    if (loc.endLine !== undefined) {
      if (typeof loc.endLine !== 'number' || !Number.isInteger(loc.endLine) || loc.endLine < 1 || loc.endLine > MAX_LINE) return { ok: false, detail: 'location.endLine must be a positive integer' };
      if (startLine === undefined) return { ok: false, detail: 'location.endLine requires startLine' };
      if (loc.endLine < startLine) return { ok: false, detail: 'location.endLine must be >= startLine' };
      endLine = loc.endLine;
    }
    if (loc.blockId !== undefined) {
      if (typeof loc.blockId !== 'string' || !BLOCK_ID_RE.test(loc.blockId)) return { ok: false, detail: 'location.blockId invalid' };
      blockId = loc.blockId;
    }
    if (startLine === undefined && blockId === undefined) return { ok: false, detail: 'location requires startLine or blockId' };
    checkedLocation = { ...(startLine === undefined ? {} : { startLine }), ...(endLine === undefined ? {} : { endLine }), ...(blockId === undefined ? {} : { blockId }) };
    if (value.path === undefined) return { ok: false, detail: 'location requires a path' };
  }
  return {
    ok: true,
    value: {
      kind: value.kind as ExecutionEvidenceRef['kind'],
      ref: value.ref.trim(),
      ...(typeof value.workspaceId === 'string' ? { workspaceId: value.workspaceId } : {}),
      ...(typeof value.path === 'string' ? { path: value.path } : {}),
      ...(checkedLocation === undefined ? {} : { location: checkedLocation }),
      at: value.at,
    },
  };
}

function validateEvidence(refs: ExecutionEvidenceRef[]): { ok: true; value: ExecutionEvidenceRef[] } | { ok: false; detail: string } {
  const checked: ExecutionEvidenceRef[] = [];
  for (const ref of refs) {
    const result = validateExecutionEvidenceRef(ref);
    if (!result.ok) return result;
    checked.push(result.value);
  }
  return { ok: true, value: checked };
}

function currentSource(record: DecisionRecordAmendable): DecisionExecutionSource {
  return record.execution?.source ?? (record.executionState === undefined ? 'legacy-default' : 'resolve-default');
}

/**
 * 消费显式绑定 decisionRef 的任务/人工信号，推进 executionState。
 * 低优先级信号不能覆盖高优先级来源；landed 只能由 human-override 改写。
 */
export function applyExecutionSignal(record: DecisionRecordAmendable, signal: ExecutionSignal, now: number): ExecutionApplyResult {
  const current = withDerivedExecution(record, now);
  const source = currentSource(current);
  const nextSource: DecisionExecutionSource = signal.kind === 'task-signal' ? 'task-signal' : signal.kind === 'execution-evidence' ? 'execution-evidence' : 'human-override';
  if (current.executionState === 'landed' && signal.kind !== 'human-override') {
    return { ok: true, decision: current, changed: false };
  }
  if (SOURCE_RANK[source] > SOURCE_RANK[nextSource]) return { ok: true, decision: current, changed: false };
  if (signal.kind === 'human-override' && (signal.changedBy.trim() === '' || signal.note.trim() === '')) {
    return { ok: false, code: 'invalid-human-override', detail: 'human-override requires changedBy and note' };
  }
  let evidence: ExecutionEvidenceRef[] | undefined;
  if (signal.kind !== 'task-signal' && signal.evidence !== undefined) {
    const checked = validateEvidence(signal.evidence);
    if (!checked.ok) return { ok: false, code: 'invalid-execution-evidence', detail: checked.detail };
    evidence = checked.value;
  }
  let state: DecisionExecutionStateValue;
  let taskRefs: string[] | undefined;
  switch (signal.kind) {
    case 'task-signal':
      state = 'in_progress';
      taskRefs = [...(current.execution?.taskRefs ?? []), signal.workspaceId ? `${signal.workspaceId}:${signal.taskId}` : signal.taskId];
      break;
    case 'execution-evidence':
      state = 'landed';
      if (evidence === undefined || evidence.length === 0) return { ok: false, code: 'evidence-required', detail: 'landed requires binding evidence' };
      taskRefs = signal.taskRefs ?? current.execution?.taskRefs;
      break;
    case 'human-override':
      state = signal.state;
      if (state === 'landed' && (evidence === undefined || evidence.length === 0)) evidence = [{ kind: signal.changedBy === 'user' ? 'user-mark' : 'lead-mark', ref: signal.changedBy, at: now }];
      taskRefs = current.execution?.taskRefs;
      break;
  }
  const execution: DecisionExecution = {
    state,
    source: nextSource,
    changedAt: now,
    ...(signal.kind === 'human-override' ? { changedBy: signal.changedBy, note: signal.note } : {}),
    ...(taskRefs === undefined ? {} : { taskRefs }),
    ...(state === 'landed' ? { landedAt: now, landedEvidence: evidence ?? [] } : {}),
  };
  if (SOURCE_RANK[source] === SOURCE_RANK[nextSource] && current.executionState === state && signal.kind !== 'human-override') {
    return { ok: true, decision: current, changed: false };
  }
  return { ok: true, decision: { ...current, executionState: state, execution }, changed: true };
}
