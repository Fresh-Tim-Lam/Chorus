/** UI-65 拍板左栏：跨工作区聚合数据 + 工作区条/状态筛选两轴 + D 列表/键盘/DecisionPage。 */
import { escapeHtml } from '../../render-utils.js';
import { attachHorizontalWheel } from '../../ui/scroll/horizontal-wheel.js';
import { decisionsClient } from './decisions-client.js';
import { isTestDecision } from '../../../../contracts/decision/category-runtime.ts';
import { ALL_WORKSPACES, matchesStatus, workspaceStatusMessage, workspaceStripMarkup } from './workspace-strip.js';
import { onEvidenceRebound, onEvidenceReviewRequired } from './binding/evidence-rebind-bridge.js';

const FILTERS = [
  { id: 'all', label: '全部' },
  { id: 'blocking', label: '阻塞' },
  { id: 'later', label: '可后置' },
  { id: 'resolved', label: '已决' },
  { id: 'review', label: '需重审' },
  { id: 'test', label: '测试' },
];
const KIND_LABELS = { choose: '选择', approve: '批准', reject: '拒绝', request_changes: '修改' };

function riskLabel(decision) { return decision.risk?.level ? `风险 ${decision.risk.level}` : '风险未声明'; }
function requesterOf(decision) { return decision.requestedBy?.member ?? decision.requestedBy?.task ?? '—'; }
function keyOf(item) { return `${item.workspaceKey}:${item.decision.id}`; }
function rowTestId(decision) { return `decision-row-${decision.id}`; }

function rowMarkup(item, selected) {
  const decision = item.decision;
  const blocking = decision.blocking === true;
  const offline = item.workspaceOnline !== true;
  const review = decision.evidenceReviewState === 're-review';
  return `<button class="decision-row${selected ? ' is-selected' : ''}${blocking ? ' is-blocking' : ''}" type="button" role="option" aria-selected="${selected}" tabindex="${selected ? '0' : '-1'}" data-decision-id="${escapeHtml(decision.id)}" data-decision-key="${escapeHtml(keyOf(item))}" data-workspace-id="${escapeHtml(item.workspaceId)}" data-workspace-key="${escapeHtml(item.workspaceKey)}" data-testid="${escapeHtml(rowTestId(decision))}">
    <span class="decision-row-head"><span class="decision-row-id">${escapeHtml(decision.id)}</span><span class="decision-row-workspace${offline ? ' is-offline' : ''}" title="${escapeHtml(item.workspaceName)}">${escapeHtml(item.workspaceName)}${offline ? ' · 离线' : ''}</span>${blocking ? '<span class="decision-row-tag is-blocking">阻塞</span>' : '<span class="decision-row-tag">可后置</span>'}${isTestDecision(decision) ? '<span class="decision-row-tag is-test">测试</span>' : ''}${review ? '<span class="decision-row-tag is-review" data-decision-review-badge>需重审</span>' : ''}<span class="decision-row-risk">${escapeHtml(riskLabel(decision))}</span></span>
    <span class="decision-row-title">${escapeHtml(decision.title)}</span>
    <span class="decision-row-meta">${escapeHtml(decision.kind)}${KIND_LABELS[decision.kind] ? ` · ${KIND_LABELS[decision.kind]}` : ''} · ${escapeHtml(requesterOf(decision))} · ${escapeHtml(decision.status === 'pending' ? '待决' : decision.status)}</span>
  </button>`;
}

