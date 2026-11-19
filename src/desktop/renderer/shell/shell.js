/**
 * UI-25 最小壳入口：activity bar + Workspace 侧栏 + 无默认页主区 + Architecture 空页。
 *
 * 纯 ESM DOM 编排；旧 7 nav/固定页面不挂载（旧模块保留到 UI-29 清理）。
 * F12/devtools、主题 token、批注注入仍由 main/index 提供；本文件不接管 F12。
 */
import { icon } from '../ui/primitives.js';
import { mountFileTree } from '../ui/files-tree.js';
import { mountAgentList } from './agent-list.js';

const ARCHITECTURE_ICON = '<svg class="c-icon c-icon--20" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 3.2v3.1M4.8 16.8v-3.1M15.2 16.8v-3.1M10 6.3 4.8 13.7M10 6.3l5.2 7.4" stroke="currentColor" stroke-width="1.3"/><circle cx="10" cy="2.7" r="1.6" stroke="currentColor" stroke-width="1.3"/><circle cx="4.8" cy="17.3" r="1.6" stroke="currentColor" stroke-width="1.3"/><circle cx="15.2" cy="17.3" r="1.6" stroke="currentColor" stroke-width="1.3"/></svg>';

const shell = document.querySelector('.shell');
const root = document.querySelector('#screen-root');
const activityButtons = Array.from(document.querySelectorAll('[data-activity]'));
const sidebarTabs = Array.from(document.querySelectorAll('[data-sidebar-tab]'));
const sidebarPanels = Array.from(document.querySelectorAll('[data-sidebar-panel]'));
const tabList = document.querySelector('[data-testid="main-tablist"]');
const sidebarToggle = document.querySelector('[data-sidebar-toggle]');
const sidebarToggleIcon = document.querySelector('[data-sidebar-toggle-icon]');
const agentHost = document.querySelector('[data-testid="agent-list-host"]');
const fileHost = document.querySelector('[data-testid="sidebar-file-tree"]');
const appState = window.__CHORUS_STATE__ ?? {};
const workspace = {
  id: appState.workspaceId ?? 'chorus',
  name: appState.workspaceName ?? appState.workspaceId ?? 'Chorus',
};
const state = { mode: 'workspace', sidebarTab: 'agent', collapsed: false };
const NARROW = '(max-width: 960px)';
const LEGACY_RETIRED = new Set(['decisions', 'tasks', 'team', 'timeline']);
let toastTimer = 0;
let fileTree = null;
let agentList = null;

/** UI-26 只提供 open 钩子；UI-27 再接动态 tab 管理器。 */
function openItem(item) {
  window.dispatchEvent(new CustomEvent('chorus:open-tab', { detail: item }));
}

function exposeShellApi() {
  window.__CHORUS_SHELL__ = {
    open: openItem,
    mode: () => state.mode,
    sidebarTab: () => state.sidebarTab,
  };
}

function ensureFileTree() {
  if (fileTree || !fileHost) return;
  fileTree = mountFileTree(fileHost, {
    rootName: workspace.name,
    onFileSelect: (filePath) => openItem({ kind: 'file', id: `file:${filePath}`, path: filePath, title: filePath.split('/').pop() || filePath }),
  });
}

function isNarrow() {
  return typeof window.matchMedia === 'function' && window.matchMedia(NARROW).matches;
}

function activityLabel(button) {
  return button.getAttribute('aria-label') ?? button.textContent?.trim() ?? '';
}

