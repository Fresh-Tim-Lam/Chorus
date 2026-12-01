/**
 * T-0099 / D-302 包 3：comment 聚合为单个 CommentBatchEvent + owner 路由 + 父/子类视图。
 *
 * 非空转：每条「必须拒绝 / 必须不产出事件」都配正向对照；关键守卫做失败注入（见 evidence）。
 * 分工：对象模型（AttentionItem/Notice/DecisionRequest）在 t0099-attention-item.test.ts。
 */
import { describe, expect, it } from 'vitest';
import {
  createAttentionItem, appendComment, resolveDecision, DECISION_ACTION, ATTENTION_STATUS,
} from '../../src/desktop/renderer/shell/attention/attention-item.js';
import {
  buildCommentBatchEvent, ownerRouting, assignOwner, UNROUTED_ATTENTION, COMMENT_BATCH_TYPE, ATTENTION_CATEGORY,
} from '../../src/desktop/renderer/shell/attention/comment-batch.js';
import { attentionMarkup, noticeMarkup, decisionMarkup, attentionStatusView, commentsMarkup } from '../../src/desktop/renderer/shell/attention/attention-view.js';

const now = () => new Date('2026-12-01T00:00:00.000Z');
const BODY = '这是一条通知正文，用于拖拽选字 comment 的锚点校验。';
const batchOptions = () => {
  let n = 0;
  return { newEventId: () => `attn-comment-batch-${(n += 1)}`, now };
};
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
const withComments = (item, ids) => ids.reduce((acc, id) => {
  const result = appendComment(acc, { commentId: id, author: 'lead', bodyText: `comment ${id}` }, now);
  if (!result.ok) throw new Error(`append failed: ${result.reason}`);
  return result.item;
}, item);

describe('T-0099 §9.2.2 — 多个 comments 聚合为 1 个 CommentBatchEvent', () => {
  it('three comments become exactly ONE batch event, not three', () => {
    const item = withComments(make(noticeInput()), ['c-1', 'c-2', 'c-3']);
    expect(item.comments).toHaveLength(3);
    const outcome = buildCommentBatchEvent(item, batchOptions());
    expect(outcome.ok).toBe(true);
    if (!outcome.ok || !outcome.routed) return;
    expect(outcome.event.type).toBe(COMMENT_BATCH_TYPE);
    expect(outcome.event.category).toBe(ATTENTION_CATEGORY);
    expect(outcome.event.commentIds).toEqual(['c-1', 'c-2', 'c-3']);
    // exactly one event object exists in the outcome (no per-comment events)
    expect(Object.prototype.hasOwnProperty.call(outcome, 'events')).toBe(false);
  });

  it('dispatches to item.ownerAgentId', () => {
    const item = withComments(make(noticeInput()), ['c-1']);
    const outcome = buildCommentBatchEvent(item, batchOptions());
    if (!outcome.ok || !outcome.routed) throw new Error('expected routed');
    expect(outcome.event.ownerAgentId).toBe('dev-implementer');
    expect(outcome.ownerAgentId).toBe('dev-implementer');
  });

  it('summaryRef is bounded: a pointer + count, never the comment bodies', () => {
    const item = withComments(make(noticeInput()), ['c-1', 'c-2']);
    const outcome = buildCommentBatchEvent(item, batchOptions());
    if (!outcome.ok || !outcome.routed) throw new Error('expected routed');
    expect(outcome.event.summaryRef).toBe('comment-digest:attn-1#2');
    expect(outcome.event.summaryRef).not.toContain('comment c-1');
    expect(JSON.stringify(outcome.event)).not.toContain('comment c-1');
  });

  it('refuses to build a batch with no comments', () => {
    const item = make(noticeInput());
    const outcome = buildCommentBatchEvent(item, batchOptions());
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.reason).toBe('no-comments');
    // positive control: one comment is enough
    expect(buildCommentBatchEvent(withComments(make(noticeInput()), ['c-1']), batchOptions()).ok).toBe(true);
  });

  it('both subclasses produce a batch event carrying their own itemType', () => {
    const notice = withComments(make(noticeInput()), ['c-1']);
    const decision = withComments(make(decisionInput()), ['d-1']);
    const a = buildCommentBatchEvent(notice, batchOptions());
    const b = buildCommentBatchEvent(decision, batchOptions());
    if (!a.ok || !a.routed || !b.ok || !b.routed) throw new Error('expected both routed');
    expect(a.event.itemType).toBe('notice');
    expect(b.event.itemType).toBe('decision');
  });
});