export function mountDecisionsSidebar({ store, openDecision, onToast = () => undefined }) {
  const panel = document.querySelector('[data-sidebar-decisions]');
  const activity = document.querySelector('[data-activity="decisions"]');
  const sidebar = document.querySelector('[data-testid="workspace-sidebar"]');
  if (!panel) return { refresh: async () => null, focus: () => undefined };
  let snapshot = null;
  let items = [];
  let workspaces = [];
  let activeWorkspaceId = '';
  let selectedWorkspace = ALL_WORKSPACES;
  let filter = 'all';
  let selectedKey = '';
  let loading = false;
  let error = '';
  let detachWorkspaceWheel = () => undefined;
  const pendingItems = () => items.filter((item) => item.decision.status === 'pending' && !isTestDecision(item.decision));
  const blockingItems = () => pendingItems().filter((item) => item.decision.blocking === true);
  const reviewItems = () => items.filter((item) => !isTestDecision(item.decision) && item.decision.evidenceReviewState === 're-review');
  const workspaceFor = (key) => workspaces.find((workspace) => workspace.workspaceKey === key) ?? null;
  const selectedWorkspaceMeta = () => workspaceFor(selectedWorkspace);
  const selectedItems = () => selectedWorkspace === ALL_WORKSPACES ? items : items.filter((item) => item.workspaceKey === selectedWorkspace);
  const visibleItems = (source = selectedItems()) => source.filter((item) => matchesStatus(item.decision, filter));
  const byKey = (key) => items.find((item) => keyOf(item) === key) ?? null;
  const selectedItem = () => byKey(selectedKey);

  const syncBadge = () => {
    const pending = pendingItems().length;
    const blocking = blockingItems().length;
    const badge = document.querySelector('[data-decisions-badge]');
    if (badge) { badge.textContent = String(pending); badge.dataset.count = String(pending); badge.hidden = pending === 0; }
    const review = reviewItems().length;
    if (activity) activity.setAttribute('aria-label', `拍板，${pending} 个待决，${blocking} 个阻塞，${review} 个需重审`);
  };
  const syncPanel = () => {
    const active = store.getState().activity === 'decisions';
    panel.hidden = !active;
    if (active && sidebar) sidebar.setAttribute('aria-label', '拍板侧栏');
  };
  const focusSelected = () => {
    const target = panel.querySelector(`[data-decision-key="${CSS.escape(selectedKey)}"]`);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'nearest' });
  };
  const announce = (text) => {
    const node = panel.querySelector('[data-decision-workspace-message]');
    if (node) node.textContent = text;
  };
  const render = () => {
    const source = selectedItems();
    const visible = visibleItems(source);
    if (visible.length > 0 && !visible.some((item) => keyOf(item) === selectedKey)) selectedKey = keyOf(visible[0]);
    if (visible.length === 0) selectedKey = '';
    const selectedMeta = selectedWorkspaceMeta();
    const filterMarkup = FILTERS.map((item) => `<button class="decision-filter${filter === item.id ? ' is-active' : ''}" type="button" data-decision-filter="${item.id}" aria-pressed="${filter === item.id}">${item.label}</button>`).join('');
    let body = '';
    if (loading && items.length === 0) body = '<div class="decision-state" data-testid="decisions-loading">加载拍板列表…</div>';
    else if (error && items.length === 0) body = `<div class="decision-state is-error" data-testid="decisions-error" role="alert">${escapeHtml(error)}<button class="decision-retry" type="button" data-decision-retry>重试</button></div>`;
    else if (selectedWorkspace !== ALL_WORKSPACES && selectedMeta?.daemonStatus === 'unreadable') body = `<div class="decision-state is-error" data-testid="decisions-unreadable" role="alert">工作区「${escapeHtml(selectedMeta.workspaceName)}」不可读，无法显示拍板。</div>`;
    else if (selectedWorkspace !== ALL_WORKSPACES && selectedMeta?.daemonStatus === 'conflict') body = `<div class="decision-state is-error" data-testid="decisions-conflict" role="alert">工作区「${escapeHtml(selectedMeta.workspaceName)}」ID 冲突，不合并、不可拍板。</div>`;
    else if (visible.length === 0) body = `<div class="decision-state" data-testid="decisions-empty">${filter === 'resolved' ? '暂无已决决策。' : filter === 'blocking' ? '暂无阻塞决策。' : filter === 'test' ? '暂无测试拍板。' : filter === 'review' ? '暂无需重审决策。' : '暂无待决决策。'}</div>`;
    else if (filter === 'all') {
      const blocking = visible.filter((item) => item.decision.blocking === true);
      const later = visible.filter((item) => item.decision.blocking !== true);
      body = `${blocking.length ? `<div class="decision-group-head" role="presentation">阻塞 <span>${blocking.length}</span></div>${blocking.map((item) => rowMarkup(item, keyOf(item) === selectedKey)).join('')}` : ''}${later.length ? `<div class="decision-group-head" role="presentation">可后置 <span>${later.length}</span></div>${later.map((item) => rowMarkup(item, keyOf(item) === selectedKey)).join('')}` : ''}`;
    } else body = visible.map((item) => rowMarkup(item, keyOf(item) === selectedKey)).join('');
    const statsUnavailable = selectedWorkspace !== ALL_WORKSPACES && (selectedMeta?.daemonStatus === 'unreadable' || selectedMeta?.daemonStatus === 'conflict');
    const statsPending = statsUnavailable ? '—' : selectedWorkspace === ALL_WORKSPACES ? pendingItems().length : pendingItems().filter((item) => item.workspaceKey === selectedWorkspace).length;
    const statsBlocking = statsUnavailable ? '—' : selectedWorkspace === ALL_WORKSPACES ? blockingItems().length : blockingItems().filter((item) => item.workspaceKey === selectedWorkspace).length;
    const statsReview = statsUnavailable ? '—' : selectedWorkspace === ALL_WORKSPACES ? reviewItems().length : reviewItems().filter((item) => item.workspaceKey === selectedWorkspace).length;
    const workspaceStrip = workspaceStripMarkup({ workspaces, items, filter, selectedKey: selectedWorkspace, activeWorkspaceId });
    panel.innerHTML = `<div class="sidebar-decision-head"><div><div class="sidebar-heading" role="heading" aria-level="2">拍板</div><p class="sidebar-decision-stats" data-decision-stats>${statsPending} 待决 · ${statsBlocking} 阻塞 · ${statsReview} 需重审</p></div><button class="sidebar-decision-refresh" type="button" data-decision-refresh aria-label="刷新拍板列表" title="刷新拍板列表">↻</button></div>${workspaceStrip}<div class="sidebar-decision-filters" data-decision-filters role="group" aria-label="拍板筛选">${filterMarkup}</div><div class="sidebar-decision-list" data-decision-list role="listbox" aria-label="决策列表">${body}</div><p class="decision-message" data-decision-sidebar-message role="status" aria-live="polite"></p>`;
    syncBadge();
    syncPanel();
    detachWorkspaceWheel();
    detachWorkspaceWheel = attachHorizontalWheel(panel.querySelector('[data-decision-workspaces]'));
    if (selectedWorkspace !== ALL_WORKSPACES) announce(workspaceStatusMessage(selectedMeta));
  };
  const load = async () => {
    if (loading) return null;
    loading = true;
    error = '';
    render();
    try {
      snapshot = await decisionsClient.listAll();
      items = Array.isArray(snapshot?.items) ? snapshot.items : [];
      workspaces = Array.isArray(snapshot?.workspaces) ? snapshot.workspaces : [];
      activeWorkspaceId = typeof snapshot?.activeWorkspaceId === 'string' ? snapshot.activeWorkspaceId : '';
      if (selectedWorkspace !== ALL_WORKSPACES && !workspaceFor(selectedWorkspace)) selectedWorkspace = ALL_WORKSPACES;
      loading = false;
      render();
      return snapshot;
    } catch (loadError) {
      loading = false;
      error = `拍板列表加载失败：${loadError instanceof Error ? loadError.message : String(loadError)}`;
      render();
      return null;
    }
  };
  const open = (key) => {
    const item = byKey(key);
    if (!item) return null;
    selectedKey = key;
    render();
    const decision = item.decision;
    const result = openDecision({
      kind: 'decision',
      type: 'decision',
      workspaceId: item.workspaceId,
      decisionId: decision.id,
      title: `${item.workspaceName} · ${decision.id} · ${decision.title}`,
    });
    if (result?.status === 'blocked' && result.reason === 'limit') onToast('最多打开 10 个 D-xxxx 页签，请先关闭一个');
    else if (result?.status === 'narrow') onToast('窗口过窄，无法在保留当前页面的同时打开 DecisionPage');
    return result;
  };
  const move = (delta) => {
    const rows = Array.from(panel.querySelectorAll('[data-decision-key]'));
    if (rows.length === 0) return;
    const current = rows.findIndex((row) => row.getAttribute('data-decision-key') === selectedKey);
    const index = Math.max(0, current < 0 ? 0 : (current + delta + rows.length) % rows.length);
    selectedKey = rows[index].getAttribute('data-decision-key') ?? '';
    render();
    focusSelected();
  };
  const chooseWorkspace = (workspaceKey) => {
    selectedWorkspace = workspaceKey;
    selectedKey = '';
    render();
    announce(workspaceKey === ALL_WORKSPACES ? '已切换到全部工作区' : workspaceStatusMessage(selectedWorkspaceMeta()) || `已切换到工作区「${selectedWorkspaceMeta()?.workspaceName ?? workspaceKey}」`);
    panel.querySelector(`[data-decision-workspace="${CSS.escape(workspaceKey)}"]`)?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    panel.querySelector(`[data-decision-workspace="${CSS.escape(workspaceKey)}"]`)?.focus({ preventScroll: true });
  };
  const moveWorkspaceFocus = (event, step) => {
    const buttons = Array.from(panel.querySelectorAll('[data-decision-workspace]'));
    if (buttons.length === 0) return false;
    const current = buttons.indexOf(document.activeElement);
    const next = step === 'first' ? 0 : step === 'last' ? buttons.length - 1 : (current + step + buttons.length) % buttons.length;
    buttons[next]?.focus();
    buttons[next]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    event.preventDefault();
    return true;
  };
  panel.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const workspaceButton = target.closest('[data-decision-workspace]');
    if (workspaceButton) { chooseWorkspace(workspaceButton.getAttribute('data-decision-workspace') ?? ALL_WORKSPACES); return; }
    const filterButton = target.closest('[data-decision-filter]');
    if (filterButton) { filter = filterButton.getAttribute('data-decision-filter') ?? 'all'; render(); return; }
    if (target.closest('[data-decision-refresh]')) { void load(); return; }
    if (target.closest('[data-decision-retry]')) { void load(); return; }
    const row = target.closest('[data-decision-key]');
    if (row) open(row.getAttribute('data-decision-key') ?? '');
  });
  panel.addEventListener('keydown', (event) => {
    if (event.target instanceof Element && event.target.closest('[data-decision-workspace]')) {
      const button = event.target.closest('[data-decision-workspace]');
      if (event.key === 'ArrowRight') { moveWorkspaceFocus(event, 1); return; }
      if (event.key === 'ArrowLeft') { moveWorkspaceFocus(event, -1); return; }
      if (event.key === 'Home') { moveWorkspaceFocus(event, 'first'); return; }
      if (event.key === 'End') { moveWorkspaceFocus(event, 'last'); return; }
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); chooseWorkspace(button.getAttribute('data-decision-workspace') ?? ALL_WORKSPACES); return; }
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'j' || event.key === 'J') { event.preventDefault(); move(1); return; }
    if (event.key === 'ArrowUp' || event.key === 'k' || event.key === 'K') { event.preventDefault(); move(-1); return; }
    if (event.key === 'Enter') {
      const target = event.target instanceof Element ? event.target.closest('[data-decision-key]') : null;
      if (target) { event.preventDefault(); open(target.getAttribute('data-decision-key') ?? ''); }
    }
  });
  window.addEventListener('chorus:decision-resolved', () => { void load(); });
  window.addEventListener('chorus:decision-edited', () => { void load(); });
  onEvidenceRebound(() => { void load(); });
  onEvidenceReviewRequired(() => { void load(); });
  store.subscribe(syncPanel);
  syncPanel();
  void load();
  return { refresh: load, focus: focusSelected, selected: selectedItem, load };
}
