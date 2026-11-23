/**
 * task-256：拍板更正 additive 类型（不改动 protocol.ts 棘轮基线）。
 *
 * 落地状态与 status 正交；旧记录缺字段由读取层派生，不写回 journal。
 * 白名单/confirm 语义见 amend-validation.ts，审计结构见此文件。
 */
import type { DecisionAction, DecisionEvidenceLocator, DecisionRecord, DecisionResolution } from './protocol.js';

export const DECISION_EXECUTION_STATES = ['not_landed', 'in_progress', 'landed'] as const;
export type DecisionExecutionStateValue = (typeof DECISION_EXECUTION_STATES)[number];
export type DecisionExecutionSource = 'resolve-default' | 'legacy-default' | 'task-signal' | 'execution-evidence' | 'human-override';

export interface ExecutionEvidenceRef {
  kind: 'task.completed' | 'acceptance.approved' | 'lead-mark' | 'user-mark' | 'manual';
  ref: string;
  workspaceId?: string;
  path?: string;
  location?: DecisionEvidenceLocator;
  at: number;
}

export interface DecisionExecution {
  state: DecisionExecutionStateValue;
  source: DecisionExecutionSource;
  changedAt: number;
  changedBy?: string;
  taskRefs?: string[];
  landedAt?: number;
  landedEvidence?: ExecutionEvidenceRef[];
  note?: string;
}

export type DecisionAmendField = 'action' | 'optionId' | 'note' | 'summary';

export interface DecisionResolutionAmendment {
  actor: 'user';
  at: number;
  revision: number;
  reason: '用户更正拍板';
  previousResolution: DecisionResolution;
  previousSummary?: string;
  executionStateAtAmendment: DecisionExecutionStateValue;
  confirm: 'affects-execution';
  fields: DecisionAmendField[];
}

export interface DecisionAmendInput {
  expectedRevision: number;
  action: DecisionAction;
  optionId?: string;
  note?: string;
  summary?: string;
  confirm: 'affects-execution';
}

/** DecisionRecord 的 additive 扩展；旧 reader 忽略这些字段。 */
export interface DecisionRecordAmendable extends DecisionRecord {
  executionState?: DecisionExecutionStateValue;
  execution?: DecisionExecution;
  previousResolution?: DecisionResolution;
  previousSummary?: string;
  amendment?: DecisionResolutionAmendment;
}
