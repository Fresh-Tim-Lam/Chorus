/**
 * 决策类型（D-136）：product 是用户产品拍板；test 是验收/探针/测试 harness 拍板。
 * 单一 helper：缺省 product，旧数据按标题/idempotencyKey 标记派生 test，只读不回填。
 */

export const DECISION_CATEGORIES = ['product', 'test'] as const;
export type DecisionCategory = (typeof DECISION_CATEGORIES)[number];

type CategorySource = { title?: unknown; idempotencyKey?: unknown; category?: unknown };

const TEST_MARKERS = [
  /\[验收\]/i,
  /\bprobe\b/i,
  /FE-recheck/i,
  /task[-_]?\d+/i,
];

export function isDecisionCategory(value: unknown): value is DecisionCategory {
  return typeof value === 'string' && (DECISION_CATEGORIES as readonly string[]).includes(value);
}

export function deriveDecisionCategory(record: CategorySource): DecisionCategory {
  if (isDecisionCategory(record.category)) return record.category;
  const haystack = `${typeof record.title === 'string' ? record.title : ''} ${typeof record.idempotencyKey === 'string' ? record.idempotencyKey : ''}`;
  return TEST_MARKERS.some((marker) => marker.test(haystack)) ? 'test' : 'product';
}

export function withDerivedCategory<T extends CategorySource>(record: T): T & { category: DecisionCategory } {
  return { ...record, category: deriveDecisionCategory(record) };
}

export function isTestDecision(record: CategorySource): boolean {
  return deriveDecisionCategory(record) === 'test';
}
