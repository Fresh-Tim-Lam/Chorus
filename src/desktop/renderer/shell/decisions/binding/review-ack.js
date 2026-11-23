/** D-139：证据变化后的“需重审”提示与显式确认；不改 resolution/status。 */
import { escapeHtml } from '../../../render-utils.js';
import { decisionsClient } from '../decisions-client.js';
import { onEvidenceRebound, onEvidenceReviewRequired } from './evidence-rebind-bridge.js';

/** 决策页重审/重绑事件订阅：与本页 id 无关的事件忽略，返回统一清理函数。 */
export function onDecisionReviewEvents(decisionId, reload) {
  const offRebound = onEvidenceRebound((payload) => {
    const ids = Array.isArray(payload?.decisionIds) ? payload.decisionIds : [];
    if (ids.length === 0 || ids.includes(decisionId)) reload();
  });
  const offReview = onEvidenceReviewRequired((payload) => {
    const ids = Array.isArray(payload?.consumerIds) ? payload.consumerIds : [];
    if (ids.length === 0 || ids.includes(decisionId)) reload();
  });
  return () => { offRebound(); offReview(); };
}

export function reviewNoticeMarkup(decision, { disabled = false, reason = '' } = {}) {
  if (decision?.evidenceReviewState !== 're-review') return '';
  const affected = Array.isArray(decision.evidenceReview?.affected) ? decision.evidenceReview.affected : [];
  const paths = [...new Set(affected.map((item) => String(item.path ?? '')).filter(Boolean))];
  return `<section class="decision-review-notice" data-decision-review-notice role="status" aria-live="polite">
    <strong>需重审</strong>
    <p>以下证据发生变化，请人工核对后再继续使用该拍板结论；确认不会自动改变拍板结果或状态。</p>
    <ul>${affected.map((item) => `<li>${escapeHtml(item.path)} · ${escapeHtml(item.status)}${item.toLine ? ` · 第 ${item.toLine} 行` : ''}</li>`).join('')}</ul>
    ${paths.length > 0 ? `<p class="muted">文件：${paths.map((item) => escapeHtml(item)).join('、')}</p>` : ''}
    <button class="c-button c-button--secondary" type="button" data-review-ack${disabled ? ' disabled aria-disabled="true"' : ''}>我已重审</button>
    ${disabled && reason ? `<span class="muted">${escapeHtml(reason)}</span>` : ''}
  </section>`;
}

export async function acknowledgeEvidenceReview({
  decision, workspaceId, activeWorkspaceId, online, setMessage, reload,
}) {
  if (!decision || decision.evidenceReviewState !== 're-review') return { ok: false, code: 'not-review-required' };
  if (!online) {
    const result = { ok: false, code: 'workspace-offline', status: 503, detail: '工作区离线，无法确认重审' };
    setMessage?.(result.detail, 'error');
    return result;
  }
  if (workspaceId !== activeWorkspaceId) {
    const result = { ok: false, code: 'cross-workspace-readonly', status: 403, detail: '跨工作区只读，请在所属工作区确认重审' };
    setMessage?.(result.detail, 'error');
    return result;
  }
  const affected = Array.isArray(decision.evidenceReview?.affected) ? decision.evidenceReview.affected : [];
  const result = await decisionsClient.ackEvidenceReview({
    workspaceId,
    decisionId: decision.id,
    actor: 'user',
    evidenceIndices: affected.map((item) => item.index),
    reviewedRefHashes: affected.map((item) => item.refHash),
    reason: '用户已重审证据变化',
  });
  if (!result?.ok) {
    setMessage?.(result?.detail ?? '重审确认失败', 'error');
    return result;
  }
  setMessage?.('已记录重审确认；未改变拍板结果或状态。', 'ok');
  await reload?.();
  return result;
}
