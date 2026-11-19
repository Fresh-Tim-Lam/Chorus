/**
 * Chorus 六屏 MVP 渲染入口（S2-2 + S3-3g）。
 *
 * hash 路由 `#/workspace` `#/decisions` `#/team` `#/tasks` `#/sessions` `#/timeline`；
 * `#/command[/:id]` 兼容重定向到 Sessions；每屏从 daemon API 拉数据；Sessions POST 后刷新列表；
 * Decisions 独立屏 + 待决 badge；布局 localStorage 记忆由 ui/layout-ui 恢复。纯 ES module，无框架/依赖。
 */
import { api } from './api.js';
import {
  errorState,
  loadingState,
  renderTaskDetail,
  renderTasksScreen,
  renderTeamScreen,
  renderTimelineScreen,
  renderWorkspaceScreen,
} from './views.js';
import { renderDecisionsScreen } from './decisions-view.js';
import { dispatchCommand, retryCommand, submitLegacyCommand, submitRuntimeMessage } from './runtime-ui.js';
import { handleDecisionAction, refreshDecisionsBadge, syncDecisionsBadge } from './decisions-ui.js';
import { mountFilesScreen } from './files-screen.js';
import { mountSessionsScreen } from './sessions-ui.js';
import { icon } from './ui/primitives.js';
import { initLayout, syncLayoutDom } from './ui/layout-ui.js';

const appState = window.__CHORUS_STATE__ ?? {};
const desktop = window.chorus?.desktop ?? null;
const root = document.querySelector('#screen-root');
const titleNode = document.querySelector('#screen-title');
const connectionPill = document.querySelector('#connection-pill');
const navItems = Array.from(document.querySelectorAll('[data-nav]'));

let taskFilter = 'all';
let currentScreen = null;
let currentData = null;
let cleanupScreen = null;
let bootRendered = false;

const screens = [
  { id: 'workspace', title: 'Workspace', load: () => api.getWorkspace(), render: (data) => renderWorkspaceScreen(data) },
  { id: 'decisions', title: 'Decisions', load: () => api.getDecisions(), render: (data, param) => renderDecisionsScreen(data, param) },
  { id: 'team', title: 'Team', load: () => api.getTeam(), render: (data) => renderTeamScreen(data) },
  { id: 'tasks', title: 'Tasks', load: () => api.getTasks(), render: (data) => renderTasksScreen(data, taskFilter) },
  { id: 'sessions', title: 'Sessions', load: () => api.getCommands(), render: () => '' },
  { id: 'timeline', title: 'Timeline', load: () => api.getTimeline(50), render: (data) => renderTimelineScreen(data) },
];

