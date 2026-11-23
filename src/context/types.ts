/** B0-4 / D-147：上下文 handoff 的公共类型与错误。 */

export const HANDOFF_SCHEMA_VERSION = 'chorus/context-handoff/v1';
export const HANDOFF_RELATIVE_FILE = '.chorus/context/handoffs.jsonl';

export const HANDOFF_LIMITS = {
  activeTasks: 50,
  recentDecisions: 50,
  nextSteps: 20,
  sourcePaths: 100,
  memoryCardPaths: 100,
  id: 120,
  shortText: 160,
  nextStep: 240,
  sessionId: 120,
  triggerReason: 80,
  path: 4096,
} as const;

export interface HandoffBudgetUsage {
  /** Q1 权威口径。 */
  bytes: number;
  /** P1 参考口径，不能覆盖 bytes。 */
  tokens?: number;
}

export interface HandoffThresholds {
  maxBytes: number;
  maxTokens?: number;
}

export interface BudgetEvaluation {
  triggered: boolean;
  reason: string | null;
  authority: 'bytes' | 'tokens-p1' | null;
}

export interface HandoffTaskRef {
  id: string;
  subject: string;
  status: string;
  owner: string;
}

export interface HandoffDecisionRef {
  id: string;
  status: string;
  title: string;
}

export interface HandoffPacketInput {
  createdAt: number;
  triggerReason: string;
  sourceSessionId: string;
  activeTasks: readonly unknown[];
  recentDecisions: readonly unknown[];
  nextSteps: readonly unknown[];
  sourcePaths: readonly unknown[];
  memoryCardPaths: readonly unknown[];
}

export interface HandoffPacket {
  version: typeof HANDOFF_SCHEMA_VERSION;
  createdAt: number;
  triggerReason: string;
  sourceSessionId: string;
  activeTasks: HandoffTaskRef[];
  recentDecisions: HandoffDecisionRef[];
  nextSteps: string[];
  sourcePaths: string[];
  memoryCardPaths: string[];
  digest: string;
}

export type ContextHandoffErrorCode =
  | 'invalid-budget'
  | 'invalid-path'
  | 'invalid-schema'
  | 'invalid-json'
  | 'unsupported-version'
  | 'digest-mismatch'
  | 'missing-packet'
  | 'storage-error';

export class ContextHandoffError extends Error {
  readonly code: ContextHandoffErrorCode;
  readonly detail: string;

  constructor(code: ContextHandoffErrorCode, detail: string) {
    super(`${code}: ${detail}`);
    this.name = 'ContextHandoffError';
    this.code = code;
    this.detail = detail;
  }
}

export const HANDOFF_TRIGGER_BYTES = 'bytes-threshold';
export const HANDOFF_TRIGGER_TOKENS_P1 = 'tokens-threshold-p1';
