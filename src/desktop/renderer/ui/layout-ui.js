/**
 * P0 布局运行时（S3-3g / UI-7）：把 ui/layout.js 的状态应用到 AppShell；
 * 支持侧栏拖拽/折叠、Tasks/Decisions 分栏拖拽、键盘操作、恢复与重置。
 * 不使用 width/height 动画；折叠使用 opacity/translate（CSS 负责）。
 */
import {
  adjustSidebarWidth,
  adjustSplitRatio,
  clampSidebarWidth,
  clampSplitRatio,
  layoutCssVars,
  readLayout,
  resetLayout,
  writeLayout,
} from './layout.js';

const SIDEBAR_STEP = 8;
const SIDEBAR_STEP_SHIFT = 24;
const SPLIT_STEP = 0.02;
const SPLIT_STEP_SHIFT = 0.05;

let state = null;
let initialized = false;
let activeDrag = null;

export function getLayout() {
  return state ? { ...state } : readLayout();
}

function apply(layout) {
  state = layout;
  const root = document.documentElement;
  const vars = layoutCssVars(layout);
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
  document.body.classList.toggle('is-sidebar-collapsed', layout.sidebarCollapsed);
  document.body.dataset.layout = layout.sidebarCollapsed ? 'collapsed' : 'expanded';
  for (const toggle of document.querySelectorAll('[data-sidebar-toggle]')) {
    toggle.setAttribute('aria-expanded', layout.sidebarCollapsed ? 'false' : 'true');
    toggle.setAttribute('aria-label', layout.sidebarCollapsed ? '展开侧栏' : '折叠侧栏');
  }
  for (const resizer of document.querySelectorAll('[data-resizer]')) {
    const kind = resizer.getAttribute('data-resizer');
    if (kind === 'split') resizer.setAttribute('aria-valuenow', String(Math.round(layout.splitRatio * 100)));
    else resizer.setAttribute('aria-valuenow', String(layout.sidebarCollapsed ? 0 : layout.sidebarWidth));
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

function reset() {
  persist(resetLayout(window.localStorage));
}

function beginPointer(event, resizer) {
  if (event.button !== 0) return;
  const kind = resizer.getAttribute('data-resizer');
  const shell = document.querySelector('.app-shell');
  const split = resizer.closest('.c-split');
  if (kind === 'split' && !split) return;
  activeDrag = { kind, resizer, shell, split };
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
  if (activeDrag.kind === 'split' && activeDrag.split) {
    const rect = activeDrag.split.getBoundingClientRect();
    const ratio = clampSplitRatio((event.clientX - rect.left) / Math.max(1, rect.width));
    persist({ ...getLayout(), splitRatio: ratio });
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
  if (kind === 'split') {
    if (event.key === 'ArrowLeft') persist({ ...current, splitRatio: adjustSplitRatio(current.splitRatio, -(step ? SPLIT_STEP_SHIFT : SPLIT_STEP)) });
    else if (event.key === 'ArrowRight') persist({ ...current, splitRatio: adjustSplitRatio(current.splitRatio, step ? SPLIT_STEP_SHIFT : SPLIT_STEP) });
    else if (event.key === 'Home' || event.key === 'End') persist({ ...current, splitRatio: 0.5 });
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
    if (target.closest('[data-layout-reset]')) reset();
  });
  window.addEventListener('resize', () => {
    const current = getLayout();
    const width = clampSidebarWidth(current.sidebarWidth, window.innerWidth);
    if (width !== current.sidebarWidth) persist({ ...current, sidebarWidth: width });
  });
  return getLayout();
}