describe('T-0099 §9.2.2 / D-301 — ownerAgentId 必填，缺失标 UNROUTED_ATTENTION', () => {
  it('missing ownerAgentId yields UNROUTED_ATTENTION and NO dispatchable event', () => {
    const item = withComments(make(noticeInput({ ownerAgentId: undefined })), ['c-1']);
    expect(item.ownerAgentId).toBe('');
    const outcome = buildCommentBatchEvent(item, batchOptions());
    expect(outcome.ok).toBe(true);
    if (!outcome.ok || outcome.routed) return;
    expect(outcome.marker).toBe(UNROUTED_ATTENTION);
    expect(outcome.event).toBeNull();
  });

  it('does not guess an owner from audience or createdBy', () => {
    const item = withComments(make(noticeInput({ ownerAgentId: '   ' })), ['c-1']);
    const outcome = buildCommentBatchEvent(item, batchOptions());
    if (!outcome.ok || outcome.routed) throw new Error('expected unrouted');
    // audience is ['dev-implementer'] and createdBy is team-architect — neither may be used
    expect(outcome.event).toBeNull();
    expect(outcome.detail).toContain('do not guess an owner');
    expect(JSON.stringify(outcome)).not.toContain('dev-implementer');
  });

  it('ownerRouting agrees with the batch builder (single source of truth)', () => {
    const routed = make(noticeInput());
    const unrouted = make(noticeInput({ ownerAgentId: '' }));
    expect(ownerRouting(routed)).toEqual({ routed: true, ownerAgentId: 'dev-implementer' });
    expect(ownerRouting(unrouted)).toEqual({ routed: false, marker: UNROUTED_ATTENTION });
    expect(buildCommentBatchEvent(withComments(routed, ['c']), batchOptions()).ok).toBe(true);
    const un = buildCommentBatchEvent(withComments(unrouted, ['c']), batchOptions());
    if (!un.ok) throw new Error('expected ok');
    expect(un.routed).toBe(ownerRouting(unrouted).routed);
  });

  it('an explicit owner assignment makes a previously unrouted item dispatchable', () => {
    const item = withComments(make(noticeInput({ ownerAgentId: undefined })), ['c-1']);
    expect(buildCommentBatchEvent(item, batchOptions()).ok).toBe(true);
    const assigned = assignOwner(item, 'lead');
    expect(assigned).not.toBeNull();
    const outcome = buildCommentBatchEvent(assigned, batchOptions());
    if (!outcome.ok || !outcome.routed) throw new Error('expected routed after assignment');
    expect(outcome.event.ownerAgentId).toBe('lead');
    // blank assignment is refused rather than clearing the owner silently
    expect(assignOwner(item, '  ')).toBeNull();
  });

  it('rejects an empty event id instead of emitting an unnamed event', () => {
    const item = withComments(make(noticeInput()), ['c-1']);
    const outcome = buildCommentBatchEvent(item, { newEventId: () => '', now });
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.reason).toBe('bad-event-id');
  });
});

