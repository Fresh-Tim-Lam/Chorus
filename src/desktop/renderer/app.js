/**
 * Chorus 五屏 MVP 渲染入口（S2-2）。
 *
 * hash 路由 `#/workspace` `#/team` `#/tasks` `#/command` `#/timeline`（刷新/深链保持），
 * 每屏从 daemon API 拉数据并渲染；Command 屏 POST 后刷新命令列表。
 * 三态：loading / error / empty；API 失败只影响当前屏，不白屏、不伪造执行。
 * 纯 ES module，无框架/无新依赖；S1 smoke 依赖的 renderer ready 标记仍在本文件设置。
 */
import { api } from './api.js';
import {
  emptyState,
  errorState,
  loadingState,
  renderCommandRows,
  renderCommandScreen,
  renderTaskDetail,
  renderTasksScreen,
  renderTeamScreen,
  renderTimelineScreen,
  renderWorkspaceScreen,
} from './views.js';

const appState = window.__CHORUS_STATE__ ?? {};
const desktop = window.chorus?.desktop ?? null;
const root = document.querySelector('#screen-root');
const titleNode = document.querySelector('#screen-title');
const connectionPill = document.querySelector('#connection-pill');
const navItems = Array.from(document.querySelectorAll('[data-nav]'));

let taskFilter = 'all';
let currentScreen = null;
let currentData = null;
let bootRendered = false;

const screens = [
  { id: 'workspace', title: 'Workspace', load: () => api.getWorkspace(), render: (data) => renderWorkspaceScreen(data) },
  { id: 'team', title: 'Team', load: () => api.getTeam(), render: (data) => renderTeamScreen(data) },
  { id: 'tasks', title: 'Tasks', load: () => api.getTasks(), render: (data) => renderTasksScreen(data, taskFilter) },
  { id: 'command', title: 'Command', load: () => api.getCommands(), render: (data) => renderCommandScreen(data) },
  { id: 'timeline', title: 'Timeline', load: () => api.getTimeline(50), render: (data) => renderTimelineScreen(data) },
];

function routeFromHash() {
  const raw = window.location.hash.replace(/^#/, '').replace(/^\/+/, '');
  const id = raw.split('/')[0] || 'workspace';
  return screens.find((screen) => screen.id === id) ?? screens[0];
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

async function renderScreen(screen = routeFromHash()) {
  currentScreen = screen;
  titleNode.textContent = screen.title;
  root.dataset.activeScreen = screen.id;
  setActiveNav(screen.id);
  root.innerHTML = loadingState(`正在加载 ${screen.title}…`);
  try {
    const data = await screen.load();
    currentData = data;
    root.innerHTML = screen.render(data);
    setConnection('online', `connected · localhost:${appState.port ?? '—'}`);
  } catch (error) {
    currentData = null;
    root.innerHTML = errorState(error instanceof Error ? error.message : String(error));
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

async function refreshCommandList() {
  const container = document.querySelector('[data-command-list]');
  if (!container) return;
  try {
    const commands = await api.getCommands();
    container.innerHTML =
      commands.length > 0
        ? `<ul class="command-list">${renderCommandRows(commands)}</ul>`
        : emptyState('暂无命令', '提交后以 C-#### 递增写入命令日志；点击「派发到 Lead」才会真实执行。');
    return commands;
  } catch {
    /* 列表刷新失败不覆盖已有提交成功提示；下次进入 Command 屏会重新加载。 */
    return null;
  }
}

function commandMessage(text, tone) {
  const message = document.querySelector('[data-command-message]');
  if (!message) return;
  message.textContent = text;
  message.dataset.tone = tone;
}

/** S3-3a：派发单条命令给 Lead runtime；轮询结果直到 completed/failed。 */
async function dispatchCommand(commandId) {
  commandMessage(`派发 ${commandId} 中…`, 'pending');
  try {
    const dispatch = await api.dispatchCommand(commandId);
    commandMessage(`已派发 ${commandId} · ${dispatch.status}（单 Lead session 运行中）`, 'pending');
  } catch (error) {
    commandMessage(`派发失败：${error instanceof Error ? error.message : String(error)}`, 'error');
    await refreshCommandList();
    return;
  }
  await pollDispatchResult(commandId);
}

async function pollDispatchResult(commandId) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const commands = await refreshCommandList();
    if (!commands) continue;
    const record = commands.find((command) => command.id === commandId)?.result;
    if (!record) continue;
    if (record.status === 'completed') {
      commandMessage(`完成 ${commandId} · ${record.durationMs ?? 0}ms · session ${record.sessionId ?? '—'}`, 'ok');
      return;
    }
    if (record.status === 'failed') {
      commandMessage(`失败 ${commandId} · ${record.error?.category ?? 'unknown'} · ${record.error?.message ?? ''}`, 'error');
      return;
    }
  }
  commandMessage(`${commandId} 仍在运行（可稍后刷新 Command 屏查看结果）`, 'pending');
}

async function submitCommand(form) {
  const textarea = form.querySelector('[data-testid="command-input"]');
  const actorInput = form.querySelector('[data-testid="command-actor"]');
  const submit = form.querySelector('[data-testid="command-submit"]');
  const message = form.querySelector('[data-command-message]');
  const text = textarea?.value?.trim() ?? '';
  if (text === '') {
    message.textContent = '命令文本不能为空';
    message.dataset.tone = 'error';
    return;
  }
  message.textContent = '提交中…';
  message.dataset.tone = 'pending';
  submit.disabled = true;
  try {
    const command = await api.postCommand(text, actorInput?.value?.trim() || 'user');
    textarea.value = '';
    message.dataset.tone = 'ok';
    message.textContent = `已记录 ${command.id} · status=${command.status}`;
    await refreshCommandList();
  } catch (error) {
    message.dataset.tone = 'error';
    message.textContent = `提交失败：${error instanceof Error ? error.message : String(error)}`;
  } finally {
    submit.disabled = false;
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
  const dispatchButton = target.closest('[data-dispatch-command]');
  if (dispatchButton) {
    void dispatchCommand(dispatchButton.dataset.dispatchCommand ?? '');
    return;
  }
  const retryButton = target.closest('[data-retry-command]');
  if (retryButton) {
    void dispatchCommand(retryButton.dataset.retryCommand ?? '');
    return;
  }
  const filter = target.closest('[data-task-filter]');
  if (filter) {
    taskFilter = filter.dataset.taskFilter ?? 'all';
    if (currentData !== null && currentScreen) root.innerHTML = currentScreen.render(currentData);
    return;
  }
  const taskRow = target.closest('[data-task-id]');
  if (taskRow) void showTaskDetail(taskRow.dataset.taskId ?? '');
});

root.addEventListener('submit', (event) => {
  const form = event.target instanceof Element ? event.target.closest('[data-command-form]') : null;
  if (!form) return;
  event.preventDefault();
  void submitCommand(form);
});

applyStaticState();
void renderScreen(routeFromHash());
