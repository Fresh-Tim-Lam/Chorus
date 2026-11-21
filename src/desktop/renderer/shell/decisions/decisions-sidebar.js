/** UI-64 v0.11 拍板左栏：D-xxxx 列表/筛选/键盘；Activity 只切左栏，行点击才打开 DecisionPage。 */
import { api } from '../../api.js';
import { escapeHtml } from '../../render-utils.js';

const FILTERS = [
  { id: 'all', label: '全部' },
  { id: 'blocking', label: '阻塞' },
  { id: 'later', label: '可后置' },
  { id: 'resolved', label: '已决' },
];
const KIND_LABELS = { choose: '选择', approve: '批准', reject: '拒绝', request_changes: '修改' };

function listOf(data) {
  return Array.isArray(data?.decisions) ? data.decisions : [];
}
function pendingOf(list) {
  return list.filter((decision) => decision.status === 'pending');
}
function visibleOf(list, filter) {
  if (filter === 'resolved') return list.filter((decision) => decision.status !== 'pending');
  const pending = pendingOf(list);
  if (filter === 'blocking') return pending.filter((decision) => decision.blocking === true);
  if (filter === 'later') return pending.filter((decision) => decision.blocking !== true);
  return pending;
}
function riskLabel(decision) {
  return decision.risk?.level ? `风险 ${decision.risk.level}` : '风险未声明';
}
function requesterOf(decision) {
  return decision.requestedBy?.member ?? decision.requestedBy?.task ?? '—';
}
function rowMarkup(decision, selected) {
  const blocking = decision.blocking === true;
  return `<button class="decision-row${selected ? ' is-selected' : ''}${blocking ? ' is-blocking' : ''}" type="button" role="option" aria-selected="${selected}" tabindex="${selected ? '0' : '-1'}" data-decision-id="${escapeHtml(decision.id)}" data-testid="decision-row-${escapeHtml(decision.id)}">
    <span class="decision-row-head"><span class="decision-row-id">${escapeHtml(decision.id)}</span>${blocking ? '<span class="decision-row-tag is-blocking">阻塞</span>' : '<span class="decision-row-tag">可后置</span>'}<span class="decision-row-risk">${escapeHtml(riskLabel(decision))}</span></span>
    <span class="decision-row-title">${escapeHtml(decision.title)}</span>
    <span class="decision-row-meta">${escapeHtml(decision.kind)}${KIND_LABELS[decision.kind] ? ` · ${KIND_LABELS[decision.kind]}` : ''} · ${escapeHtml(requesterOf(decision))} · ${escapeHtml(decision.status === 'pending' ? '待决' : decision.status)}</span>
  </button>`;
}
function groupMarkup(title, list, selectedId) {
  if (list.length === 0) return '';
  return `<div class="decision-group" role="presentation"><div class="decision-group-head" role="presentation">${escapeHtml(title)} <span>${list.length}</span></div>${list.map((decision) => rowMarkup(decision, decision.id === selectedId)).join('')}</div>`;
}

