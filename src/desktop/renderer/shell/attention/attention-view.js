/**
 * D-302 包 3 / 规格 v0.8 §9.2.1：AttentionItem 父类视图 + 两个子类视图。
 *
 * D-297 用户裁决：「界面各自设计但复用」。因此：
 * - `attentionItemMarkup()` 是**父类共享**外壳：头部、正文、受众、status、comment 区。
 * - `noticeMarkup()` / `decisionMarkup()` 只追加**子类差异**，不重复父类字段。
 *
 * 边界：本文件只产出只读 HTML 字符串，不挂事件、不写 DOM、不发请求；
 * 不引入全 Chorus 批注系统（MVP 只在通知/拍板范围）。
 */
import { escapeHtml } from '../../render-utils.js';
import { ATTENTION_TYPE, ATTENTION_STATUS, attentionFields, containsRichText } from './attention-item.js';
import { UNROUTED_ATTENTION, ownerRouting } from './comment-batch.js';

const TESTID = 'attention-item';
const routedBadge = (item) => (ownerRouting(item).routed
  ? `<span class="attn-route" data-testid="attn-route" data-routed="true">→ ${escapeHtml(item.ownerAgentId)}</span>`
  : `<span class="attn-route" data-testid="attn-route" data-routed="false" data-marker="${UNROUTED_ATTENTION}">${UNROUTED_ATTENTION}</span>`);

const anchorMarkup = (anchor) => (anchor
  ? `<span class="attn-comment-anchor" data-testid="attn-comment-anchor" data-start="${anchor.start}" data-end="${anchor.end}" title="${escapeHtml(anchor.quote)}">「${escapeHtml(anchor.quote)}」</span>`
  : '');

/** comment 列表：普通 comment 无锚点，拖拽 comment 带 start/end/quote。 */
export function commentsMarkup(item) {
  if (!item.comments || item.comments.length === 0) {
    return `<p class="attn-comments-empty" data-testid="attn-comments-empty">暂无 comment</p>`;
  }
  const rows = item.comments.map((comment) => `<li class="attn-comment" data-testid="attn-comment" data-comment-id="${escapeHtml(comment.commentId)}" data-anchored="${comment.anchor ? 'true' : 'false'}"><span class="attn-comment-author">${escapeHtml(comment.author)}</span>${anchorMarkup(comment.anchor)}<span class="attn-comment-body">${escapeHtml(comment.bodyText)}</span></li>`).join('');
  return `<ul class="attn-comments" data-testid="attn-comments">${rows}</ul>`;
}

/** 父类共享字段（顺序固定），由 attentionFields() 提供，避免两处漂移。 */
export function attentionFieldsMarkup(item) {
  return attentionFields(item)
    .map(({ key, value }) => `<div class="attn-field" data-field="${escapeHtml(key)}"><span>${escapeHtml(key)}</span><strong>${escapeHtml(value)}</strong></div>`)
    .join('');
}

/**
 * 父类外壳：两个子类共用。`children` = 子类差异区（options / result）。
 * 富文本防护：MVP 只做纯文本；若正文含 HTML 标签，按文本转义并标记（不渲染富文本）。
 */
export function attentionItemMarkup(item, children = '') {
  const kind = item.itemType === ATTENTION_TYPE.DECISION ? 'decision' : 'notice';
  const plain = !containsRichText(item.title) && !containsRichText(item.bodyText);
  return `<article class="attn-item attn-item--${kind}" data-testid="${TESTID}" data-item-id="${escapeHtml(item.itemId)}" data-item-type="${escapeHtml(item.itemType)}" data-status="${escapeHtml(item.status)}" aria-labelledby="attn-title-${escapeHtml(item.itemId)}">
  <header class="attn-head"><h2 class="attn-title" id="attn-title-${escapeHtml(item.itemId)}">${escapeHtml(item.title)}</h2>${routedBadge(item)}</header>
  <p class="attn-body" data-testid="attn-body" data-plain-text="${plain}">${escapeHtml(item.bodyText)}</p>
  <div class="attn-fields" data-testid="attn-fields">${attentionFieldsMarkup(item)}</div>
  ${children}
  <section class="attn-comments-section" data-testid="attn-comments-section">${commentsMarkup(item)}</section>
</article>`;
}

/** 通知子类：纯文本通知，无 options/result 差异区。 */
export function noticeMarkup(item) {
  if (item.itemType !== ATTENTION_TYPE.NOTICE) throw new Error('noticeMarkup requires a notice item');
  return attentionItemMarkup(item, '');
}

/**
 * 拍板子类：在父类外壳上追加最小选项与结果。
 * 只有 `DecisionRequest` 子类渲染选项；通知永不出现选项（子类差异在此体现）。
 */
export function decisionMarkup(item) {
  if (item.itemType !== ATTENTION_TYPE.DECISION) throw new Error('decisionMarkup requires a decision item');
  const options = item.options
    .map((action) => `<li class="attn-option" data-testid="attn-option" data-action="${escapeHtml(action)}"><span>${escapeHtml(action)}</span></li>`)
    .join('');
  const resolved = item.result
    ? `<p class="attn-result" data-testid="attn-result" data-result="${escapeHtml(item.result)}">结果：${escapeHtml(item.result)}</p>`
    : `<p class="attn-result" data-testid="attn-result" data-result="">尚未拍板</p>`;
  const children = `<div class="attn-decision" data-testid="attn-decision"><ul class="attn-options" data-testid="attn-options">${options}</ul>${resolved}</div>`;
  return attentionItemMarkup({ ...item, status: item.status }, children);
}

/** 统一入口：按 `itemType` 分派到子类视图（调用方只认父类）。 */
export function attentionMarkup(item) {
  if (item.itemType === ATTENTION_TYPE.DECISION) return decisionMarkup(item);
  if (item.itemType === ATTENTION_TYPE.NOTICE) return noticeMarkup(item);
  throw new Error(`unknown itemType: ${String(item.itemType)}`);
}

/** 只读状态视图：未路由时如实显示标记，不做「看起来正常」的默认。 */
export function attentionStatusView(item) {
  const routing = ownerRouting(item);
  return {
    itemId: item.itemId,
    itemType: item.itemType,
    status: item.status,
    routed: routing.routed,
    ...(routing.routed ? { ownerAgentId: routing.ownerAgentId } : { marker: UNROUTED_ATTENTION }),
    commentCount: item.comments.length,
    resolved: item.itemType === ATTENTION_TYPE.DECISION ? item.result !== null : item.status === ATTENTION_STATUS.RESOLVED || item.status === ATTENTION_STATUS.CLOSED,
  };
}
