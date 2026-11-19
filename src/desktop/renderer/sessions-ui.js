/**
 * Sessions 交互（task-79 / UI-17..20）：runtime-only run 列表、轮询、筛选/深链、composer、context 折叠、Advanced。
 * 只用现有 commands/queue/messages/pending decisions API；不建消息存储、不伪造 streaming。
 */
import { api } from './api.js';
import { renderSessionsScreen } from './sessions-view.js';
import { buildSessions, filterCounts, filterSessions, normalizeSelectedId, selectSession } from './sessions-model.js';
import { getLayout, updateLayout } from './ui/layout-ui.js';

const POLL_INTERVAL_MS = 1500;
const POLL_MAX_ATTEMPTS = 120;

let mountedRoot = null;
let controller = null;
let pollTimer = null;
let pollAttempts = 0;
let state = null;

function activeElementInfo() {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return null;
  const testid = active.getAttribute('data-testid');
  if (!testid) return null;
  const input = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement ? active : null;
  return { testid, start: input?.selectionStart ?? 0, end: input?.selectionEnd ?? 0 };
}

function render() {
  if (!mountedRoot || !state) return;
  const focus = activeElementInfo();
  const sessions = buildSessions(state.commands, state.queue, state.decisions);
  const selected = selectSession(sessions, state.selectedId);
  const filteredSessions = filterSessions(sessions, state.filter);
  state.sessions = sessions;
  state.selected = selected;
  mountedRoot.innerHTML = renderSessionsScreen({
    sessions,
    filteredSessions,
    selected,
    selectedId: selected?.id ?? null,
    filter: state.filter,
    counts: filterCounts(sessions),
    queue: state.queue,
    queueError: state.queueError,
    decisionsError: state.decisionsError,
    listError: state.listError,
    contextCollapsed: state.contextCollapsed,
    listCollapsed: state.listCollapsed,
    listWidth: getLayout().sessionsListWidth,
    contextWidth: getLayout().sessionsContextWidth,
    composerValue: state.composerValue,
    composerStatus: state.composerStatus,
    composerTone: state.composerTone,
    submitting: state.submitting,
    advancedCommands: state.commands,
    now: Date.now(),
  });
  const contextToggle = mountedRoot.querySelector('[data-resizer="sessions-context"]');
  if (contextToggle) contextToggle.setAttribute('aria-valuenow', state.contextCollapsed ? '0' : String(getLayout().sessionsContextWidth));
  const listToggle = mountedRoot.querySelector('[data-resizer="sessions-list"]');
  if (listToggle) listToggle.setAttribute('aria-valuenow', state.listCollapsed ? '0' : String(getLayout().sessionsListWidth));
  if (focus) {
    const input = mountedRoot.querySelector(`[data-testid="${focus.testid}"]`);
    if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) {
      input.focus();
      try { input.setSelectionRange(focus.start, focus.end); } catch { /* ignore */ }
    }
  }
}

function resolvedSelection(sessions) {
  const selected = selectSession(sessions, state.selectedId);
  if (selected) return selected.id;
  if (state.routeParam === null && sessions.length > 0) return sessions[0].id;
  return null;
}

function applySelection() {
  if (!state) return;
  const sessions = buildSessions(state.commands, state.queue, state.decisions);
  const selectedId = resolvedSelection(sessions);
  if (selectedId && selectedId !== state.selectedId) {
    state.selectedId = selectedId;
    updateLayout({ sessionsSelectedId: selectedId });
  }
}

function syncHash(id) {
  if (!id) return;
  const target = `#/sessions/${encodeURIComponent(id)}`;
  if (window.location.hash !== target) window.history.replaceState(null, '', target);
}

function selectById(id) {
  const normalized = normalizeSelectedId(id);
  const sessions = state?.sessions ?? [];
  if (!normalized || !selectSession(sessions, normalized)) return;
  state.selectedId = normalized;
  state.routeParam = normalized;
  updateLayout({ sessionsSelectedId: normalized });
  syncHash(normalized);
  render();
}

async function refreshData() {
  if (!state) return;
  const [commands, queue, decisions] = await Promise.allSettled([api.getCommands(), api.getRuntimeQueue(), api.getDecisions('pending')]);
  if (!state) return;
  if (commands.status === 'fulfilled' && Array.isArray(commands.value)) {
    state.commands = commands.value;
    state.listError = null;
  } else if (state.commands.length === 0) {
    state.listError = '会话列表加载失败';
  }
  if (queue.status === 'fulfilled') { state.queue = queue.value; state.queueError = false; } else state.queueError = true;
  if (decisions.status === 'fulfilled') {
    state.decisions = Array.isArray(decisions.value?.decisions) ? decisions.value.decisions : [];
    state.decisionsError = false;
  } else state.decisionsError = true;
  applySelection();
  render();
  ensurePolling();
}

function stopPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}

function ensurePolling() {
  const hasLive = (state?.sessions ?? []).some((session) => session.state === 'active' || session.state === 'waiting');
  if (!hasLive) { stopPolling(); pollAttempts = 0; return; }
  if (pollTimer) return;
  pollAttempts = 0;
  pollTimer = setInterval(() => {
    if (!state || document.hidden) return;
    pollAttempts += 1;
    if (pollAttempts > POLL_MAX_ATTEMPTS) {
      stopPolling();
      state.composerStatus = '结果稍后刷新（轮询上限 3 分钟）';
      state.composerTone = 'warn';
      render();
      return;
    }
    void refreshData();
  }, POLL_INTERVAL_MS);
}

function setComposerStatus(text, tone) {
  if (!state) return;
  state.composerStatus = text;
  state.composerTone = tone;
  const node = mountedRoot?.querySelector('[data-session-composer-status]');
  if (node) { node.textContent = text; node.dataset.tone = tone; }
}