function setActivity(mode) {
  for (const button of activityButtons) {
    const active = button.dataset.activity === mode;
    button.classList.toggle('is-active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
}

function setSidebarTab(tab) {
  state.sidebarTab = tab === 'files' ? 'files' : 'agent';
  for (const button of sidebarTabs) {
    const active = button.dataset.sidebarTab === state.sidebarTab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
  }
  for (const panel of sidebarPanels) {
    panel.hidden = panel.dataset.sidebarPanel !== state.sidebarTab;
  }
  if (state.sidebarTab === 'files') ensureFileTree();
}

function setCollapsed(collapsed) {
  state.collapsed = Boolean(collapsed);
  if (!shell || !sidebarToggle) return;
  shell.dataset.sidebar = state.collapsed ? 'collapsed' : 'expanded';
  sidebarToggle.setAttribute('aria-expanded', String(!state.collapsed));
  sidebarToggle.setAttribute('aria-label', state.collapsed ? '展开侧栏' : '折叠侧栏');
  sidebarToggle.title = state.collapsed ? '展开侧栏' : '折叠侧栏';
  if (sidebarToggleIcon) sidebarToggleIcon.textContent = state.collapsed ? '›' : '‹';
}

function showToast(message) {
  const previous = document.querySelector('[data-testid="shell-toast"]');
  if (previous) previous.remove();
  const toast = document.createElement('div');
  toast.className = 'shell-toast';
  toast.dataset.testid = 'shell-toast';
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  document.body.append(toast);
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.remove(), 3200);
}

function renderWorkspace() {
  if (!root || !tabList) return;
  state.mode = 'workspace';
  root.dataset.activeScreen = 'workspace';
  root.innerHTML = '<div class="empty-state" data-testid="empty-state">从左侧选择 Agent 或文件</div>';
  tabList.innerHTML = '';
  setActivity('workspace');
  setSidebarTab(state.sidebarTab);
  setCollapsed(isNarrow());
  if (shell) shell.dataset.mode = 'workspace';
}

function renderArchitecture() {
  if (!root || !tabList) return;
  state.mode = 'architecture';
  root.dataset.activeScreen = 'architecture';
  root.innerHTML = '<div class="architecture-page" data-testid="architecture-page" aria-label="Agent Architecture"></div>';
  tabList.innerHTML = '<button class="main-tab is-active" type="button" role="tab" aria-selected="true" data-tab-id="architecture">Agent Architecture<span class="main-tab-close" data-tab-close="architecture" role="button" aria-label="关闭 Agent Architecture">×</span></button>';
  setActivity('architecture');
  setCollapsed(true);
  if (shell) shell.dataset.mode = 'architecture';
}

function applyRoute(route, { replaceHash = true, notifyLegacy = true } = {}) {
  if (route.mode === 'architecture') renderArchitecture();
  else renderWorkspace();
  if (route.sidebarTab) setSidebarTab(route.sidebarTab);
  if (replaceHash) {
    const target = route.mode === 'architecture' ? '#/architecture' : '#/workspace';
    if (window.location.hash !== target) window.history.replaceState(null, '', target);
  }
  if (route.retired && notifyLegacy) showToast('旧页面已下线（P1 重新接入）');
}

/** 只做旧 hash 兼容映射；旧页面本身不再挂载。 */
function routeFromHash() {
  const raw = window.location.hash.replace(/^#/, '').replace(/^\/+/, '');
  const [first = '', second = ''] = raw.split('/');
  if (first === 'architecture') return { mode: 'architecture' };
  if (first === 'files' || (first === 'workspace' && second === 'files')) return { mode: 'workspace', sidebarTab: 'files' };
  if (first === 'sessions' || first === 'command') return { mode: 'workspace', sidebarTab: 'agent' };
  if (LEGACY_RETIRED.has(first)) return { mode: 'workspace', sidebarTab: 'agent', retired: true };
  return { mode: 'workspace', sidebarTab: state.sidebarTab };
}

function routeForActivity(mode) {
  return { mode, sidebarTab: state.sidebarTab, replaceHash: true };
}

for (const button of activityButtons) {
  button.addEventListener('click', () => applyRoute(routeForActivity(button.dataset.activity === 'architecture' ? 'architecture' : 'workspace')));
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

sidebarToggle?.addEventListener('click', () => setCollapsed(!state.collapsed));

tabList?.addEventListener('click', (event) => {
  const close = event.target instanceof Element ? event.target.closest('[data-tab-close]') : null;
  if (!close) return;
  event.preventDefault();
  event.stopPropagation();
  applyRoute({ mode: 'workspace', sidebarTab: state.sidebarTab });
});

window.addEventListener('hashchange', () => applyRoute(routeFromHash(), { replaceHash: false }));
window.addEventListener('resize', () => {
  if (state.mode === 'architecture') setCollapsed(true);
  else if (isNarrow()) setCollapsed(true);
});

const workspaceIcon = document.querySelector('[data-activity-icon="workspace"]');
if (workspaceIcon) workspaceIcon.innerHTML = icon('layout-panel-left', 20);
const architectureIcon = document.querySelector('[data-activity-icon="architecture"]');
if (architectureIcon) architectureIcon.innerHTML = ARCHITECTURE_ICON;

agentList = mountAgentList(agentHost, { workspace, onOpen: openItem });
exposeShellApi();
applyRoute(routeFromHash(), { replaceHash: true });
setSidebarTab(state.sidebarTab);
window.__CHORUS_RENDERER_READY__ = true;
document.documentElement.dataset.shellReady = 'true';
console.log('[chorus-desktop] shell ready', {
  activity: activityButtons.map(activityLabel),
  mode: state.mode,
  port: window.__CHORUS_STATE__?.port,
  preloadBridge: Boolean(window.chorus?.desktop),
});
