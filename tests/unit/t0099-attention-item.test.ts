/**
 * T-0099 / D-302 包 3：AttentionItem 父类 + Notice / DecisionRequest 子类（规格 §9.2.1）。
 *
 * 非空转：每条「必须拒绝」都配正向对照；关键守卫做失败注入（见 evidence）。
 * 分工：本文件只测对象模型；comment 聚合/路由在 t0099-attention-comment-batch.test.ts。
 */
import { describe, expect, it } from 'vitest';
import {
  ATTENTION_TYPE, ATTENTION_STATUS, DECISION_ACTION,
  createAttentionItem, appendComment, resolveDecision, validateAnchor, containsRichText,
  isNotice, isDecisionRequest, attentionFields,
} from '../../src/desktop/renderer/shell/attention/attention-item.js';

const now = () => new Date('2026-12-01T00:00:00.000Z');
const BODY = '这是一条通知正文，用于拖拽选字 comment 的锚点校验。';

const noticeInput = (overrides = {}) => ({
  itemId: 'attn-1', itemType: 'notice', title: '构建完成', bodyText: BODY,
  createdBy: 'team-architect', audience: ['dev-implementer'], ownerAgentId: 'dev-implementer', ...overrides,
});
const decisionInput = (overrides = {}) => ({
  itemId: 'attn-2', itemType: 'decision', title: '是否采纳方案 B', bodyText: BODY,
  createdBy: 'team-architect', audience: ['lead'], ownerAgentId: 'lead', ...overrides,
});

const make = (input) => {
  const result = createAttentionItem(input, now);
  if (!result.ok) throw new Error(`fixture create failed: ${result.reason}`);
  return result.item;
};

describe('T-0099 §9.2.1 — 同一父类、不同子类', () => {
  it('creates Notice and DecisionRequest from one parent constructor, labelled by itemType', () => {
    const notice = make(noticeInput());
    const decision = make(decisionInput());
    expect(notice.itemType).toBe(ATTENTION_TYPE.NOTICE);
    expect(decision.itemType).toBe(ATTENTION_TYPE.DECISION);
    // same parent shape: both expose the shared fields through the same accessor
    expect(attentionFields(notice).map((f) => f.key)).toEqual(attentionFields(decision).map((f) => f.key));
    expect(isNotice(notice)).toBe(true);
    expect(isDecisionRequest(notice)).toBe(false);
    expect(isDecisionRequest(decision)).toBe(true);
    expect(isNotice(decision)).toBe(false);
  });

  it('subclass difference: only DecisionRequest carries options and a result slot', () => {
    const notice = make(noticeInput());
    const decision = make(decisionInput());
    expect('options' in notice).toBe(false);
    expect(decision.options).toEqual(['approve', 'reject', 'request-changes']);
    expect(decision.result).toBeNull();
  });

  it('records createdAt from the injected clock and starts open', () => {
    const notice = make(noticeInput());
    expect(notice.createdAt).toBe('2026-12-01T00:00:00.000Z');
    expect(notice.status).toBe(ATTENTION_STATUS.OPEN);
  });

  it('both subclasses are frozen (immutable value objects)', () => {
    for (const item of [make(noticeInput()), make(decisionInput())]) {
      expect(Object.isFrozen(item)).toBe(true);
      expect(Object.isFrozen(item.comments)).toBe(true);
    }
  });

  it('rejects an unknown itemType instead of guessing a subclass', () => {
    const result = createAttentionItem(noticeInput({ itemType: 'announcement' }), now);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('bad-type');
    // positive control: the two real types both pass on the same path
    expect(createAttentionItem(noticeInput(), now).ok).toBe(true);
    expect(createAttentionItem(decisionInput(), now).ok).toBe(true);
  });
});

describe('T-0099 §9.2.1 — 文本通知与拍板选项校验', () => {
  it('rejects empty title/body/id and empty audience', () => {
    const cases: Array<[Record<string, unknown>, string]> = [
      [{ title: '' }, 'empty-title'],
      [{ bodyText: '  ' }, 'empty-body'],
      [{ itemId: '' }, 'empty-id'],
      [{ audience: [] }, 'empty-audience'],
    ];
    for (const [override, reason] of cases) {
      const result = createAttentionItem(noticeInput(override), now);
      expect(result.ok, reason).toBe(false);
      if (!result.ok) expect(result.reason).toBe(reason);
    }
  });

  it('rejects rich-text bodies: MVP is plain text only', () => {
    expect(containsRichText('<b>粗体</b>')).toBe(true);
    expect(containsRichText('纯文本没有标签')).toBe(false);
    const result = createAttentionItem(noticeInput({ bodyText: '<script>x</script>' }), now);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('rich-text');
    // positive control
    expect(createAttentionItem(noticeInput({ bodyText: '纯文本' }), now).ok).toBe(true);
  });

  it('rejects decision options outside the minimal action set or duplicated', () => {
    for (const options of [[], ['approve', 'archive'], ['approve', 'approve']]) {
      const result = createAttentionItem(decisionInput({ options }), now);
      expect(result.ok, JSON.stringify(options)).toBe(false);
      if (!result.ok) expect(result.reason).toBe('bad-options');
    }
    expect(createAttentionItem(decisionInput({ options: ['approve'] }), now).ok).toBe(true);
  });

  it('notice never accepts decision options semantics: it simply has none', () => {
    const notice = make(noticeInput());
    expect(Object.keys(notice)).not.toContain('options');
    expect(Object.keys(notice)).not.toContain('result');
  });
});

