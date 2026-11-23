/** task-256：落地状态徽标与更正审计摘要（从 decisions-view.js 拆出，保持棘轮基线）。 */
import { escapeHtml } from '../../render-utils.js';

const ACTION_LABELS = { approve: '批准', reject: '拒绝', choose: '选择', request_changes: '要求修改' };
const EXECUTION_LABELS = { not_landed: '未落地', in_progress: '执行中', landed: '已落地' };

export function executionBadge(decision) {
  const state = decision.executionState ?? decision.execution?.state;
  if (!state) return decision.status === 'resolved' ? '<span class="c-badge" data-execution-badge data-execution-state="not_landed">未落地 · 历史默认</span>' : '';
  const legacy = decision.executionState === undefined && decision.execution?.source === 'legacy-default';
  return `<span class="c-badge" data-execution-badge data-execution-state="${escapeHtml(state)}">${escapeHtml(EXECUTION_LABELS[state] ?? state)}${legacy ? ' · 历史默认' : ''}</span>`;
}

export function amendmentBlock(decision) {
  const amendment = decision.amendment;
  if (!amendment) return '';
  const previous = decision.previousResolution ?? amendment.previousResolution;
  const option = (decision.options ?? []).find((item) => item.id === previous?.optionId);
  const from = previous ? `${ACTION_LABELS[previous.action] ?? previous.action}${option ? `：${option.label}` : ''}` : '—';
  return `<div class="decision-amendment" data-decision-amendment><strong>用户更正拍板</strong><span class="muted">原拍板 ${escapeHtml(from)} → 当前 revision ${escapeHtml(decision.resolution?.revision ?? decision.revision)}${amendment.previousSummary ? ' · 摘要已更新' : ''}</span></div>`;
}
