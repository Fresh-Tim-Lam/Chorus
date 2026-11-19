/**
 * P0 布局运行时（S3-3g / UI-7）：把 ui/layout.js 的状态应用到 AppShell；
 * 支持侧栏拖拽/折叠、Tasks/Decisions 分栏拖拽、键盘操作、恢复与重置。
 * 不使用 width/height 动画；折叠使用 opacity/translate（CSS 负责）。
 */
import {
  adjustFilesExplorerWidth,
  adjustSessionsContextWidth,
  adjustSessionsListWidth,
  adjustSidebarWidth,
  adjustSplitRatio,
  clampFilesExplorerWidth,
  clampSessionsContextWidth,
  clampSessionsListWidth,
  clampSidebarWidth,
  clampSplitRatio,
  FILES_EXPLORER_MAX,
  SESSIONS_PANEL_MAX,
  SESSIONS_PANEL_MIN,
  layoutCssVars,
  readLayout,
  resetLayout,
  writeLayout,
} from './layout.js';

const SIDEBAR_STEP = 8;
const SIDEBAR_STEP_SHIFT = 24;
const SPLIT_STEP = 0.02;
const SPLIT_STEP_SHIFT = 0.05;
const FILES_STEP = 8;
const FILES_STEP_SHIFT = 24;
const SESSIONS_STEP = 8;
const SESSIONS_STEP_SHIFT = 24;

let state = null;
let initialized = false;
let activeDrag = null;

export function getLayout() {
  return state ? { ...state } : readLayout();
}

/** 合并写回布局字段（tabs/active/mode 等），并保持 layout-ui 内部状态同步。 */
export function updateLayout(patch) {
  persist({ ...getLayout(), ...patch });
  return getLayout();
}

function apply(layout) {
  state = layout;
  const root = document.documentElement;
  const vars = layoutCssVars(layout);
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
  document.body.classList.toggle('is-sidebar-collapsed', layout.sidebarCollapsed);
  document.body.classList.toggle('is-files-explorer-collapsed', layout.filesExplorerCollapsed);
  document.body.dataset.layout = layout.sidebarCollapsed ? 'collapsed' : 'expanded';
  for (const toggle of document.querySelectorAll('[data-sidebar-toggle]')) {
    toggle.setAttribute('aria-expanded', layout.sidebarCollapsed ? 'false' : 'true');
    toggle.setAttribute('aria-label', layout.sidebarCollapsed ? '展开侧栏' : '折叠侧栏');
  }
  for (const toggle of document.querySelectorAll('[data-files-explorer-toggle]')) {
    toggle.setAttribute('aria-expanded', layout.filesExplorerCollapsed ? 'false' : 'true');
    toggle.setAttribute('aria-label', layout.filesExplorerCollapsed ? '展开文件 Explorer' : '折叠文件 Explorer');
  }
  for (const toggle of document.querySelectorAll('[data-session-context-toggle]')) {
    toggle.setAttribute('aria-expanded', layout.sessionsContextCollapsed ? 'false' : 'true');
    toggle.setAttribute('aria-label', layout.sessionsContextCollapsed ? '展开会话上下文' : '折叠会话上下文');
  }
  for (const resizer of document.querySelectorAll('[data-resizer]')) {
    const kind = resizer.getAttribute('data-resizer');
    if (kind === 'split') resizer.setAttribute('aria-valuenow', String(Math.round(layout.splitRatio * 100)));
    else if (kind === 'files') resizer.setAttribute('aria-valuenow', String(layout.filesExplorerCollapsed ? 0 : layout.filesExplorerWidth));
    else if (kind === 'sessions-list') resizer.setAttribute('aria-valuenow', String(layout.sessionsListWidth));
    else if (kind === 'sessions-context') resizer.setAttribute('aria-valuenow', String(layout.sessionsContextCollapsed ? 0 : layout.sessionsContextWidth));
    else if (kind === 'sidebar') resizer.setAttribute('aria-valuenow', String(layout.sidebarCollapsed ? 0 : layout.sidebarWidth));
  }
}

function persist(layout) {
  state = writeLayout(window.localStorage, layout);
  apply(state);
}

/** 屏幕重渲染后同步新出现的 split resizer/ARIA；不重新读 localStorage。 */
export function syncLayoutDom() {
  if (state && initialized) apply(state);
}

function toggleSidebar() {
  const current = getLayout();
  persist({ ...current, sidebarCollapsed: !current.sidebarCollapsed });
}

