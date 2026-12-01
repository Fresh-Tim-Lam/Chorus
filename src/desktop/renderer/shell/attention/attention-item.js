/**
 * D-302 包 3 / 规格 v0.8 §9.2.1：AttentionItem 父类 + Notice / DecisionRequest 子类。
 *
 * 对象模型（D-297 用户裁决：「通知与拍板是同一父类对象的不同子类，界面各自设计但复用」）：
 *
 * ```text
 * AttentionItem（父类，一个通知或拍板）
 *   ├── Notice（通知子类）
 *   └── DecisionRequest（拍板子类）
 * ```
 *
 * 边界（不得越界）：
 * - MVP 只做「通知 / 拍板」范围内的 comment；**不**扩展成全 Chorus 批注系统。
 * - MVP 形式 = **文本**；不存富文本。
 * - 与 `src/contracts/decision/protocol.ts` 的 `DecisionRequest` 是**不同概念**：
 *   那里的 DecisionRequest 是 agent → 用户的运行时拍板请求（DECISION_SCHEMA）；
 *   这里的 `DecisionRequest` 是 §9.2.1 的 AttentionItem 子类（产品内用户拍板对象）。
 *   子类由 `itemType:'decision'` 判别；本模块不 import contracts/decision。
 * - 不定义 control 通信；不碰 `team/tools.json`；不启用 architecture 工具组。
 *
 * 纯函数 + 不可变对象：无 IO、无时钟全局（`now` 注入）。
 */

export const ATTENTION_TYPE = Object.freeze({ NOTICE: 'notice', DECISION: 'decision' });

export const ATTENTION_STATUS = Object.freeze({
  OPEN: 'open',
  ACKNOWLEDGED: 'acknowledged',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
});

/** 拍板子类的三个最小动作（规格 §9.2.1）。 */
export const DECISION_ACTION = Object.freeze({
  APPROVE: 'approve',
  REJECT: 'reject',
  REQUEST_CHANGES: 'request-changes',
});

const STATUSES = Object.freeze(Object.values(ATTENTION_STATUS));
const ACTIONS = Object.freeze(Object.values(DECISION_ACTION));
const DEFAULT_OPTIONS = Object.freeze([DECISION_ACTION.APPROVE, DECISION_ACTION.REJECT, DECISION_ACTION.REQUEST_CHANGES]);

const isNonEmpty = (value) => typeof value === 'string' && value.trim() !== '';

/** MVP 只接受纯文本：拒绝 HTML 标签与富文本容器（不存富文本）。 */
const RICH_TEXT_PATTERN = /<[a-zA-Z/!][^>]*>/;
export function containsRichText(value) {
  return typeof value === 'string' && RICH_TEXT_PATTERN.test(value);
}

function validateCommon(input) {
  if (!isNonEmpty(input?.itemId)) return 'empty-id';
  if (!isNonEmpty(input?.title)) return 'empty-title';
  if (!isNonEmpty(input?.bodyText)) return 'empty-body';
  if (containsRichText(input.title) || containsRichText(input.bodyText)) return 'rich-text';
  if (input.status !== undefined && !STATUSES.includes(input.status)) return 'bad-status';
  if (!Array.isArray(input.audience) || input.audience.length === 0 || input.audience.some((entry) => !isNonEmpty(entry))) return 'empty-audience';
  return null;
}

/**
 * 创建父类实例：`itemType` 决定子类。返回判别联合，`itemType` 即子类标签。
 * `ownerAgentId` 缺失**不拒绝**——那是 UNROUTED_ATTENTION（路由层标记），不是创建失败。
 */
export function createAttentionItem(input, now) {
  const bad = validateCommon(input);
  if (bad) return { ok: false, reason: bad, detail: `invalid attention item: ${bad}` };

  const base = Object.freeze({
    itemId: input.itemId,
    title: input.title,
    bodyText: input.bodyText,
    createdAt: now().toISOString(),
    createdBy: input.createdBy,
    audience: Object.freeze([...input.audience]),
    // 缺失/空白保持空串：不猜 owner，路由层据此标 UNROUTED_ATTENTION。
    ownerAgentId: isNonEmpty(input.ownerAgentId) ? input.ownerAgentId : '',
    status: input.status ?? ATTENTION_STATUS.OPEN,
    comments: Object.freeze([]),
    linkedRefs: Object.freeze([...(input.linkedRefs ?? [])]),
  });

  if (input.itemType === ATTENTION_TYPE.NOTICE) {
    return { ok: true, item: Object.freeze({ ...base, itemType: ATTENTION_TYPE.NOTICE }) };
  }
  if (input.itemType === ATTENTION_TYPE.DECISION) {
    const options = input.options === undefined ? DEFAULT_OPTIONS : input.options;
    if (!Array.isArray(options) || options.length === 0 || options.some((entry) => !ACTIONS.includes(entry))) {
      return { ok: false, reason: 'bad-options', detail: 'decision options must be a non-empty subset of approve|reject|request-changes' };
    }
    if (new Set(options).size !== options.length) return { ok: false, reason: 'bad-options', detail: 'decision options must be unique' };
    return { ok: true, item: Object.freeze({ ...base, itemType: ATTENTION_TYPE.DECISION, options: Object.freeze([...options]), result: null }) };
  }
  return { ok: false, reason: 'bad-type', detail: `unknown itemType: ${String(input.itemType)}` };
}

