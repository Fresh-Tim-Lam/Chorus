/**
 * UI-25/29 最小壳入口：activity bar + Workspace 侧栏 + 动态 tabs/双 pane + 架构占位。
 * 所有 shell/selection/workspace 状态在 ShellState；DOM 只渲染和 dispatch。
 */
import { icon } from '../ui/primitives.js';
import { mountFileTree } from '../ui/files-tree.js';
import { mountAgentList } from './agent-list.js';
import { mountTabManager } from './tabs-view.js';
import { actions, activeTab, createShellStore } from './state/index.js';

const ARCHITECTURE_ICON = '<svg class="c-icon c-icon--20" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 3.2v3.1M4.8 16.8v-3.1M15.2 16.8v-3.1M10 6.3 4.8 13.7M10 6.3l5.2 7.4" stroke="currentColor" stroke-width="1.3"/><circle cx="10" cy="2.7" r="1.6" stroke="currentColor" stroke-width="1.3"/><circle cx="4.8" cy="17.3" r="1.6" stroke="currentColor" stroke-width="1.3"/><circle cx="15.2" cy="17.3" r="1.6" stroke="currentColor" stroke-width="1.3"/></svg>';
const shell = document.querySelector('.shell');
const activityButtons = Array.from(document.querySelectorAll('[data-activity]'));
const sidebarTabs = Array.from(document.querySelectorAll('[data-sidebar-tab]'));
const sidebarPanels = Array.from(document.querySelectorAll('[data-sidebar-panel]'));
const sidebarToggle = document.querySelector('[data-sidebar-toggle]');
const sidebarToggleIcon = document.querySelector('[data-sidebar-toggle-icon]');
const agentHost = document.querySelector('[data-testid="agent-list-host"]');
const fileHost = document.querySelector('[data-testid="sidebar-file-tree"]');
const paneElements = { left: document.querySelector('[data-pane="left"]'), right: document.querySelector('[data-pane="right"]') };
const tabListElements = { left: document.querySelector('[data-pane-tabs="left"]'), right: document.querySelector('[data-pane-tabs="right"]') };
const contentElements = { left: document.querySelector('[data-pane-content="left"]'), right: document.querySelector('[data-pane-content="right"]') };
const appState = window.__CHORUS_STATE__ ?? {};
const workspace = { id: appState.workspaceId ?? 'chorus', name: appState.workspaceName ?? appState.workspaceId ?? 'Chorus' };
const store = createShellStore({ workspaceId: workspace.id, workspaceName: workspace.name });
const getState = () => store.getState();
const NARROW = '(max-width: 960px)';
const SPLIT_MIN = 900;
const LEGACY_RETIRED = new Set(['decisions', 'tasks', 'team', 'timeline']);
let toastTimer = 0;
let fileTree = null;
let agentList = null;
const initialHash = window.location.hash;

function isNarrow() {
  return typeof window.matchMedia === 'function' && window.matchMedia(NARROW).matches;
}

function isSplitNarrow() {
  return typeof window.matchMedia === 'function' && window.matchMedia(`(max-width: ${SPLIT_MIN}px)`).matches;
}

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

function renderSidebar() {
  const sidebar = getState().sidebar;
  for (const button of sidebarTabs) {
    const active = button.dataset.sidebarTab === sidebar.tab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
  }
  for (const panel of sidebarPanels) panel.hidden = panel.dataset.sidebarPanel !== sidebar.tab;
  if (!shell || !sidebarToggle) return;
  shell.dataset.sidebar = sidebar.collapsed ? 'collapsed' : 'expanded';
  sidebarToggle.setAttribute('aria-expanded', String(!sidebar.collapsed));
  sidebarToggle.setAttribute('aria-label', sidebar.collapsed ? '展开侧栏' : '折叠侧栏');
  sidebarToggle.title = sidebar.collapsed ? '展开侧栏' : '折叠侧栏';
  if (sidebarToggleIcon) sidebarToggleIcon.textContent = sidebar.collapsed ? '›' : '‹';
}

function setActivity(mode) {
  store.dispatch(actions.activitySelect(mode));
  renderActivity();
}