async function sendText(text, actor = 'user') {
  if (!state || state.submitting) return;
  const trimmed = text.trim();
  if (trimmed === '') { setComposerStatus('消息不能为空', 'error'); return; }
  if (trimmed.length > 4000) { setComposerStatus('消息超过 4000 字符', 'error'); return; }
  state.submitting = true;
  setComposerStatus('发送到运行时…', 'pending');
  render();
  try {
    const result = await api.postRuntimeMessage(trimmed, actor);
    state.composerValue = '';
    state.selectedId = result.commandId;
    state.routeParam = result.commandId;
    state.submitting = false;
    updateLayout({ sessionsSelectedId: result.commandId });
    syncHash(result.commandId);
    setComposerStatus(`已${result.status === 'running' ? '开始' : '入队'} ${result.commandId} · queue depth ${result.depth}`, 'ok');
    await refreshData();
    render();
    mountedRoot?.querySelector('[data-testid="session-input"]')?.focus();
  } catch (error) {
    state.submitting = false;
    setComposerStatus(`发送失败：${error instanceof Error ? error.message : String(error)}`, 'error');
    render();
    mountedRoot?.querySelector('[data-testid="session-input"]')?.focus();
  }
}

function retry(commandId) {
  const command = state?.commands.find((item) => item.id === commandId);
  if (!command) { setComposerStatus(`找不到 ${commandId}，无法重试`, 'error'); return; }
  void sendText(command.text, command.actor ?? 'user');
}

function bindEvents(root) {
  controller = new AbortController();
  const { signal } = controller;
  root.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const item = target.closest('[data-testid="sessions-list-item"]');
    if (item) { selectById(item.getAttribute('data-command-id') ?? ''); return; }
    const filter = target.closest('[data-session-filter]');
    if (filter) { state.filter = filter.getAttribute('data-session-filter') ?? 'all'; render(); return; }
    const action = target.closest('[data-action]')?.getAttribute('data-action');
    if (action === 'session-refresh' || target.closest('[data-testid="session-refresh"]')) { void refreshData(); return; }
    if (action === 'session-retry') { retry(target.closest('[data-action="session-retry"]')?.getAttribute('data-command-id') ?? ''); return; }
    if (action === 'session-context-toggle') {
      state.contextCollapsed = !state.contextCollapsed;
      updateLayout({ sessionsContextCollapsed: state.contextCollapsed });
      render();
      return;
    }
    if (action === 'session-list-toggle') { state.listCollapsed = !state.listCollapsed; render(); return; }
  }, { signal });
  root.addEventListener('submit', (event) => {
    const form = event.target instanceof Element ? event.target.closest('[data-session-composer]') : null;
    if (!form) return;
    event.preventDefault();
    void sendText(state?.composerValue ?? '');
  }, { signal });
  root.addEventListener('input', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLTextAreaElement) || target.getAttribute('data-testid') !== 'session-input') return;
    state.composerValue = target.value;
    const send = root.querySelector('[data-testid="session-send"]');
    if (send) send.disabled = state.submitting || target.value.trim() === '';
  }, { signal });
  window.addEventListener('resize', () => {
    if (!state) return;
    if (window.innerWidth < 1200 && !state.contextCollapsed) { state.contextCollapsed = true; updateLayout({ sessionsContextCollapsed: true }); render(); }
    if (window.innerWidth <= 960 && !state.listCollapsed) { state.listCollapsed = true; render(); }
  }, { signal });
  root.addEventListener('keydown', (event) => {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement && target.getAttribute('data-testid') === 'session-input' && (event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void sendText(target.value);
      return;
    }
    if (!(target instanceof Element) || !target.closest('[data-testid="sessions-list"]')) return;
    const items = [...root.querySelectorAll('[data-testid="sessions-list-item"]')];
    if (items.length === 0) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const index = items.indexOf(document.activeElement);
      let next = index;
      if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = items.length - 1;
      else if (event.key === 'ArrowDown') next = Math.min(items.length - 1, Math.max(0, index + 1));
      else next = Math.max(0, index - 1);
      items[next]?.focus();
      return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && target.closest('[data-testid="sessions-list-item"]')) {
      const item = target.closest('[data-testid="sessions-list-item"]');
      selectById(item?.getAttribute('data-command-id') ?? '');
    }
  }, { signal });
}

export function destroySessionsScreen() {
  stopPolling();
  controller?.abort();
  controller = null;
  mountedRoot = null;
  state = null;
}

/** 返回 destroy，供 app.js 在切屏时清理 timer/listeners。 */
export function mountSessionsScreen(root, commands, param) {
  destroySessionsScreen();
  mountedRoot = root;
  const stored = normalizeSelectedId(getLayout().sessionsSelectedId);
  const routeParam = normalizeSelectedId(param);
  let contextCollapsed = getLayout().sessionsContextCollapsed === true;
  if (window.innerWidth < 1200) contextCollapsed = true;
  state = {
    commands: Array.isArray(commands) ? commands : [],
    queue: null,
    decisions: [],
    sessions: [],
    selected: null,
    selectedId: routeParam ?? stored ?? null,
    routeParam,
    filter: 'all',
    listCollapsed: window.innerWidth <= 960,
    contextCollapsed,
    composerValue: '',
    composerStatus: '',
    composerTone: 'neutral',
    submitting: false,
    listError: null,
    queueError: false,
    decisionsError: false,
  };
  if (contextCollapsed !== getLayout().sessionsContextCollapsed) updateLayout({ sessionsContextCollapsed: contextCollapsed });
  applySelection();
  state.contextCollapsed = getLayout().sessionsContextCollapsed === true;
  render();
  bindEvents(root);
  void refreshData();
  return destroySessionsScreen;
}
