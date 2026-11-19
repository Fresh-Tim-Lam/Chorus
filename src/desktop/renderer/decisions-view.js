/**
 * Decisions Inbox 最小视图（S3-3d）：pending 决策卡 + 历史。
 * 纯渲染函数；视觉/体系化布局后续由设计团队重做，这里只保证可用闭环。
 */
import { escapeHtml, formatTime } from './render-utils.js';

const ACTION_LABELS = { approve: '批准', reject: '拒绝', choose: '选择', request_changes: '要求修改' };
const KIND_LABELS = { approve: '批准', choose: '选择', confirm: '确认', escalate: '上报' };
const STATUS_LABELS = { pending: '待决', resolved: '已决', expired: '已过期', cancelled: '已取消' };

function statusTone(status) {
  return status === 'pending' ? 'warn' : status === 'resolved' ? 'ok' : status === 'expired' ? 'bad' : 'neutral';
}

function decisionLine(decision) {
  const parts = [
    `<span class="badge">${escapeHtml(KIND_LABELS[decision.kind] ?? decision.kind)}</span>`,
    `<span class="badge badge-${statusTone(decision.status)}" data-decision-status="${escapeHtml(decision.status)}">${escapeHtml(STATUS_LABELS[decision.status] ?? decision.status)}</span>`,
    decision.blocking ? '<span class="badge badge-bad">blocking</span>' : '<span class="badge">非阻塞</span>',
    decision.requestedBy
      ? `<span class="muted">来自 ${escapeHtml(decision.requestedBy.member ?? decision.requestedBy.task ?? decision.requestedBy.command ?? 'agent')}</span>`
      : '',
    `<span class="muted">${formatTime(decision.createdAt)}</span>`,
  ];
  return parts.filter(Boolean).join(' ');
}

function safePath(value) {
  return typeof value === 'string' && (value.startsWith('/') || value.startsWith('./') || value.startsWith('../')) ? value : null;
}

function riskBlock(risk) {
  if (!risk) return '';
  return `<div class="decision-risk"><strong>风险 ${escapeHtml(risk.level)}</strong>${risk.reversible === false ? ' · 不可逆' : ''}${risk.impact ? `<p>${escapeHtml(risk.impact)}</p>` : ''}${risk.notes ? `<p class="muted">${escapeHtml(risk.notes)}</p>` : ''}</div>`;
}

function recommendationBlock(decision) {
  const recommendation = decision.recommendation;
  if (!recommendation) return '';
  const option = (decision.options ?? []).find((item) => item.id === recommendation.optionId);
  return `<div class="decision-recommendation"><strong>推荐：${escapeHtml(option?.label ?? recommendation.optionId)}</strong><p>${escapeHtml(recommendation.why)}</p></div>`;
}

function evidenceBlock(evidence) {
  if (!Array.isArray(evidence) || evidence.length === 0) return '';
  const items = evidence
    .map((item) => {
      const path = safePath(item.path);
      const label = escapeHtml(item.label);
      const link = path === null ? label : `<a href="${escapeHtml(path)}" target="_blank" rel="noreferrer">${label}</a>`;
      return `<li>${link}${item.excerpt ? `<p class="muted">${escapeHtml(item.excerpt)}</p>` : ''}</li>`;
    })
    .join('');
  return `<div class="decision-evidence"><strong>证据</strong><ul>${items}</ul></div>`;
}

function actionsBlock(decision) {
  if (decision.status !== 'pending') return '';
  const id = escapeHtml(decision.id);
  const chooseButtons = decision.kind === 'choose'
    ? (decision.options ?? [])
      .map((option) => `<button class="btn btn-small" type="button" data-decision-action="choose" data-decision-id="${id}" data-option-id="${escapeHtml(option.id)}">选 ${escapeHtml(option.label)}</button>`)
      .join('')
    : '';
  return `<div class="decision-actions">
    <button class="btn btn-small btn-primary" type="button" data-decision-action="approve" data-decision-id="${id}">批准</button>
    <button class="btn btn-small" type="button" data-decision-action="reject" data-decision-id="${id}">拒绝</button>
    <button class="btn btn-small" type="button" data-decision-action="request_changes" data-decision-id="${id}">要求修改</button>
    ${chooseButtons}
    <label class="field field-inline"><span>备注</span><input data-decision-note placeholder="可选；要求修改时必填" maxlength="2000" /></label>
  </div>`;
}

function resolutionBlock(decision) {
  if (decision.status === 'resolved' && decision.resolution) {
    const resolution = decision.resolution;
    const option = (decision.options ?? []).find((item) => item.id === resolution.optionId);
    return `<div class="decision-resolution" data-decision-resolution="${escapeHtml(resolution.action)}">用户已${escapeHtml(ACTION_LABELS[resolution.action] ?? resolution.action)}${option ? `：${escapeHtml(option.label)}` : ''}${resolution.note ? ` · ${escapeHtml(resolution.note)}` : ''} <span class="muted">revision ${resolution.revision} · ${formatTime(resolution.at)}</span></div>`;
  }
  if (decision.status === 'cancelled' && decision.cancellation) {
    return `<div class="decision-resolution muted">agent 取消：${escapeHtml(decision.cancellation.reason)} · ${formatTime(decision.cancellation.at)}</div>`;
  }
  if (decision.status === 'expired') return '<div class="decision-resolution muted">已过期：未获批准，不会自动执行。</div>';
  return '';
}

function renderCard(decision) {
  const options = (decision.options ?? [])
    .map((option) => `<li><strong>${escapeHtml(option.label)}</strong>${option.description ? `<p>${escapeHtml(option.description)}</p>` : ''}${option.consequence ? `<p class="muted">后果：${escapeHtml(option.consequence)}</p>` : ''}</li>`)
    .join('');
  return `<article class="decision-card" data-decision-id="${escapeHtml(decision.id)}" data-decision-kind="${escapeHtml(decision.kind)}">
    <header class="decision-card-head"><span class="command-id">${escapeHtml(decision.id)}</span><h3>${escapeHtml(decision.title)}</h3>${decisionLine(decision)}</header>
    <p class="decision-summary">${escapeHtml(decision.summary)}</p>
    ${recommendationBlock(decision)}
    ${riskBlock(decision.risk)}
    ${options ? `<div class="decision-options"><strong>选项</strong><ul>${options}</ul></div>` : ''}
    ${evidenceBlock(decision.evidence)}
    ${resolutionBlock(decision)}
    ${actionsBlock(decision)}
  </article>`;
}

export function renderDecisionsPanel(decisions) {
  const list = Array.isArray(decisions) ? decisions : [];
  const pending = list.filter((decision) => decision.status === 'pending').length;
  const history = list.filter((decision) => decision.status !== 'pending').slice(0, 8);
  return `<section class="panel decisions-panel" data-decisions-panel data-testid="decisions-panel">
    <h2 class="panel-title">决策 Inbox（待决 ${pending} / 共 ${list.length}） <span class="muted" data-decision-message aria-live="polite"></span></h2>
    ${list.length === 0 ? '<div class="state state-empty" data-testid="decisions-empty"><strong>暂无待决决策</strong><p>agent 需要用户拍板时会在此出现结构化卡片，不再反复口头提醒。</p></div>' : ''}
    ${pending > 0 ? list.filter((decision) => decision.status === 'pending').map(renderCard).join('') : ''}
    ${history.length > 0 ? `<details class="decision-history"><summary>历史（${history.length}）</summary>${history.map(renderCard).join('')}</details>` : ''}
  </section>`;
}
