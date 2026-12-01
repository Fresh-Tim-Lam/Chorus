/**
 * D-302 包 3 / 规格 v0.8 §9.2.2：comment 聚合 + 事件分发。
 *
 * 规则（D-297 / D-301 已确认）：
 *
 * ```text
 * 同一 AttentionItem 内的 comments
 *   → 聚合为 1 个 CommentBatchEvent（不是每条 comment 一个事件）
 *   → 分发给 item.ownerAgentId
 *   → owner 在自身队列/会话处理
 * ```
 *
 * 路由边界：
 * - `ownerAgentId` **必填**；缺失 → **不猜 owner**，标 `UNROUTED_ATTENTION`，交创建者/Lead 补。
 * - 未路由的 item **不产出可分发事件**（`event: null`），避免 owner 为空的静默误投。
 * - MVP 只对「通知/拍板」做 comment 事件化；不扩展到全 Chorus 批注。
 *
 * 纯函数：无 IO、无时钟全局（`now` 注入）。
 */

export const ATTENTION_CATEGORY = 'attention';
export const COMMENT_BATCH_TYPE = 'attention.comment.batch';

/** 未路由标记：ownerAgentId 缺失时的显式事实，不是普通错误码。 */
export const UNROUTED_ATTENTION = 'UNROUTED_ATTENTION';

const isNonEmpty = (value) => typeof value === 'string' && value.trim() !== '';

/**
 * 把一个 AttentionItem 内的**全部** comments 聚合为**一个** CommentBatchEvent。
 *
 * - owner 缺失 ⇒ `routed: false` + `UNROUTED_ATTENTION` + `event: null`（不伪造可分发事件）。
 * - 无 comments ⇒ 拒绝（没有可聚合的事实，不产出空事件）。
 */
export function buildCommentBatchEvent(item, options) {
  if (!item || typeof item !== 'object') return { ok: false, reason: 'unknown-item', detail: 'item is required' };
  if (!Array.isArray(item.comments) || item.comments.length === 0) {
    return { ok: false, reason: 'no-comments', detail: `item ${String(item.itemId)} has no comments to batch` };
  }

  // 路由先于事件构造：未路由不得产出可分发事件。
  if (!isNonEmpty(item.ownerAgentId)) {
    return {
      ok: true,
      routed: false,
      event: null,
      marker: UNROUTED_ATTENTION,
      detail: `item ${item.itemId} has no ownerAgentId; not routed (do not guess an owner)`,
    };
  }

  const eventId = options.newEventId();
  if (!isNonEmpty(eventId)) return { ok: false, reason: 'bad-event-id', detail: 'newEventId() returned an empty id' };

  const commentIds = item.comments.map((comment) => comment.commentId);
  const prefix = options.summaryRefPrefix ?? 'comment-digest:';
  return {
    ok: true,
    routed: true,
    ownerAgentId: item.ownerAgentId,
    event: Object.freeze({
      eventId,
      category: ATTENTION_CATEGORY,
      type: COMMENT_BATCH_TYPE,
      itemId: item.itemId,
      itemType: item.itemType,
      ownerAgentId: item.ownerAgentId,
      commentIds: Object.freeze(commentIds),
      // 有界摘要引用：只给指针与条数，不内联正文（避免无界事件体）。
      summaryRef: `${prefix}${item.itemId}#${commentIds.length}`,
      occurredAt: options.now().toISOString(),
    }),
  };
}

/**
 * 路由状态查询（供 UI 显示「未路由」与交创建者补 owner）。
 * 与 buildCommentBatchEvent 同源判定，避免两处规则漂移。
 */
export function ownerRouting(item) {
  return isNonEmpty(item?.ownerAgentId)
    ? { routed: true, ownerAgentId: item.ownerAgentId }
    : { routed: false, marker: UNROUTED_ATTENTION };
}

/** 补 owner：只允许显式赋值，不做启发式推断；返回新的不可变 item。 */
export function assignOwner(item, ownerAgentId) {
  if (!item || !isNonEmpty(ownerAgentId)) return null;
  return Object.freeze({ ...item, ownerAgentId });
}
