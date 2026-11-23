/** B0-4 公共入口：预算判定、packet、store、错误。 */
export { evaluateBudget } from './budget.js';
export { canonicalJson, createHandoffPacket, digestPacket, validateHandoffPacket } from './packet.js';
export { ContextHandoffStore } from './store.js';
export { normalizeRelativePath, redactSecrets, sanitizeText } from './redaction.js';
export {
  ContextHandoffError,
  HANDOFF_LIMITS,
  HANDOFF_RELATIVE_FILE,
  HANDOFF_SCHEMA_VERSION,
  HANDOFF_TRIGGER_BYTES,
  HANDOFF_TRIGGER_TOKENS_P1,
} from './types.js';
export type {
  BudgetEvaluation,
  ContextHandoffErrorCode,
  HandoffBudgetUsage,
  HandoffDecisionRef,
  HandoffPacket,
  HandoffPacketInput,
  HandoffTaskRef,
  HandoffThresholds,
} from './types.js';