export function toggleFilesExplorer() {
  const current = getLayout();
  persist({ ...current, filesExplorerCollapsed: !current.filesExplorerCollapsed });
}

export function setFilesExplorerCollapsed(collapsed) {
  persist({ ...getLayout(), filesExplorerCollapsed: collapsed });
}

function reset() {
  persist(resetLayout(window.localStorage));
}

function beginPointer(event, resizer) {
  if (event.button !== 0) return;
  const kind = resizer.getAttribute('data-resizer');
  const shell = document.querySelector('.app-shell');
  const split = resizer.closest('.c-split');
  const filesSplit = resizer.closest('.c-files-split');
  const sessionsBody = resizer.closest('.c-sessions-body');
  if (kind === 'split' && !split) return;
  if (kind === 'files' && !filesSplit) return;
  if ((kind === 'sessions-list' || kind === 'sessions-context') && !sessionsBody) return;
  activeDrag = { kind, resizer, shell, split, filesSplit, sessionsBody };
  event.preventDefault();
  resizer.setPointerCapture?.(event.pointerId);
  document.body.classList.add('is-resizing');
}

function movePointer(event) {
  if (!activeDrag) return;
  if (activeDrag.kind === 'sidebar' && activeDrag.shell) {
    const rect = activeDrag.shell.getBoundingClientRect();
    const width = clampSidebarWidth(event.clientX - rect.left);
    persist({ ...getLayout(), sidebarCollapsed: false, sidebarWidth: width });
    return;
  }
  if (activeDrag.kind === 'files' && activeDrag.filesSplit) {
    const rect = activeDrag.filesSplit.getBoundingClientRect();
    const rawWidth = event.clientX - rect.left;
    if (rawWidth < 200) {
      persist({ ...getLayout(), filesExplorerCollapsed: true });
      return;
    }
    const width = clampFilesExplorerWidth(rawWidth, rect.width);
    persist({ ...getLayout(), filesExplorerCollapsed: false, filesExplorerWidth: width });
    return;
  }
  if (activeDrag.kind === 'split' && activeDrag.split) {
    const rect = activeDrag.split.getBoundingClientRect();
    const ratio = clampSplitRatio((event.clientX - rect.left) / Math.max(1, rect.width));
    persist({ ...getLayout(), splitRatio: ratio });
    return;
  }
  if (activeDrag.kind === 'sessions-list' && activeDrag.sessionsBody) {
    const rect = activeDrag.sessionsBody.getBoundingClientRect();
    const width = clampSessionsListWidth(event.clientX - rect.left, rect.width);
    persist({ ...getLayout(), sessionsListWidth: width });
    return;
  }
  if (activeDrag.kind === 'sessions-context' && activeDrag.sessionsBody) {
    const rect = activeDrag.sessionsBody.getBoundingClientRect();
    const width = clampSessionsContextWidth(rect.right - event.clientX, rect.width);
    persist({ ...getLayout(), sessionsContextCollapsed: false, sessionsContextWidth: width });
  }
}

function endPointer() {
  if (!activeDrag) return;
  activeDrag = null;
  document.body.classList.remove('is-resizing');
}

