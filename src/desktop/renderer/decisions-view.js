/**
 * Decisions 独立屏视图（UI-6，S3-3g）：列表/详情/历史；数据只来自现有 `/api/decisions`。
 * 视觉按 system token：主行动=朱砂（primary），danger=--color-danger；不引入 history 字段，
 * 备注写入 resolution.note；cancelled 只读，不提供用户 cancel。
 */
import { escapeHtml, formatTime } from './render-utils.js';
import { button, icon } from './ui/primitives.js';
import { emptyState, illustration } from './ui/feedback.js';
import { kvList, panel, splitPane } from './ui/panels.js';
import { decisionStatusBadge } from './ui/status.js';
import { normalizeEvidencePath } from './shell/decisions/evidence-path.js';
import { lineBadge, linePhrase, locateToken } from './shell/decisions/evidence-location.js';
import { evidenceAnchor } from './shell/decisions/evidence-intent.js';
import { amendmentBlock, executionBadge } from './shell/decisions/execution-view.js';
const ACTION_LABELS = { approve: '批准', reject: '拒绝', choose: '选择', request_changes: '要求修改' };
const KIND_LABELS = { approve: '批准', choose: '选择', confirm: '确认', escalate: '上报' };
const STATUS_LABELS = { pending: '待决', resolved: '已决', expired: '已过期', cancelled: '已取消' };
function decisionsOf(data) {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.decisions) ? data.decisions : [];
}
function pendingOf(list) {
  return list.filter((decision) => decision.status === 'pending');
}

function historyOf(list) {
  return list.filter((decision) => decision.status !== 'pending');
}

function listCard(decision, selected) {
  const risk = decision.risk ? `<span class="decision-risk-inline">风险 ${escapeHtml(decision.risk.level)}${decision.risk.reversible === false ? ' · 不可逆' : ''}</span>` : '';
  return `<button type="button" class="c-list-row decision-card${selected ? ' is-selected' : ''}" data-decision-select data-decision-id="${escapeHtml(decision.id)}" data-decision-status="${escapeHtml(decision.status)}">
    <span class="decision-card__head"><span class="command-id">${escapeHtml(decision.id)}</span>${decisionStatusBadge(decision.status, { label: STATUS_LABELS[decision.status] ?? decision.status })}${executionBadge(decision)}${decision.blocking ? '<span class="c-badge c-badge--bad">阻塞</span>' : ''}</span>
    <span class="decision-card__title">${escapeHtml(decision.title)}</span>
    <span class="decision-card__summary">${escapeHtml(decision.summary)}</span>
    <span class="decision-card__meta">${escapeHtml(KIND_LABELS[decision.kind] ?? decision.kind)} · ${formatTime(decision.createdAt)}${risk}</span>
  </button>`;
}

function optionRows(decision) {
  const options = Array.isArray(decision.options) ? decision.options : [];
  if (options.length === 0) return '';
  return options
    .map((option) => {
      const recommended = decision.recommendation?.optionId === option.id;
      return `<li class="decision-option${recommended ? ' is-recommended' : ''}" data-option-id="${escapeHtml(option.id)}">
        <span><strong>${escapeHtml(option.label)}</strong>${recommended ? ' <span class="c-badge c-badge--warn">推荐</span>' : ''}</span>
        ${option.description ? `<p>${escapeHtml(option.description)}</p>` : ''}
        ${option.consequence ? `<p class="muted">后果：${escapeHtml(option.consequence)}</p>` : ''}
      </li>`;
    })
    .join('');
}

function riskBlock(risk) {
  if (!risk) return '<p class="muted">未声明风险等级。</p>';
  return `<div class="decision-risk">
    <strong>风险 ${escapeHtml(risk.level)}</strong>
    ${risk.reversible === false ? '<span class="c-badge c-badge--bad">不可逆</span>' : '<span class="c-badge c-badge--ok">可逆</span>'}
    ${risk.impact ? `<p>${escapeHtml(risk.impact)}</p>` : ''}
    ${risk.notes ? `<p class="muted">${escapeHtml(risk.notes)}</p>` : ''}
  </div>`;
}