/**
 * 拖拽锚点校验（D-301）：`start/end/quote` 必填、纯文本、`0 ≤ start < end ≤ bodyText.length`
 * 且 `quote` 必须与正文对应切片一致（quote 用于校验/展示）。
 */
export function validateAnchor(anchor, bodyText) {
  if (anchor === null || anchor === undefined) return null;
  if (typeof anchor !== 'object') return 'bad-anchor';
  const { start, end, quote } = anchor;
  if (typeof start !== 'number' || typeof end !== 'number' || typeof quote !== 'string') return 'bad-anchor';
  if (!Number.isInteger(start) || !Number.isInteger(end)) return 'bad-anchor';
  if (start < 0 || end > bodyText.length || start >= end) return 'anchor-out-of-range';
  if (quote !== bodyText.slice(start, end)) return 'anchor-quote-mismatch';
  return null;
}

/** 追加 comment（普通或拖拽选字），返回新的不可变 item；不改原对象。 */
export function appendComment(item, input, now) {
  if (!item) return { ok: false, reason: 'unknown-item', detail: 'item is required' };
  if (!isNonEmpty(input?.author)) return { ok: false, reason: 'empty-author', detail: 'author is required' };
  if (!isNonEmpty(input?.bodyText)) return { ok: false, reason: 'empty-body', detail: 'comment bodyText is required' };
  if (containsRichText(input.bodyText)) return { ok: false, reason: 'rich-text', detail: 'comments are plain text; rich text is out of MVP scope' };
  if (item.itemType === ATTENTION_TYPE.DECISION && (item.result !== null || item.status === ATTENTION_STATUS.CLOSED)) {
    return { ok: false, reason: 'decision-closed', detail: 'a resolved/closed decision no longer accepts comments' };
  }
  const anchorIssue = validateAnchor(input.anchor ?? null, item.bodyText);
  if (anchorIssue) return { ok: false, reason: anchorIssue, detail: `invalid anchor: ${anchorIssue}` };

  const anchor = input.anchor
    ? Object.freeze({ start: input.anchor.start, end: input.anchor.end, quote: input.anchor.quote })
    : null;
  const comment = Object.freeze({
    commentId: input.commentId,
    itemId: item.itemId,
    author: input.author,
    bodyText: input.bodyText,
    createdAt: now().toISOString(),
    anchor,
  });
  return { ok: true, item: Object.freeze({ ...item, comments: Object.freeze([...item.comments, comment]) }), comment };
}

/** 拍板动作：只有 DecisionRequest 子类可 resolve，且动作必须在声明的 options 内。 */
export function resolveDecision(item, action) {
  if (item?.itemType !== ATTENTION_TYPE.DECISION) {
    return { ok: false, reason: 'bad-type', detail: 'only a decision item can be resolved' };
  }
  if (!ACTIONS.includes(action)) return { ok: false, reason: 'bad-options', detail: `unknown decision action: ${String(action)}` };
  if (!item.options.includes(action)) {
    return { ok: false, reason: 'bad-options', detail: `action ${action} is not one of the item's options` };
  }
  return { ok: true, item: Object.freeze({ ...item, result: action, status: ATTENTION_STATUS.RESOLVED }) };
}

/** 父类判别：`itemType` 是唯一子类标签，不做 instanceof / 原型判断。 */
export function isNotice(item) {
  return item?.itemType === ATTENTION_TYPE.NOTICE;
}

export function isDecisionRequest(item) {
  return item?.itemType === ATTENTION_TYPE.DECISION;
}

/**
 * 父类共享字段访问器：两个子类都产出同一顺序的字段表，供父类视图复用（D-297「复用」）。
 * 子类差异（options/result）不在此返回，由子类视图各自追加。
 */
export function attentionFields(item) {
  return [
    { key: 'itemId', value: item.itemId },
    { key: 'itemType', value: item.itemType },
    { key: 'title', value: item.title },
    { key: 'bodyText', value: item.bodyText },
    { key: 'createdAt', value: item.createdAt },
    { key: 'createdBy', value: item.createdBy },
    { key: 'audience', value: item.audience.join(', ') },
    { key: 'status', value: item.status },
    { key: 'commentCount', value: String(item.comments.length) },
  ];
}