describe('T-0099 §9.2.1 / D-297 — 父类外壳复用 + 子类差异视图', () => {
  it('the shared parent shell renders both subclasses with the same testid and fields', () => {
    const notice = attentionMarkup(make(noticeInput()));
    const decision = attentionMarkup(make(decisionInput()));
    for (const html of [notice, decision]) {
      expect(html).toContain('data-testid="attention-item"');
      expect(html).toContain('data-testid="attn-fields"');
      expect(html).toContain('data-testid="attn-body"');
      expect(html).toContain('data-testid="attn-comments-section"');
      expect(html).toContain('aria-labelledby="attn-title-');
    }
    expect(notice).toContain('data-item-type="notice"');
    expect(decision).toContain('data-item-type="decision"');
  });

  it('subclass difference: only the decision view renders options and result', () => {
    const notice = noticeMarkup(make(noticeInput()));
    const decision = decisionMarkup(make(decisionInput()));
    expect(notice).not.toContain('data-testid="attn-options"');
    expect(notice).not.toContain('data-testid="attn-result"');
    expect(decision).toContain('data-testid="attn-options"');
    for (const action of ['approve', 'reject', 'request-changes']) {
      expect(decision).toContain(`data-action="${action}"`);
    }
    expect(decision).toContain('data-testid="attn-result"');
    expect(decision).toContain('尚未拍板');
  });

  it('shows the resolved action once decided', () => {
    const resolved = resolveDecision(make(decisionInput()), DECISION_ACTION.APPROVE);
    if (!resolved.ok) throw new Error('resolve failed');
    const html = decisionMarkup(resolved.item);
    expect(html).toContain('data-result="approve"');
    expect(html).toContain('结果：approve');
    expect(html).toContain(`data-status="${ATTENTION_STATUS.RESOLVED}"`);
  });

  it('renders an ordinary comment without an anchor and a drag comment with one', () => {
    let item = make(noticeInput());
    const ordinary = appendComment(item, { commentId: 'c-1', author: 'lead', bodyText: '普通评论' }, now);
    if (!ordinary.ok) throw new Error('append failed');
    item = ordinary.item;
    const anchored = appendComment(item, { commentId: 'c-2', author: 'lead', bodyText: '锚点评论', anchor: { start: 0, end: 4, quote: BODY.slice(0, 4) } }, now);
    if (!anchored.ok) throw new Error('append failed');
    const html = commentsMarkup(anchored.item);
    expect(html).toContain('data-comment-id="c-1" data-anchored="false"');
    expect(html).toContain('data-comment-id="c-2" data-anchored="true"');
    expect(html).toContain('data-testid="attn-comment-anchor"');
    expect(html).toContain(`data-start="0" data-end="4"`);
    expect(html).toContain('「');
  });

  it('shows the UNROUTED_ATTENTION badge instead of a normal owner chip', () => {
    const routed = attentionMarkup(make(noticeInput()));
    const unrouted = attentionMarkup(make(noticeInput({ ownerAgentId: '' })));
    expect(routed).toContain('data-routed="true"');
    expect(routed).toContain('dev-implementer');
    expect(unrouted).toContain('data-routed="false"');
    expect(unrouted).toContain(`data-marker="${UNROUTED_ATTENTION}"`);
    expect(unrouted).toContain(UNROUTED_ATTENTION);
  });

  it('escapes user text: markup never becomes live HTML in the rendered shell', () => {
    // Creation rejects rich text (tested in t0099-attention-item), so the view's escaping
    // guarantee is exercised on a plain-text item plus a defensive object that bypassed creation.
    const plain = make(noticeInput({ title: '构建 <完成>', bodyText: BODY }));
    const html = attentionMarkup(plain);
    expect(html).not.toContain('<完成>');
    expect(html).toContain('&lt;完成&gt;');
    expect(html).toContain('data-plain-text="true"');

    const hostile = { ...plain, title: '<img src=x onerror=alert(1)>' };
    const defensive = attentionMarkup(hostile);
    expect(defensive).not.toContain('<img');
    expect(defensive).toContain('&lt;img');
    // the view flags non-plain content rather than rendering it
    expect(defensive).toContain('data-plain-text="false"');
  });

  it('escapes the routed owner id instead of interpolating it raw', () => {
    const hostile = { ...make(noticeInput()), ownerAgentId: '<b>"x"</b>' };
    const html = attentionMarkup(hostile);
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;b&gt;');
    expect(html).toContain('data-routed="true"');
  });

  it('attentionStatusView reports routing, status and comment count honestly', () => {
    const routed = withComments(make(noticeInput()), ['c-1', 'c-2']);
    const view = attentionStatusView(routed);
    expect(view).toMatchObject({ routed: true, ownerAgentId: 'dev-implementer', commentCount: 2, status: ATTENTION_STATUS.OPEN, resolved: false });
    const unrouted = attentionStatusView(make(noticeInput({ ownerAgentId: '' })));
    expect(unrouted.routed).toBe(false);
    expect(unrouted.marker).toBe(UNROUTED_ATTENTION);
    // a resolved decision reads as resolved
    const resolved = resolveDecision(make(decisionInput()), DECISION_ACTION.REJECT);
    if (!resolved.ok) throw new Error('resolve failed');
    expect(attentionStatusView(resolved.item).resolved).toBe(true);
  });

  it('rejects calling a subclass view with the wrong subclass (no silent coercion)', () => {
    expect(() => noticeMarkup(make(decisionInput()))).toThrow();
    expect(() => decisionMarkup(make(noticeInput()))).toThrow();
  });
});