function recommendationBlock(decision) {
  if (!decision.recommendation) return '';
  const option = (decision.options ?? []).find((item) => item.id === decision.recommendation.optionId);
  return `<div class="decision-recommendation"><strong>推荐：${escapeHtml(option?.label ?? decision.recommendation.optionId)}</strong><p>${escapeHtml(decision.recommendation.why)}</p></div>`;
}

/** 证据链接 data attrs：anchor 单独出字段，绝不塞进 path；无 anchor 只留 path。 */
function evidenceLinkAttrs(path, workspaceId, location, excerpt, label, binding) {
  const anchor = evidenceAnchor(path, location), normalized = anchor.location;
  const attrs = [
    `data-decision-evidence-path="${escapeHtml(path)}"`,
    `data-decision-evidence-workspace="${escapeHtml(workspaceId)}"`,
    `data-tooltip="${escapeHtml(locateToken(anchor.path, anchor.location))}"`,
  ];
  if (normalized?.startLine !== undefined) attrs.push(`data-decision-evidence-start-line="${normalized.startLine}"`);
  if (normalized?.endLine !== undefined) attrs.push(`data-decision-evidence-end-line="${normalized.endLine}"`);
  if (normalized?.blockId !== undefined) attrs.push(`data-decision-evidence-block-id="${escapeHtml(normalized.blockId)}"`);
  const phrase = linePhrase(normalized);
  attrs.push(`aria-label="打开证据${phrase ? `：${escapeHtml(path)}，${phrase}` : `：${escapeHtml(path)}`}"`);
  if (typeof excerpt === 'string' && excerpt.trim() !== '') attrs.push(`data-decision-evidence-excerpt="${escapeHtml(excerpt.trim())}"`);
  if (typeof label === 'string' && label.trim() !== '') attrs.push(`data-decision-evidence-label="${escapeHtml(label.trim())}"`);
  if (binding && typeof binding === 'object') attrs.push(`data-decision-evidence-binding="${escapeHtml(JSON.stringify(binding))}"`); return ` ${attrs.join(' ')}`;
}

/** 行号 badge `L12–L30`；无 anchor 返回空串（不显示 badge）。 */
function evidenceBadge(location) {
  const text = lineBadge(location);
  return text ? `<span class="decision-evidence-line-badge" data-evidence-line-badge aria-hidden="true">${escapeHtml(text)}</span>` : '';
}

function evidenceBlock(evidence, workspaceId = '') {
  const items = Array.isArray(evidence) ? evidence : [];
  if (items.length === 0) return '<p class="muted">暂无证据。</p>';
  return `<ul class="agent-file-list decision-evidence-files">${items.map((item) => {
    const anchor = evidenceAnchor(item.path, item.location);
    const path = normalizeEvidencePath(anchor.path);
    const label = escapeHtml(item.label ?? item.path ?? '证据');
    const content = path && workspaceId ? `<button class="agent-file-link" type="button"${evidenceLinkAttrs(path, workspaceId, anchor.location, item.excerpt, item.label, item.binding)}><span class="agent-file-link-icon" aria-hidden="true">${icon('evidence-file', 16)}</span><span class="agent-file-link-text">${label}</span>${evidenceBadge(anchor.location)}</button>` : `${label}${path ? '' : '<span class="muted decision-evidence-unavailable" data-evidence-unavailable data-testid="decision-evidence-unavailable">路径不可用</span>'}`;
    return `<li>${content}${item.legacyLocateByExcerpt === true ? '<span class="muted decision-evidence-legacy-shape" data-evidence-legacy-shape data-testid="decision-evidence-legacy-shape">历史形状测试证据</span>' : ''}${item.excerpt ? `<p class="muted">${escapeHtml(item.excerpt)}</p>` : ''}</li>`;
  }).join('')}</ul>`;
}

