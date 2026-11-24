/**
 * UI-25/29 最小壳入口：activity bar + Workspace 侧栏 + 动态 tabs/双 pane + 架构占位。
 * 所有 shell/selection/workspace 状态在 ShellState；DOM 只渲染和 dispatch。
 */
import { icon } from '../ui/primitives.js';
import { escapeHtml } from '../render-utils.js';
import { mountFileTree } from '../ui/files-tree.js';
import { mountAgentList } from './agent-list.js';
import { mountDecisionsSidebar } from './decisions/decisions-sidebar.js'; import { mountTasksSidebar } from './tasks/task-sidebar.js';
import { mountSidebarToggle } from './sidebar-toggle.js';
import { mountTabManager } from './tabs-view.js';
import { mountSurfaceController } from './surface/surface-controller.js';
import { actions, activeTab, createShellStore } from './state/index.js';
const ARCHITECTURE_ICON = '<svg class="c-icon c-icon--20" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 3.2v3.1M4.8 16.8v-3.1M15.2 16.8v-3.1M10 6.3 4.8 13.7M10 6.3l5.2 7.4" stroke="currentColor" stroke-width="1.3"/><circle cx="10" cy="2.7" r="1.6" stroke="currentColor" stroke-width="1.3"/><circle cx="4.8" cy="17.3" r="1.6" stroke="currentColor" stroke-width="1.3"/><circle cx="15.2" cy="17.3" r="1.6" stroke="currentColor" stroke-width="1.3"/></svg>';
const shell = document.querySelector('.shell');
const activityButtons = Array.from(document.querySelectorAll('[data-activity]'));
const sidebarTabs = Array.from(document.querySelectorAll('[data-sidebar-tab]'));
const sidebarTabsBar = document.querySelector('.sidebar-tabs');
const sidebarPanels = Array.from(document.querySelectorAll('[data-sidebar-panel]'));
const architecturePanel = document.querySelector('[data-sidebar-architecture]'); const dataPanel = document.querySelector('[data-sidebar-data]'); const modelPanel = document.querySelector('[data-sidebar-model]'); const intentPanel = document.querySelector('[data-sidebar-intent]'); const intentListHost = document.querySelector('[data-intent-list]');
const workspaceSidebar = document.querySelector('.workspace-sidebar'), workspaceListHost = document.querySelector('[data-workspace-list-host]');
const agentHost = document.querySelector('[data-testid="agent-list-host"]');
const fileHost = document.querySelector('[data-testid="sidebar-file-tree"]');
const regionElements = { A: document.querySelector('[data-region="A"]'), B: document.querySelector('[data-region="B"]') };
const tabListElements = { A: document.querySelector('[data-region-tabs="A"]'), B: document.querySelector('[data-region-tabs="B"]') };
const contentElements = { A: document.querySelector('[data-region-content="A"]'), B: document.querySelector('[data-region-content="B"]') };
const appState = window.__CHORUS_STATE__ ?? {};
const workspace = { id: appState.workspaceId ?? 'chorus', name: appState.workspaceName ?? appState.workspaceId ?? 'Chorus' };
const store = createShellStore({ workspaceId: workspace.id, workspaceName: workspace.name, workspaceList: [{ id: workspace.id, name: workspace.name, current: true }, { id: 'atlas', name: 'Atlas', current: false }], uiV07: true, uiV09: true, singletonPages: true });
store.dispatch(actions.pageEnable());
const getState = () => store.getState();
const NARROW = '(max-width: 960px)'; const SPLIT_MIN = 900;
const LEGACY_RETIRED = new Set(['tasks', 'team', 'timeline']);
let toastTimer = 0;
let fileTree = null; let agentList = null;
let fileTreeWorkspaceId = null;
let fileTreeAgentContextId = null;
const initialHash = window.location.hash;
function isNarrow() { return typeof window.matchMedia === 'function' && window.matchMedia(NARROW).matches; }
function isSplitNarrow() { return typeof window.matchMedia === 'function' && window.matchMedia(`(max-width: ${SPLIT_MIN}px)`).matches; }
function renderActivity() {
  const activity = getState().activity;
  for (const button of activityButtons) {
    const active = button.dataset.activity === activity;
    button.classList.toggle('is-active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  if (shell) shell.dataset.mode = activity;
}
function workspaceFor(workspaceId = getState().currentWorkspaceId) { return getState().workspaceList.find((workspace) => workspace.id === workspaceId) ?? { id: workspaceId, name: workspaceId, current: true }; }
function renderWorkspaceList() {
  if (!workspaceListHost) return;
  const focused = workspaceListHost.contains(document.activeElement) ? document.activeElement.closest('[data-workspace-id]')?.getAttribute('data-workspace-id') : null;
  const state = getState();
  const activeTabItem = activeTab(state);
  const activeId = activeTabItem?.kind === 'architecture' ? activeTabItem.workspaceId : null;
  workspaceListHost.innerHTML = state.workspaceList.map((workspace) => {
    const current = workspace.current ? ' is-current' : '';
    const active = workspace.id === activeId ? ' is-active' : '';
    const aria = workspace.id === activeId ? ' aria-current="page"' : workspace.current ? ' aria-current="true"' : '';
    return `<button class="workspace-row${current}${active}" type="button" data-workspace-id="${escapeHtml(workspace.id)}" data-testid="workspace-row-${escapeHtml(workspace.id)}"${aria}><span>${escapeHtml(workspace.name)}</span><span class="workspace-badge">${workspace.current ? 'current' : ''}</span></button>`;
  }).join('') || '<div class="workspace-empty" data-testid="workspace-list-empty">暂无工作区</div>';
  if (focused) workspaceListHost.querySelector(`[data-workspace-id="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
}
function renderIntentList() {
  if (!intentListHost) return;
  const state = getState();
  if (state.surface?.kind !== 'contract') {
    intentListHost.innerHTML = '<div class="sidebar-placeholder-empty" data-testid="intent-empty"><strong>暂无契约</strong><span>当前没有可展示的契约。</span></div>';
    return;
  }
  const contractId = state.surface.contractId ?? 'mainstate-ia-v07';
  intentListHost.innerHTML = `<button class="workspace-row is-active" type="button" data-intent-id="${escapeHtml(contractId)}" data-testid="intent-row-${escapeHtml(contractId)}" aria-current="page"><span>${escapeHtml(contractId)}</span><span class="workspace-badge">current</span></button>`;
}
function renderSidebar() {
  const state = getState();
  const sidebar = state.sidebar;
  const activity = state.activity;
  const architecture = activity === 'architecture';
  const intent = activity === 'intent';
  const browsing = activity !== 'workspace';
  if (sidebarTabsBar) sidebarTabsBar.hidden = browsing;
  if (architecturePanel) architecturePanel.hidden = !architecture;
  if (dataPanel) dataPanel.hidden = activity !== 'data';
  if (modelPanel) modelPanel.hidden = activity !== 'model';
  if (intentPanel) intentPanel.hidden = !intent;
  for (const button of sidebarTabs) {
    const active = button.dataset.sidebarTab === sidebar.tab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
  }
  for (const panel of sidebarPanels) panel.hidden = browsing || panel.dataset.sidebarPanel !== sidebar.tab;
  if (architecture) renderWorkspaceList();
  if (intent) renderIntentList();
  workspaceSidebar?.setAttribute('aria-label', ({ architecture: 'Agent Architecture 工作区', data: '数据侧栏', model: '模型侧栏', intent: '契约侧栏' })[activity] ?? '工作区侧栏');
  sidebarToggle?.render();
}
function focusActiveSidebar() {
  const state = getState();
  if ((sidebarToggle?.isCollapsed() ?? state.sidebar.collapsed) || !workspaceSidebar) return;
  if (state.activity === 'architecture') {
    workspaceListHost?.querySelector('.workspace-row.is-active, .workspace-row[aria-current="true"], .workspace-row')?.focus();
    return;
  }
  if (state.activity === 'intent') { intentListHost?.querySelector('button')?.focus(); return; }
  if (state.activity !== 'workspace') return;
  sidebarTabs.find((button) => button.dataset.sidebarTab === state.sidebar.tab)?.focus();
}
function setActivity(mode, { fromClick = false } = {}) {
  const focusInSidebar = Boolean(document.activeElement && workspaceSidebar?.contains(document.activeElement)), wasCollapsed = sidebarToggle?.isCollapsed() ?? getState().sidebar.collapsed, forced = sidebarToggle?.isForced() ?? false;
  store.dispatch(actions.activitySelect(mode));
  if (fromClick && wasCollapsed) forced ? showToast('窄窗自动折叠；放大窗口后可展开左栏') : store.dispatch(actions.sidebarToggle());
  if (focusInSidebar) focusActiveSidebar();
}
function setSidebarTab(tab) {
  store.dispatch(actions.sidebarTabSelect(tab));
  renderSidebar();
  if (getState().activity === 'workspace' && getState().sidebar.tab === 'files') ensureFileTree();
}
function showToast(message) {
  document.querySelector('[data-testid="shell-toast"]')?.remove();
  const toast = document.createElement('div');
  toast.className = 'shell-toast';
  toast.dataset.testid = 'shell-toast';
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  document.body.append(toast);
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.remove(), 3200);
}
const sidebarToggle = mountSidebarToggle({ toggle: document.querySelector('[data-activity-sidebar-toggle]'), shell, getCollapsed: () => getState().sidebar.collapsed, onToggle: () => store.dispatch(actions.sidebarToggle()), onExpandFocus: () => focusActiveSidebar(), onToast: showToast });
function setHash(mode) {
  const target = mode === 'architecture' ? '#/architecture' : '#/workspace';
  if (window.location.hash !== target) window.history.replaceState(null, '', target);
}
function openItem(item) {
  const result = tabs.open(item);
  window.dispatchEvent(new CustomEvent('chorus:open-tab', { detail: item }));
  return result;
}
function exposeShellApi() {
  window.__CHORUS_SHELL__ = {
    open: openItem,
    mode: () => getState().activity,
    sidebarTab: () => getState().sidebar.tab,
    layout: getState,
    state: getState,
    dispatch: (action) => store.dispatch(action),
    switchWorkspace: (workspaceId) => { const result = store.dispatch(actions.workspaceSelect(workspaceId)); if (result.status === 'conflict') showToast('active Agent 的 workspace 优先；请先离开 Agent 再切换工作区'); return result; },
  };
}
function ensureFileTree() {
  if (!fileHost) return;
  const state = getState();
  const workspace = workspaceFor(state.fileTree.workspaceId);
  const agentContextId = state.agentContext?.agentId ?? null;
  if (fileTreeWorkspaceId === workspace.id && fileTreeAgentContextId === agentContextId) return;
  fileTree?.destroy?.();
  fileTree = null;
  fileHost.innerHTML = '';
  const available = workspace.id === state.currentWorkspaceId;
  if (!available) {
    fileHost.innerHTML = `<div class="file-tree-state file-tree-unavailable" data-testid="file-tree-workspace-unavailable"><strong>${escapeHtml(workspace.name)} 文件树未接入</strong><span>当前 Agent 来自 ${escapeHtml(workspace.id)} workspace；后端仅提供当前 workspace 文件树，不伪造文件。离开该 Agent 后回到 ${escapeHtml(state.currentWorkspaceId)}。</span></div>`;
  } else {
    fileTree = mountFileTree(fileHost, {
      rootName: workspace.name,
      hideRoot: true,
      onFileSelect: (filePath) => openItem({ kind: 'file', path: filePath, workspaceId: getState().fileTree.workspaceId, title: filePath.split('/').pop() || filePath }),
    });
  }
  fileTreeWorkspaceId = workspace.id;
  fileTreeAgentContextId = agentContextId;
}

function refreshFileTreeContext() {
  const state = getState();
  const workspace = workspaceFor(state.fileTree.workspaceId);
  const agentContextId = state.agentContext?.agentId ?? null;
  if (workspace.id === fileTreeWorkspaceId && agentContextId === fileTreeAgentContextId) return;
  ensureFileTree();
}

function routeFromHash(hash = window.location.hash) {
  const raw = hash.replace(/^#/, '').replace(/^\/+/, '').split(/[?#]/)[0];
  const [first = '', second = ''] = raw.split('/');
  if (first === 'architecture') return { mode: 'architecture' };
  if (first === 'files' || (first === 'workspace' && second === 'files')) return { mode: 'workspace', sidebarTab: 'files' };
  if (first === 'sessions' || first === 'command') return { mode: 'workspace', sidebarTab: 'agent' };
  if (LEGACY_RETIRED.has(first)) return { mode: 'workspace', sidebarTab: 'agent', retired: true };
  return { mode: 'workspace', sidebarTab: getState().sidebar.tab };
}

function applyRoute(route, { notifyLegacy = true } = {}) {
  if (route.sidebarTab) setSidebarTab(route.sidebarTab);
  if (route.mode === 'architecture') {
    setActivity('architecture');
  } else {
    setActivity('workspace');
    setHash('workspace');
  }
  if (route.retired && notifyLegacy) showToast('旧页面已下线（P1 重新接入）');
}

const tabs = mountTabManager({
  regionElements,
  tabListElements,
  contentElements,
  store,
  isNarrow: isSplitNarrow,
  onToast: showToast,
});
mountSurfaceController({ store, mainPanes: document.querySelector('[data-main-panes]'), contractHost: document.querySelector('[data-contract-host]') });
agentList = mountAgentList(agentHost, {
  workspace: workspaceFor(), workspaceList: getState().workspaceList,
  onOpen: openItem,
  onSelect: (agent) => store.dispatch(actions.selectAgent(agent.id)),
  selectedId: () => getState().selection.agentId,
});
let lastRenderedActivity = getState().activity;
store.subscribe(() => {
  const activity = getState().activity;
  if (activity !== lastRenderedActivity && activity !== 'data' && activity !== 'model') { lastRenderedActivity = activity; tabs.render(); }
  renderActivity(); renderSidebar(); agentList?.refresh?.(); refreshFileTreeContext();
});
mountDecisionsSidebar({ store, openDecision: (decision) => openItem(decision), onToast: showToast }); mountTasksSidebar(document.querySelector('[data-task-sidebar-host]'));
exposeShellApi();

for (const button of activityButtons) {
  if (button.hasAttribute('data-surface-contract')) {
    button.addEventListener('click', () => {
      if (!sidebarToggle?.isCollapsed()) return;
      sidebarToggle.isForced() ? showToast('窄窗自动折叠；放大窗口后可展开左栏') : store.dispatch(actions.sidebarToggle());
    }, { capture: true });
  } else {
    button.addEventListener('click', () => setActivity(button.dataset.activity, { fromClick: true }));
  }
  button.addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = activityButtons.indexOf(button);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? activityButtons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + activityButtons.length) % activityButtons.length;
    activityButtons[next]?.focus();
  });
}

for (const button of sidebarTabs) {
  button.addEventListener('click', () => setSidebarTab(button.dataset.sidebarTab));
  button.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = sidebarTabs.indexOf(button);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? sidebarTabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + sidebarTabs.length) % sidebarTabs.length;
    const target = sidebarTabs[next];
    target?.focus();
    if (target) setSidebarTab(target.dataset.sidebarTab);
  });
}

workspaceListHost?.addEventListener('keydown', (event) => {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  const rows = Array.from(workspaceListHost.querySelectorAll('[data-workspace-id]'));
  if (rows.length === 0) return;
  const index = rows.indexOf(document.activeElement);
  event.preventDefault();
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? rows.length - 1 : (Math.max(index, 0) + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
  rows[next]?.focus();
});

workspaceListHost?.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target.closest('[data-workspace-id]') : null;
  if (target) openItem({ kind: 'architecture', workspaceId: target.getAttribute('data-workspace-id') ?? '', title: 'Agent Architecture' });
});

window.addEventListener('hashchange', () => applyRoute(routeFromHash(), { notifyLegacy: true }));
window.addEventListener('resize', () => {
  tabs.resize();
  sidebarToggle?.render();
});

const workspaceIcon = document.querySelector('[data-activity-icon="workspace"]');
if (workspaceIcon) workspaceIcon.innerHTML = icon('layout-panel-left', 20);
const architectureIcon = document.querySelector('[data-activity-icon="architecture"]');
if (architectureIcon) architectureIcon.innerHTML = ARCHITECTURE_ICON;

renderActivity();
renderSidebar();
applyRoute(routeFromHash(initialHash), { notifyLegacy: true });
setSidebarTab(getState().sidebar.tab);
tabs.render();
window.__CHORUS_RENDERER_READY__ = true;
document.documentElement.dataset.shellReady = 'true';
console.log('[chorus-desktop] shell ready', {
  activity: activityButtons.map((button) => button.getAttribute('aria-label')),
  mode: getState().activity,
  port: appState.port,
  preloadBridge: Boolean(window.chorus?.desktop),
});