export function mountDecisionsSidebar({ store, openDecision, onToast = () => undefined }) {
  const panel = document.querySelector('[data-sidebar-decisions]');
  const activity = document.querySelector('[data-activity="decisions"]');
  const sidebar = document.querySelector('[data-testid="workspace-sidebar"]');
  if (!panel) return { refresh: async () => null, focus: () => undefined };
  let list = [];
  let filter = 'all';
  let selectedId = '';
  let loading = false;
  let error = '';
  let lastActivity = '';
  const pendingCount = () => pendingOf(list).length;
  const blockingCount = () => pendingOf(list).filter((decision) => decision.blocking === true).length;
  const filtered = () => visibleOf(list, filter);
  const byId = (id) => list.find((decision) => decision.id === id) ?? null;
  const selected = () => byId(selectedId);

  const syncBadge = () => {
    const pending = pendingCount();
    const blocking = blockingCount();
    const badge = document.querySelector('[data-decisions-badge]');
    if (badge) {
      badge.textContent = String(pending);
      badge.dataset.count = String(pending);
      badge.hidden = pending === 0;
    }
    if (activity) activity.setAttribute('aria-label', `拍板，${pending} 个待决，${blocking} 个阻塞`);
    const userRow = activity?.querySelector('[data-decisions-badge]');
    if (userRow) userRow.hidden = pending === 0;
  };
  const syncPanel = () => {
    const active = store.getState().activity === 'decisions';
    panel.hidden = !active;
    if (active && sidebar) sidebar.setAttribute('aria-label', '拍板侧栏');
    lastActivity = store.getState().activity;
  };
  const focusSelected = () => {
    const target = panel.querySelector(`[data-decision-id="${CSS.escape(selectedId)}"]`);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'nearest' });
  };
  const render = () => {
    const visible = filtered();
    if (!visible.some((decision) => decision.id === selectedId)) selectedId = visible[0]?.id ?? '';
    const filterMarkup = FILTERS.map((item) => `<button class="decision-filter${filter === item.id ? ' is-active' : ''}" type="button" data-decision-filter="${item.id}" aria-pressed="${filter === item.id}">${item.label}</button>`).join('');
    let body = '';
    if (loading && list.length === 0) body = '<div class="decision-state" data-testid="decisions-loading">加载拍板列表…</div>';
    else if (error && list.length === 0) body = `<div class="decision-state is-error" data-testid="decisions-error" role="alert">${escapeHtml(error)}<button class="decision-retry" type="button" data-decision-retry>重试</button></div>`;
    else if (visible.length === 0) body = `<div class="decision-state" data-testid="decisions-empty">${filter === 'resolved' ? '暂无已决决策。' : filter === 'blocking' ? '暂无阻塞决策。' : '暂无待决决策。'}</div>`;
    else if (filter === 'all') {
      const blocking = visible.filter((decision) => decision.blocking === true);
      const later = visible.filter((decision) => decision.blocking !== true);
      body = `${blocking.length ? `<div class="decision-group-head" role="presentation">阻塞 <span>${blocking.length}</span></div>${blocking.map((decision) => rowMarkup(decision, decision.id === selectedId)).join('')}` : ''}${later.length ? `<div class="decision-group-head" role="presentation">可后置 <span>${later.length}</span></div>${later.map((decision) => rowMarkup(decision, decision.id === selectedId)).join('')}` : ''}`;
    } else body = visible.map((decision) => rowMarkup(decision, decision.id === selectedId)).join('');
    panel.innerHTML = `<div class="sidebar-decision-head"><div><div class="sidebar-heading" role="heading" aria-level="2">拍板</div><p class="sidebar-decision-stats" data-decision-stats>${pendingCount()} 待决 · ${blockingCount()} 阻塞</p></div><button class="sidebar-decision-refresh" type="button" data-decision-refresh aria-label="刷新拍板列表" title="刷新拍板列表">↻</button></div><div class="sidebar-decision-filters" data-decision-filters role="group" aria-label="拍板筛选">${filterMarkup}</div><div class="sidebar-decision-list" data-decision-list role="listbox" aria-label="决策列表">${body}</div><p class="decision-message" data-decision-sidebar-message role="status" aria-live="polite"></p>`;
    syncBadge();
    syncPanel();
  };
  const load = async () => {
    if (loading) return null;
    loading = true;
    error = '';
    render();
    try {
      const data = await api.getDecisions();
      list = listOf(data);
      loading = false;
      render();
      return data;
    } catch (loadError) {
      loading = false;
      error = `拍板列表加载失败：${loadError instanceof Error ? loadError.message : String(loadError)}`;
      render();
      return null;
    }
  };
  const open = (id) => {
    const decision = byId(id);
    if (!decision) return null;
    selectedId = id;
    render();
    const result = openDecision({
      kind: 'decision',
      type: 'decision',
      workspaceId: store.getState().currentWorkspaceId,
      decisionId: decision.id,
      title: `${decision.id} · ${decision.title}`,
    });
    if (result?.status === 'blocked' && result.reason === 'limit') onToast('最多打开 10 个 D-xxxx 页签，请先关闭一个');
    else if (result?.status === 'narrow') onToast('窗口过窄，无法在保留当前页面的同时打开 DecisionPage');
    return result;
  };
  const move = (delta) => {
    const rows = Array.from(panel.querySelectorAll('[data-decision-id]'));
    if (rows.length === 0) return;
    const current = rows.findIndex((row) => row.getAttribute('data-decision-id') === selectedId);
    const index = Math.max(0, current < 0 ? 0 : (current + delta + rows.length) % rows.length);
    selectedId = rows[index].getAttribute('data-decision-id') ?? '';
    render();
    focusSelected();
  };
  panel.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const filterButton = target.closest('[data-decision-filter]');
    if (filterButton) { filter = filterButton.getAttribute('data-decision-filter') ?? 'all'; render(); return; }
    if (target.closest('[data-decision-refresh]')) { void load(); return; }
    if (target.closest('[data-decision-retry]')) { void load(); return; }
    const row = target.closest('[data-decision-id]');
    if (row) open(row.getAttribute('data-decision-id') ?? '');
  });
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'j' || event.key === 'J') { event.preventDefault(); move(1); return; }
    if (event.key === 'ArrowUp' || event.key === 'k' || event.key === 'K') { event.preventDefault(); move(-1); return; }
    if (event.key === 'Enter') {
      const target = event.target instanceof Element ? event.target.closest('[data-decision-id]') : null;
      if (target) { event.preventDefault(); open(target.getAttribute('data-decision-id') ?? ''); }
    }
  });
  window.addEventListener('chorus:decision-resolved', () => { void load(); });
  store.subscribe(syncPanel);
  syncPanel();
  void load();
  return { refresh: load, focus: focusSelected, selected, load };
}