function resolutionBlock(decision) {
  if (decision.status === 'resolved' && decision.resolution) {
    const option = (decision.options ?? []).find((item) => item.id === decision.resolution.optionId);
    return `<div class="decision-resolution" data-decision-resolution="${escapeHtml(decision.resolution.action)}"><strong>用户已${escapeHtml(ACTION_LABELS[decision.resolution.action] ?? decision.resolution.action)}</strong>${option ? `：${escapeHtml(option.label)}` : ''}${decision.resolution.note ? `<p>备注：${escapeHtml(decision.resolution.note)}</p>` : ''}<span class="muted">revision ${escapeHtml(decision.resolution.revision)} · ${formatTime(decision.resolution.at)}</span></div>`;
  }
  if (decision.status === 'cancelled' && decision.cancellation) {
    return `<div class="decision-resolution muted">agent 取消：${escapeHtml(decision.cancellation.reason)} · ${formatTime(decision.cancellation.at)}</div>`;
  }
  if (decision.status === 'expired') return '<div class="decision-resolution muted">已过期：未获批准，不会自动执行。</div>';
  return '';
}

function actionRows(decision) {
  if (decision.status !== 'pending') return '';
  const id = escapeHtml(decision.id);
  const irreversible = decision.risk?.reversible === false ? ' data-irreversible="true"' : '';
  const choose = decision.kind === 'choose' && (decision.options ?? []).length > 0;
  const options = choose
    ? `<div class="decision-choose-list">${(decision.options ?? [])
      .map((option) => `<label class="c-checkbox"><input type="radio" name="decision-option-${id}" value="${escapeHtml(option.id)}" data-decision-option data-decision-id="${id}" /> <span>${escapeHtml(option.label)}${decision.recommendation?.optionId === option.id ? ' · 推荐' : ''}</span></label>`)
      .join('')}</div>`
    : '';
  const primary = choose
    ? button({ label: '确认选择', variant: 'primary', iconName: 'action-choose', attrs: { 'data-decision-action': 'choose', 'data-decision-id': decision.id, ...(irreversible ? { 'data-irreversible': 'true' } : {}) } })
    : button({ label: '批准', variant: 'primary', iconName: 'action-approve', attrs: { 'data-decision-action': 'approve', 'data-decision-id': decision.id, ...(irreversible ? { 'data-irreversible': 'true' } : {}) } });
  return `<div class="decision-actions" data-decision-actions>
    ${options}
    ${primary}
    ${button({ label: '拒绝', variant: 'danger', iconName: 'action-reject', size: 'sm', attrs: { 'data-decision-action': 'reject', 'data-decision-id': decision.id, ...(irreversible ? { 'data-irreversible': 'true' } : {}) } })}
    ${button({ label: '要求修改', variant: 'secondary', iconName: 'action-request-changes', size: 'sm', attrs: { 'data-decision-action': 'request_changes', 'data-decision-id': decision.id } })}
    <label class="c-field"><span>备注（要求修改时必填；写入 resolution.note）</span><textarea data-decision-note rows="2" maxlength="2000"></textarea></label>
  </div>`;
}

export function renderDecisionCard(decision, selected = false) {
  return listCard(decision, selected);
}