function handleKey(event, resizer) {
  const kind = resizer.getAttribute('data-resizer');
  const current = getLayout();
  const step = event.shiftKey;
  if (kind === 'files') {
    if (event.key === 'ArrowLeft') persist({ ...current, filesExplorerCollapsed: false, filesExplorerWidth: adjustFilesExplorerWidth(current.filesExplorerWidth, -(step ? FILES_STEP_SHIFT : FILES_STEP)) });
    else if (event.key === 'ArrowRight') persist({ ...current, filesExplorerCollapsed: false, filesExplorerWidth: adjustFilesExplorerWidth(current.filesExplorerWidth, step ? FILES_STEP_SHIFT : FILES_STEP) });
    else if (event.key === 'Home') persist({ ...current, filesExplorerCollapsed: false, filesExplorerWidth: 200 });
    else if (event.key === 'End') persist({ ...current, filesExplorerCollapsed: false, filesExplorerWidth: FILES_EXPLORER_MAX });
    else return;
  } else if (kind === 'split') {
    if (event.key === 'ArrowLeft') persist({ ...current, splitRatio: adjustSplitRatio(current.splitRatio, -(step ? SPLIT_STEP_SHIFT : SPLIT_STEP)) });
    else if (event.key === 'ArrowRight') persist({ ...current, splitRatio: adjustSplitRatio(current.splitRatio, step ? SPLIT_STEP_SHIFT : SPLIT_STEP) });
    else if (event.key === 'Home' || event.key === 'End') persist({ ...current, splitRatio: 0.5 });
    else return;
  } else if (kind === 'sessions-list') {
    if (event.key === 'ArrowLeft') persist({ ...current, sessionsListWidth: adjustSessionsListWidth(current.sessionsListWidth, -(step ? SESSIONS_STEP_SHIFT : SESSIONS_STEP)) });
    else if (event.key === 'ArrowRight') persist({ ...current, sessionsListWidth: adjustSessionsListWidth(current.sessionsListWidth, step ? SESSIONS_STEP_SHIFT : SESSIONS_STEP) });
    else if (event.key === 'Home') persist({ ...current, sessionsListWidth: SESSIONS_PANEL_MIN });
    else if (event.key === 'End') persist({ ...current, sessionsListWidth: SESSIONS_PANEL_MAX });
    else return;
  } else if (kind === 'sessions-context') {
    if (event.key === 'ArrowLeft') persist({ ...current, sessionsContextCollapsed: false, sessionsContextWidth: adjustSessionsContextWidth(current.sessionsContextWidth, step ? SESSIONS_STEP_SHIFT : SESSIONS_STEP) });
    else if (event.key === 'ArrowRight') persist({ ...current, sessionsContextCollapsed: false, sessionsContextWidth: adjustSessionsContextWidth(current.sessionsContextWidth, -(step ? SESSIONS_STEP_SHIFT : SESSIONS_STEP)) });
    else if (event.key === 'Home') persist({ ...current, sessionsContextCollapsed: false, sessionsContextWidth: SESSIONS_PANEL_MIN });
    else if (event.key === 'End') persist({ ...current, sessionsContextCollapsed: false, sessionsContextWidth: SESSIONS_PANEL_MAX });
    else return;
  } else {
    if (event.key === 'ArrowLeft') persist({ ...current, sidebarWidth: adjustSidebarWidth(current.sidebarWidth, -(step ? SIDEBAR_STEP_SHIFT : SIDEBAR_STEP)) });
    else if (event.key === 'ArrowRight') persist({ ...current, sidebarWidth: adjustSidebarWidth(current.sidebarWidth, step ? SIDEBAR_STEP_SHIFT : SIDEBAR_STEP) });
    else if (event.key === 'Home') persist({ ...current, sidebarCollapsed: false, sidebarWidth: 200 });
    else if (event.key === 'End') persist({ ...current, sidebarCollapsed: false, sidebarWidth: 420 });
    else return;
  }
  event.preventDefault();
}

export function initLayout() {
  if (initialized) return getLayout();
  initialized = true;
  state = readLayout(window.localStorage);
  apply(state);
  document.addEventListener('pointermove', movePointer);
  document.addEventListener('pointerup', endPointer);
  document.addEventListener('pointercancel', endPointer);
  document.addEventListener('keydown', (event) => {
    const resizer = event.target instanceof Element ? event.target.closest('[data-resizer]') : null;
    if (resizer) handleKey(event, resizer);
  });
  document.addEventListener('pointerdown', (event) => {
    const resizer = event.target instanceof Element ? event.target.closest('[data-resizer]') : null;
    if (resizer) beginPointer(event, resizer);
  });
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('[data-sidebar-toggle]')) {
      toggleSidebar();
      return;
    }
    if (target.closest('[data-files-explorer-toggle]')) {
      toggleFilesExplorer();
      return;
    }
    if (target.closest('[data-layout-reset]')) reset();
  });
  document.addEventListener('dblclick', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('[data-resizer="files"]')) persist({ ...getLayout(), filesExplorerCollapsed: false, filesExplorerWidth: 260 });
    else if (target.closest('[data-resizer="sessions-list"]')) persist({ ...getLayout(), sessionsListWidth: 260 });
    else if (target.closest('[data-resizer="sessions-context"]')) persist({ ...getLayout(), sessionsContextCollapsed: false, sessionsContextWidth: 260 });
  });
  window.addEventListener('resize', () => {
    const current = getLayout();
    const width = clampSidebarWidth(current.sidebarWidth, window.innerWidth);
    if (width !== current.sidebarWidth) persist({ ...current, sidebarWidth: width });
  });
  return getLayout();
}
