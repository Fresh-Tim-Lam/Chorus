/** UI-27/31 动态页签 + 双 pane 视图：状态来自 ShellState store，DOM 只渲染/发 action。 */
import { escapeHtml } from '../render-utils.js';
import { actions, activeTab, activeTabInPane, canSplit, canSplitClose, currentWorkspace, lastWorkspaceTab } from './state/index.js';
import { mountArchitecturePage } from './architecture/architecture-page.js';
import { mountTabContent } from './content/content-view.js';
import { mountTabContextMenu } from './tab-context-menu.js';

const EMPTY_TEXT = '从左侧选择 Agent 或文件';
const EMPTY_ARCHITECTURE_TEXT = '选择工作区查看 Agent 团队架构';
const PANE_IDS = ['left', 'right'];

export function mountTabManager(options) {
  const {
    paneElements,
    tabListElements,
    contentElements,
    store,
    isNarrow = () => false,
    onModeChange = () => undefined,
    onToast = () => undefined,
  } = options;
  if (!store) throw new Error('mountTabManager requires ShellState store');
  const getState = () => store.getState();
  const workspace = () => currentWorkspace(getState());
  const workspaceForTab = (tab) => getState().workspaceList.find((item) => item.id === (tab?.workspaceId ?? getState().currentWorkspaceId)) ?? workspace();
  let lastMode = null;
  let focusRequest = null;
  const architectureViews = new Map();
  const contentViews = new Map();
  const refitArchitecture = () => window.requestAnimationFrame(() => architectureViews.forEach((view) => view.fit?.()));
  const openTabInActivePane = (item) => open(item);
  const contextMenu = mountTabContextMenu((action, context) => {
    if (action === 'split') {
      const state = getState();
      const current = activeTab(state);
      if (isNarrow()) { onToast('窗口太窄，无法分屏'); return; }
      if (!current || !canSplit(state)) return;
      const result = store.dispatch(actions.splitMove(state.activePane, current.id));
      if (result.status === 'moved') { render(); refitArchitecture(); }
    } else if (action === 'close-split') {
      const result = store.dispatch(actions.splitClose());
      if (result.status === 'limit') onToast('合并后超过 10 个页签，先关闭右侧页签');
      render();
      refitArchitecture();
    } else if (action === 'close') {
      close(context.paneId, context.tabId);
    } else if (action === 'close-others') {
      store.dispatch(actions.closeOtherTabs(context.paneId, context.tabId));
      render();
      refitArchitecture();
    } else if (action === 'close-right-tabs') {
      store.dispatch(actions.closeTabsToRight(context.paneId, context.tabId));
      render();
      refitArchitecture();
    }
  }, () => {
    if (getState().contextMenu) store.dispatch(actions.contextMenuClose());
  });

  const getContentView = (paneId, tab) => {
    const key = `${paneId}:${tab.id}`;
    let view = contentViews.get(key);
    if (!view) {
      view = mountTabContent(tab, { workspace: workspaceForTab(tab) });
      if (view) contentViews.set(key, view);
    }
    return view;
  };

  const tabMarkup = (tab, active, paneId) => `<button class="main-tab${active ? ' is-active' : ''}" type="button" role="tab" aria-selected="${active}" tabindex="${active ? '0' : '-1'}" data-tab-id="${escapeHtml(tab.id)}" data-tab-pane="${paneId}">
    <span class="main-tab-title">${escapeHtml(tab.title)}</span>
    <span class="main-tab-close" data-tab-close="${escapeHtml(tab.id)}" role="button" aria-label="关闭 ${escapeHtml(tab.title)}">×</span>
  </button>`;

  const contentMarkup = (tab) => {
    if (!tab || tab.kind !== 'architecture') return `<div class="empty-state" data-testid="empty-state">${getState().activity === 'architecture' ? EMPTY_ARCHITECTURE_TEXT : EMPTY_TEXT}</div>`;
    return '<div class="architecture-host" data-architecture-host></div>';
  };

  const render = () => {
    const state = getState();
    for (const paneId of PANE_IDS) {
      const pane = state.panes[paneId];
      const paneEl = paneElements[paneId];
      const tabList = tabListElements[paneId];
      const content = contentElements[paneId];
      if (!paneEl || !tabList || !content) continue;
      paneEl.hidden = paneId === 'right' && !state.split;
      paneEl.classList.toggle('is-active', state.activePane === paneId);
      tabList.innerHTML = pane.tabs.map((tab) => tabMarkup(tab, tab.id === pane.activeTabId, paneId)).join('');
      architectureViews.get(paneId)?.destroy?.();
      architectureViews.delete(paneId);
      const active = activeTabInPane(state, paneId);
      if (active?.kind === 'architecture') {
        content.innerHTML = contentMarkup(active);
        const host = content.querySelector('[data-architecture-host]');
        if (host) {
          const view = mountArchitecturePage(host, {
            workspace: workspaceForTab(active),
            onOpenDetail: openTabInActivePane,
          });
          architectureViews.set(paneId, view);
          window.requestAnimationFrame(() => view.fit?.());
        }
      } else if (active) {
        const view = getContentView(paneId, active);
        if (view) {
          if (content.firstElementChild !== view.element) content.replaceChildren(view.element);
        } else {
          content.innerHTML = contentMarkup(null);
        }
      } else {
        content.innerHTML = contentMarkup(null);
      }
      if (paneId === 'left') content.dataset.activeScreen = active?.kind ?? 'workspace';
    }
    const mode = activeTab(state)?.kind === 'architecture' ? 'architecture' : 'workspace';
    if (mode !== lastMode) {
      lastMode = mode;
      onModeChange(mode);
    }
    if (focusRequest) {
      const target = document.querySelector(`[data-tab-id="${CSS.escape(focusRequest.id)}"][data-tab-pane="${focusRequest.pane}"]`);
      focusRequest = null;
      target?.focus({ preventScroll: true });
    }
  };

  const open = (item) => {
    const result = store.dispatch(actions.openView(item));
    if (result.status === 'limit') onToast('每个 pane 最多 10 个页签，请先关闭页签');
    else if (result.status === 'invalid') onToast('无法打开该页签');
    render();
    return result;
  };

  const activate = (paneId, id) => {
    const result = store.dispatch(actions.activateTab(paneId, id));
    if (result.status !== 'activated') return;
    focusRequest = { pane: paneId, id };
    render();
  };

  const close = (paneId, id) => {
    const result = store.dispatch(actions.closeTab(paneId, id));
    render();
    return result;
  };

  const split = () => {
    if (isNarrow()) {
      onToast('窗口太窄，无法分屏');
      return { status: 'narrow' };
    }
    const state = getState();
    const active = activeTab(state);
    if (!active) return { status: 'missing' };
    const result = store.dispatch(actions.splitMove(state.activePane, active.id));
    render();
    refitArchitecture();
    return result;
  };

  const closeRight = () => {
    const result = store.dispatch(actions.splitClose());
    if (result.status === 'limit') onToast('合并后超过 10 个页签，先关闭右侧页签');
    render();
    refitArchitecture();
    return result;
  };

  const restoreWorkspace = () => {
    const target = lastWorkspaceTab(getState());
    if (target) activate(target.paneId, target.tab.id);
    else {
      store.dispatch(actions.activitySelect('workspace'));
      render();
    }
  };

  const openArchitecture = () => open({ kind: 'architecture' });

  const resize = () => {
    const state = getState();
    if (isNarrow() && state.split) {
      const result = store.dispatch(actions.splitClose());
      if (result.status === 'limit') onToast('窄窗且合并超过 10 个页签，请先关闭右侧页签');
    }
    render();
    refitArchitecture();
  };

  const fitArchitecture = () => refitArchitecture();

  for (const paneId of PANE_IDS) {
    const host = tabListElements[paneId];
    if (!host) continue;
    host.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const closeButton = target.closest('[data-tab-close]');
      if (closeButton) {
        event.preventDefault();
        event.stopPropagation();
        close(paneId, closeButton.getAttribute('data-tab-close') ?? '');
        return;
      }
      const tab = target.closest('[data-tab-id]');
      if (tab) activate(paneId, tab.getAttribute('data-tab-id') ?? '');
    });
    host.addEventListener('auxclick', (event) => {
      if (event.button !== 1) return;
      const target = event.target instanceof Element ? event.target.closest('[data-tab-id]') : null;
      if (target) close(paneId, target.getAttribute('data-tab-id') ?? '');
    });
    host.addEventListener('contextmenu', (event) => {
      const target = event.target instanceof Element ? event.target.closest('[data-tab-id]') : null;
      if (!target) return;
      event.preventDefault();
      const state = getState();
      const context = { paneId, tabId: target.getAttribute('data-tab-id') ?? '', narrow: isNarrow(), canSplit: canSplit(state, { narrow: isNarrow() }), canCloseSplit: canSplitClose(state) };
      store.dispatch(actions.contextMenuOpen({ ...context, x: event.clientX, y: event.clientY }));
      contextMenu.open({ ...context, x: event.clientX, y: event.clientY, split: state.split, anchor: target });
    });
    host.addEventListener('keydown', (event) => {
      const current = event.target instanceof Element ? event.target.closest('[data-tab-id]') : null;
      if (!current) return;
      const tabs = Array.from(host.querySelectorAll('[data-tab-id]'));
      const index = tabs.indexOf(current);
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate(paneId, current.getAttribute('data-tab-id') ?? '');
        return;
      }
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      const target = tabs[next];
      if (target) {
        focusRequest = { pane: paneId, id: target.getAttribute('data-tab-id') ?? '' };
        render();
      }
    });
  }

  render();
  return { render, open, openArchitecture, restoreWorkspace, split, closeRight, close, activate, resize, fitArchitecture, state: getState, activeTab: () => activeTab(getState()) };
}