export function renderDecisionDetail(decision, { actions = true, showOptions = true, workspaceId = '', editSlot = '' } = {}) {
  if (!decision) return emptyState('选择一个决策', '从左侧列表选择待决/历史决策查看详情。');
  return `<section class="c-panel decision-detail" data-testid="decision-detail" data-decision-id="${escapeHtml(decision.id)}">
    <header class="decision-detail__head">
      <div><span class="command-id">${escapeHtml(decision.id)}</span><h2>${escapeHtml(decision.title)}</h2></div>
      <div>${decisionStatusBadge(decision.status, { label: STATUS_LABELS[decision.status] ?? decision.status, attrs: { 'data-decision-status': decision.status } })}${executionBadge(decision)}${decision.blocking ? ' <span class="c-badge c-badge--bad">阻塞</span>' : ''}</div>
    </header>
    <p class="decision-summary">${escapeHtml(decision.summary)}</p>
    ${kvList([
      ['kind', KIND_LABELS[decision.kind] ?? decision.kind],
      ['requestedBy', decision.requestedBy?.member ?? decision.requestedBy?.task ?? decision.requestedBy?.command ?? '—'],
      ['createdAt', formatTime(decision.createdAt)],
      ['revision', decision.revision + (decision.lastEdit ? ' · 用户修改 ' + formatTime(decision.lastEdit.at) : '')],
    ])}
    ${recommendationBlock(decision)}
    ${riskBlock(decision.risk)}
    ${showOptions && (decision.options ?? []).length > 0 ? `<div class="decision-options"><strong>选项</strong><ul>${optionRows(decision)}</ul></div>` : ''}
    <div class="decision-evidence-wrap"><strong>证据</strong>${evidenceBlock(decision.evidence, workspaceId)}</div>
    ${resolutionBlock(decision)}
    ${editSlot}
    ${amendmentBlock(decision)}
    ${actions ? actionRows(decision) : ''}
  </section>`;
}

function historyPanel(list) {
  if (list.length === 0) return `<section class="c-panel" data-testid="decision-history">${illustration('empty-history')}<h2 class="c-panel__title">历史</h2><p class="muted">已决/已过期/已取消的决策会保留在这里。</p></section>`;
  return `<section class="c-panel decision-history-panel" data-testid="decision-history">
    <h2 class="c-panel__title">历史（${list.length}）</h2>
    <ul class="decision-history-list">${list
      .map((decision) => `<li data-decision-history-id="${escapeHtml(decision.id)}"><span class="command-id">${escapeHtml(decision.id)}</span><strong>${escapeHtml(decision.title)}</strong>${decisionStatusBadge(decision.status, { label: STATUS_LABELS[decision.status] ?? decision.status, attrs: { 'data-decision-status': decision.status } })}${decision.resolution?.note ? `<span class="muted">备注：${escapeHtml(decision.resolution.note)}</span>` : ''}${decision.cancellation?.reason ? `<span class="muted">取消：${escapeHtml(decision.cancellation.reason)}</span>` : ''}<span class="muted">${formatTime(decision.updatedAt)}</span></li>`)
      .join('')}</ul>
  </section>`;
}

export function renderDecisionsScreen(data, selectedId) {
  const list = decisionsOf(data);
  const pending = pendingOf(list);
  const history = historyOf(list);
  const selected = list.find((decision) => decision.id === selectedId) ?? pending[0] ?? history[0];
  const message = '<p class="decision-message" data-decision-message aria-live="polite"></p>';
  if (list.length === 0) {
    return `<div class="screen decisions-screen" data-screen="decisions">
      ${message}
      <section class="c-panel" data-testid="decisions-empty" data-decisions-panel>
        ${illustration('empty-decisions', 'lg')}
        <h2 class="c-panel__title">决策 Inbox</h2>
        <p class="muted">暂无待决决策。agent 需要用户拍板时会在此出现结构化卡片，不再反复提醒。</p>
      </section>
      ${historyPanel([])}
    </div>`;
  }
  const listPanel = panel({
    title: `待决（${pending.length}）`,
    extraClass: 'decisions-list',
    testid: 'decisions-panel',
    attrs: { 'data-decisions-panel': true },
    body: pending.length > 0 ? pending.map((decision) => listCard(decision, decision.id === selected?.id)).join('') : emptyState('暂无待决决策', '历史决策在下方查看。'),
  });
  return `<div class="screen decisions-screen" data-screen="decisions">
    ${message}
    ${splitPane({ start: listPanel, end: renderDecisionDetail(selected), extraClass: 'decisions-layout' })}
    ${historyPanel(history)}
  </div>`;
}

/** 兼容旧 Command 最小 Inbox 命名；Command 已改为紧凑入口，不再调用。 */
export function renderDecisionsPanel(data) {
  return renderDecisionsScreen(data);
}