describe('T-0099 §9.2.1 — comment：普通 + 拖拽选字', () => {
  it('appends an ordinary comment with anchor=null', () => {
    const item = make(noticeInput());
    const result = appendComment(item, { commentId: 'c-1', author: 'lead', bodyText: '收到' }, now);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.comment.anchor).toBeNull();
    expect(result.item.comments).toHaveLength(1);
    expect(result.comment.itemId).toBe('attn-1');
    // immutability: the original item is untouched
    expect(item.comments).toHaveLength(0);
  });

  it('appends a drag-selected comment carrying start/end/quote', () => {
    const item = make(noticeInput());
    const anchor = { start: 0, end: 4, quote: BODY.slice(0, 4) };
    const result = appendComment(item, { commentId: 'c-2', author: 'lead', bodyText: '这里需要展开', anchor }, now);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.comment.anchor).toEqual(anchor);
    expect(Object.isFrozen(result.comment.anchor)).toBe(true);
  });

  it('anchor requires exactly start/end/quote with quote matching the body slice', () => {
    const body = BODY;
    expect(validateAnchor({ start: 0, end: 3, quote: body.slice(0, 3) }, body)).toBeNull();
    // mismatched quote
    expect(validateAnchor({ start: 0, end: 3, quote: '错的' }, body)).toBe('anchor-quote-mismatch');
    // out of range / inverted
    expect(validateAnchor({ start: 0, end: body.length + 5, quote: '' }, body)).toBe('anchor-out-of-range');
    expect(validateAnchor({ start: 5, end: 5, quote: '' }, body)).toBe('anchor-out-of-range');
    // missing field
    expect(validateAnchor({ start: 0, end: 3 }, body)).toBe('bad-anchor');
  });

  it('rejects a drag comment whose anchor is invalid, and empty/rich comment bodies', () => {
    const item = make(noticeInput());
    expect(appendComment(item, { commentId: 'x', author: 'lead', bodyText: 'hi', anchor: { start: 0, end: 2, quote: '错' } }, now).reason).toBe('anchor-quote-mismatch');
    expect(appendComment(item, { commentId: 'x', author: 'lead', bodyText: '' }, now).reason).toBe('empty-body');
    expect(appendComment(item, { commentId: 'x', author: '', bodyText: 'hi' }, now).reason).toBe('empty-author');
    expect(appendComment(item, { commentId: 'x', author: 'lead', bodyText: '<i>x</i>' }, now).reason).toBe('rich-text');
    // positive control
    expect(appendComment(item, { commentId: 'ok', author: 'lead', bodyText: 'plain' }, now).ok).toBe(true);
  });

  it('keeps comments ordered by append', () => {
    let item = make(noticeInput());
    for (const id of ['c-1', 'c-2', 'c-3']) {
      const result = appendComment(item, { commentId: id, author: 'lead', bodyText: id }, now);
      if (!result.ok) throw new Error('append failed');
      item = result.item;
    }
    expect(item.comments.map((c) => c.commentId)).toEqual(['c-1', 'c-2', 'c-3']);
  });
});

describe('T-0099 §9.2.1 — 拍板 resolve（子类专有）', () => {
  it('resolves a decision with an allowed action and marks it resolved', () => {
    const decision = make(decisionInput());
    const result = resolveDecision(decision, DECISION_ACTION.APPROVE);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.item.result).toBe('approve');
    expect(result.item.status).toBe(ATTENTION_STATUS.RESOLVED);
  });

  it('refuses to resolve a notice (subclass-only capability)', () => {
    const notice = make(noticeInput());
    const result = resolveDecision(notice, DECISION_ACTION.APPROVE);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('bad-type');
    // positive control on the decision path
    expect(resolveDecision(make(decisionInput()), DECISION_ACTION.REJECT).ok).toBe(true);
  });

  it('refuses an action outside the item declared options', () => {
    const limited = make(decisionInput({ options: ['approve'] }));
    const result = resolveDecision(limited, DECISION_ACTION.REJECT);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('bad-options');
    expect(resolveDecision(make(decisionInput({ options: ['approve'] })), DECISION_ACTION.APPROVE).ok).toBe(true);
  });

  it('refuses an unknown action even when options are permissive', () => {
    // Guards the action-vocabulary check independently of the options-membership check:
    // an item whose options were widened beyond the vocabulary must still reject the value.
    const widened = { ...make(decisionInput()), options: ['approve', 'reject', 'request-changes', 'archive'] };
    const result = resolveDecision(widened, 'archive');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('bad-options');
    // and the plain vocabulary rejects unknown values outright
    const decision = make(decisionInput());
    for (const bogus of ['archive', 'APPROVE', '', 'delete']) {
      const outcome = resolveDecision(decision, bogus);
      expect(outcome.ok, JSON.stringify(bogus)).toBe(false);
      if (!outcome.ok) expect(outcome.reason).toBe('bad-options');
    }
    // positive control: a declared action still resolves
    expect(resolveDecision(decision, DECISION_ACTION.REQUEST_CHANGES).ok).toBe(true);
  });

  it('a resolved decision no longer accepts comments', () => {
    const decision = make(decisionInput());
    const resolved = resolveDecision(decision, DECISION_ACTION.APPROVE);
    if (!resolved.ok) throw new Error('resolve failed');
    const comment = appendComment(resolved.item, { commentId: 'late', author: 'lead', bodyText: '迟到的评论' }, now);
    expect(comment.ok).toBe(false);
    if (!comment.ok) expect(comment.reason).toBe('decision-closed');
    // a notice in open state still accepts comments (positive control)
    expect(appendComment(make(noticeInput()), { commentId: 'c', author: 'lead', bodyText: 'ok' }, now).ok).toBe(true);
  });
});