function setSidebarTab(tab) {
  store.dispatch(actions.sidebarTabSelect(tab));
  renderSidebar();
  if (getState().sidebar.tab === 'files') ensureFileTree();
}

function setCollapsed(collapsed) {
  if (getState().sidebar.collapsed === Boolean(collapsed)) return;
  store.dispatch(actions.sidebarToggle());
  renderSidebar();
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

function setHash(mode) {
  const target = mode === 'architecture' ? '#/architecture' : '#/workspace';
  if (window.location.hash !== target) window.history.replaceState(null, '', target);
}

function onModeChange(mode) {
  setActivity(mode);
  setCollapsed(mode === 'architecture' ? true : isNarrow());
  setHash(mode);
}

function openItem(item) {
  const result = tabs.open(item);
  window.dispatchEvent(new CustomEvent('chorus:open-tab', { detail: item }));
  return result;
}

function exposeShellApi() {
  window.__CHORUS_SHELL__ = {
    open: openItem,
    mode: () => (activeTab(getState())?.kind === 'architecture' ? 'architecture' : 'workspace'),
    sidebarTab: () => getState().sidebar.tab,
    layout: getState,
    state: getState,
    dispatch: (action) => store.dispatch(action),
  };
}

function ensureFileTree() {
  if (fileTree || !fileHost) return;
  fileTree = mountFileTree(fileHost, {
    rootName: workspace.name,
    onFileSelect: (filePath) => openItem({ kind: 'file', id: `file:${filePath}`, path: filePath, title: filePath.split('/').pop() || filePath }),
  });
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
  if (route.mode === 'architecture') tabs.openArchitecture();
  else {
    setCollapsed(isNarrow());
    setActivity('workspace');
    setHash('workspace');
  }
  if (route.retired && notifyLegacy) showToast('旧页面已下线（P1 重新接入）');
}

const tabs = mountTabManager({
  paneElements,
  tabListElements,
  contentElements,
  store,
  isNarrow: isSplitNarrow,
  onModeChange,
  onToast: showToast,
});
agentList = mountAgentList(agentHost, {
  workspace,
  onOpen: openItem,
  onSelect: (agent) => store.dispatch(actions.selectAgent(agent.id)),
  selectedId: () => getState().selection.agentId,
});
store.subscribe(() => {
  renderActivity();
  renderSidebar();
  agentList?.refresh?.();
});
exposeShellApi();

for (const button of activityButtons) {
  button.addEventListener('click', () => {
    if (button.dataset.activity === 'architecture') tabs.openArchitecture();
    else {
      setActivity('workspace');
      tabs.restoreWorkspace();
      setCollapsed(isNarrow());
    }
  });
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

sidebarToggle?.addEventListener('click', () => {
  setCollapsed(!getState().sidebar.collapsed);
  tabs.fitArchitecture();
});

window.addEventListener('hashchange', () => applyRoute(routeFromHash(), { notifyLegacy: true }));
window.addEventListener('resize', () => {
  tabs.resize();
  if (activeTab(getState())?.kind === 'architecture') setCollapsed(true);
  else if (isNarrow()) setCollapsed(true);
});

const workspaceIcon = document.querySelector('[data-activity-icon="workspace"]');
if (workspaceIcon) workspaceIcon.innerHTML = icon('layout-panel-left', 20);
const architectureIcon = document.querySelector('[data-activity-icon="architecture"]');
if (architectureIcon) architectureIcon.innerHTML = ARCHITECTURE_ICON;

renderActivity();
renderSidebar();
applyRoute(routeFromHash(initialHash), { notifyLegacy: true });
setSidebarTab(getState().sidebar.tab);
window.__CHORUS_RENDERER_READY__ = true;
document.documentElement.dataset.shellReady = 'true';
console.log('[chorus-desktop] shell ready', {
  activity: activityButtons.map((button) => button.getAttribute('aria-label')),
  mode: activeTab(getState())?.kind === 'architecture' ? 'architecture' : 'workspace',
  port: appState.port,
  preloadBridge: Boolean(window.chorus?.desktop),
});
