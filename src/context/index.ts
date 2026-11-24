/** B0-4 公共入口：预算判定、packet、store、错误。 */
export { evaluateBudget } from './core/budget.js';
export { canonicalJson, createHandoffPacket, digestPacket, validateHandoffPacket } from './core/packet.js';
export { ContextHandoffStore } from './core/store.js';
export { normalizeRelativePath, redactSecrets, sanitizeText } from './core/redaction.js';
export {
  ContextHandoffError,
  HANDOFF_LIMITS,
  HANDOFF_RELATIVE_FILE,
  HANDOFF_SCHEMA_VERSION,
  HANDOFF_TRIGGER_BYTES,
  HANDOFF_TRIGGER_TOKENS_P1,
} from './core/types.js';
export type {
  BudgetEvaluation,
  ContextHandoffErrorCode,
  HandoffBudgetUsage,
  HandoffDecisionRef,
  HandoffPacket,
  HandoffPacketInput,
  HandoffTaskRef,
  HandoffThresholds,
} from './core/types.js';
