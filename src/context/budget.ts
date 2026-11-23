/** 上下文预算阈值判定：bytes 是 Q1 权威口径，tokens 仅 P1。 */
import {
  ContextHandoffError,
  HANDOFF_TRIGGER_BYTES,
  HANDOFF_TRIGGER_TOKENS_P1,
  type BudgetEvaluation,
  type HandoffBudgetUsage,
  type HandoffThresholds,
} from './types.js';

function finiteNonNegative(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new ContextHandoffError('invalid-budget', `${label} must be a finite non-negative number`);
  }
  return value;
}

export function evaluateBudget(usage: HandoffBudgetUsage, thresholds: HandoffThresholds): BudgetEvaluation {
  const bytes = finiteNonNegative(usage?.bytes, 'bytes');
  const maxBytes = finiteNonNegative(thresholds?.maxBytes, 'maxBytes');
  if (maxBytes === 0 || bytes >= maxBytes) {
    return { triggered: true, reason: HANDOFF_TRIGGER_BYTES, authority: 'bytes' };
  }
  if (usage.tokens !== undefined && thresholds.maxTokens !== undefined) {
    const tokens = finiteNonNegative(usage.tokens, 'tokens');
    const maxTokens = finiteNonNegative(thresholds.maxTokens, 'maxTokens');
    if (maxTokens > 0 && tokens >= maxTokens) {
      return { triggered: true, reason: HANDOFF_TRIGGER_TOKENS_P1, authority: 'tokens-p1' };
    }
  }
  return { triggered: false, reason: null, authority: null };
}