function routeFromHash() {
  const raw = window.location.hash.replace(/^#/, '').replace(/^\/+/, '');
  let [id, param] = raw.split('/');
  if (id === 'command') {
    const target = param ? `#/sessions/${encodeURIComponent(param)}` : '#/sessions';
    window.history.replaceState(null, '', target);
    id = 'sessions';
  }
  const screen = screens.find((item) => item.id === (id || 'workspace')) ?? screens[0];
  let decoded;
  try {
    decoded = param ? decodeURIComponent(param) : undefined;
  } catch {
    decoded = param;
  }
  return { ...screen, param: decoded };
}

function setActiveNav(id) {
  navItems.forEach((item) => {
    const active = item.dataset.nav === id;
    item.classList.toggle('is-active', active);
    if (active) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
}

function setConnection(kind, text) {
  if (!connectionPill) return;
  connectionPill.textContent = text;
  connectionPill.classList.toggle('pill-ok', kind === 'online');
  connectionPill.classList.toggle('pill-bad', kind === 'offline');
}

function applyStaticState() {
  const statusNode = document.querySelector('[data-testid="shell-status"]');
  if (statusNode) statusNode.textContent = `localhost:${appState.port ?? '—'}`;
  const identityNode = document.querySelector('[data-testid="shell-identity"]');
  if (identityNode) {
    identityNode.textContent = `${desktop?.appName ?? 'Chorus'} · electron ${desktop?.runtime?.electron ?? 'unknown'}`;
  }
}

function enhanceShellIcons() {
  document.querySelectorAll('[data-nav-icon]').forEach((slot) => {
    const name = slot.getAttribute('data-nav-icon');
    if (name) slot.innerHTML = icon(name, 20);
  });
}

async function renderScreen(screen = routeFromHash()) {
  if (cleanupScreen) { cleanupScreen(); cleanupScreen = null; }
  currentScreen = screen;
  titleNode.textContent = screen.title;
  root.dataset.activeScreen = screen.id;
  setActiveNav(screen.id);
  root.innerHTML = loadingState(`正在加载 ${screen.title}…`);
  try {
    const data = await screen.load();
    currentData = data;
    if (screen.id === 'workspace' && screen.param === 'files') {
      mountFilesScreen(root, data);
    } else if (screen.id === 'sessions') {
      cleanupScreen = mountSessionsScreen(root, data, screen.param);
    } else {
      root.innerHTML = screen.render(data, screen.param);
    }
    syncLayoutDom();
    if (screen.id === 'decisions') syncDecisionsBadge(data);
    setConnection('online', `connected · localhost:${appState.port ?? '—'}`);
  } catch (error) {
    currentData = null;
    root.innerHTML = errorState(
      error instanceof Error ? error.message : String(error),
      screen.id === 'decisions' ? { testid: 'decisions-error', retryAttr: 'data-decisions-retry' } : undefined,
    );
    setConnection('offline', 'daemon offline');
  }
  if (!bootRendered) {
    bootRendered = true;
    window.__CHORUS_RENDERER_READY__ = true;
    document.documentElement.dataset.shellReady = 'true';
    console.log('[chorus-desktop] renderer ready', {
      screen: screen.id,
      port: appState.port,
      preloadBridge: Boolean(desktop),
    });
  }
}

async function showTaskDetail(taskId) {
  const detail = document.querySelector('#task-detail');
  if (!detail) return;
  detail.innerHTML = loadingState(`正在加载 ${taskId}…`);
  try {
    detail.innerHTML = renderTaskDetail(await api.getTask(taskId));
  } catch (error) {
    detail.innerHTML = errorState(error instanceof Error ? error.message : String(error));
  }
}

navItems.forEach((item) => {
  item.addEventListener('click', () => {
    window.location.hash = item.dataset.route ?? '#/workspace';
  });
});

window.addEventListener('hashchange', () => {
  taskFilter = 'all';
  void renderScreen(routeFromHash());
});

root.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const goto = target.closest('[data-goto]');
  if (goto) {
    window.location.hash = goto.dataset.goto ?? '#/workspace';
    return;
  }
  const retry = target.closest('[data-retry]');
  if (retry) {
    void renderScreen(currentScreen ?? routeFromHash());
    return;
  }
  const decisionButton = target.closest('[data-decision-action]');
  if (decisionButton) {
    void handleDecisionAction(decisionButton);
    return;
  }
  const decisionSelect = target.closest('[data-decision-select]');
  if (decisionSelect) {
    const id = decisionSelect.getAttribute('data-decision-id') ?? '';
    window.location.hash = `#/decisions/${encodeURIComponent(id)}`;
    return;
  }
  const decisionsRetry = target.closest('[data-decisions-retry]');
  if (decisionsRetry) {
    void renderScreen(currentScreen ?? routeFromHash());
    return;
  }
  const dispatchButton = target.closest('[data-dispatch-command]');
  if (dispatchButton) {
    void dispatchCommand(dispatchButton.dataset.dispatchCommand ?? '');
    return;
  }
  const retryButton = target.closest('[data-retry-command]');
  if (retryButton) {
    void retryCommand(retryButton.dataset.retryCommand ?? '');
    return;
  }
  const filter = target.closest('[data-task-filter]');
  if (filter) {
    taskFilter = filter.dataset.taskFilter ?? 'all';
    if (currentData !== null && currentScreen) {
      root.innerHTML = currentScreen.render(currentData);
      syncLayoutDom();
    }
    return;
  }
  const taskRow = target.closest('[data-task-id]');
  if (taskRow) void showTaskDetail(taskRow.dataset.taskId ?? '');
});

root.addEventListener('submit', (event) => {
  const form = event.target instanceof Element ? event.target.closest('[data-command-form]') : null;
  if (!form) return;
  event.preventDefault();
  const submitter = event.submitter;
  const toRuntime = submitter instanceof Element && submitter.closest('[data-testid="runtime-submit"]') !== null;
  void (toRuntime ? submitRuntimeMessage(form) : submitLegacyCommand(form));
});

applyStaticState();
enhanceShellIcons();
initLayout();
void refreshDecisionsBadge();
void renderScreen(routeFromHash());
