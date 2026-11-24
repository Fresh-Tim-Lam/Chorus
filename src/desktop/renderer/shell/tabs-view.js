/** UI-43/44 tabs 渲染：MainState Single/Dual Page tabs；旧 activeRegion 只做 DOM 派生。 */
import { escapeHtml } from '../render-utils.js';
import { actions, activeRegion, activeTab, activeTabFor, currentWorkspace, region as regionOf } from './state/index.js';
import { mountArchitecturePage } from './architecture/architecture-page.js';
import { mountTabContent } from './content/content-view.js';
import { mountTabContextMenu } from './tab-context-menu.js';
import { createPageRuntime } from './runtime/page-runtime.js';
import { declaredAgentName } from './agent-catalog.js';
import { attachHorizontalWheel } from '../ui/scroll/horizontal-wheel.js';
const EMPTY_TEXT = '从左侧选择 Agent 或文件';
const EMPTY_ARCHITECTURE_TEXT = '选择工作区查看 Agent 团队架构';
const REGION_IDS = ['A', 'B'];
const displayTitle = (tab) => (tab.type === 'agent' ? declaredAgentName(tab.agentId) ?? tab.title : tab.title);
export function mountTabManager(options) {
  const {
    regionElements,
    tabListElements,
    contentElements,
    store,
    isNarrow = () => false,
    onToast = () => undefined,
  } = options;
  if (!store) throw new Error('mountTabManager requires ShellState store');
  const getState = () => store.getState();
  const workspace = () => currentWorkspace(getState());
  const workspaceForTab = (tab) => getState().workspaceList.find((item) => item.id === (tab?.workspaceId ?? getState().currentWorkspaceId)) ?? workspace();
  let focusRequest = null;
  const architectureViews = new Map();
  const contentViews = new Map();
  const lastActiveTab = new Map();
  const refitArchitecture = () => window.requestAnimationFrame(() => architectureViews.forEach((view) => view.fit?.()));
  const getTabElement = (regionId, tabId) => {
    const cached = contentViews.get(`${regionId}:${tabId}`);
    if (cached?.element) return cached.element;
    const active = activeTabFor(getState(), regionId);
    return active?.id === tabId ? contentElements[regionId] : null;
  };
  const runtime = createPageRuntime({
    store,
    contentElements,
    getTabElement,
    getState,
    render: () => render(),
    refitArchitecture,
    onToast,
  });
  const { pageForRegion, isRestoringRegion, handleContentReady, shouldRestoreTab, handleTabReady, setAgentDetail, navigationIntent, captureScene, captureTargetScene, applyScene, handleTriggerResult } = runtime;
  const restoringKeys = new Set();
  const contextMenu = mountTabContextMenu((action, context) => {
    if (action === 'close') close(context.regionId, context.tabId);
    else if (action === 'close-others') {
      captureScene(context.regionId);
      store.dispatch(actions.pageCloseOtherTabs(context.regionId, context.tabId));
      render();
      refitArchitecture();
    } else if (action === 'close-right-tabs') {
      captureScene(context.regionId);
      store.dispatch(actions.pageCloseRightTabs(context.regionId, context.tabId));
      render();
      refitArchitecture();
    }
  }, () => {
    if (getState().contextMenu) store.dispatch(actions.contextMenuClose());
  });
  const getContentView = (regionId, tab) => {
    const page = pageForRegion(getState(), regionId);
    const detail = page?.type === 'agent' ? page.scene?.detailTab ?? 'overview' : 'overview';
    const key = `${regionId}:${tab.id}`;
    let view = contentViews.get(key);
    if (!view) {
      const restoringPage = pageForRegion(getState(), regionId)?.status === 'restoring';
      const pendingTab = shouldRestoreTab(regionId, tab.id);
      view = mountTabContent(tab, {
        workspace: workspaceForTab(tab),
        onOpenFile: (item) => navigateFrom(regionId, item),
        detail,
        onDetailChange: (kind) => setAgentDetail(regionId, kind),
        onReady: restoringPage ? () => handleContentReady(regionId, tab, true) : pendingTab ? () => handleTabReady(regionId, tab) : () => undefined,
        onError: restoringPage ? () => handleContentReady(regionId, tab, false) : () => undefined,
      });
      if (view) contentViews.set(key, view);
    }
    if (page?.type === 'agent') view?.setDetail?.(detail);
    return view;
  };

  const tabMarkup = (tab, active, regionId) => `<button class="main-tab${active ? ' is-active' : ''}" type="button" role="tab" aria-selected="${active}" tabindex="${active ? '0' : '-1'}" data-tab-id="${escapeHtml(tab.id)}" data-tab-region="${regionId}">
    <span class="main-tab-title">${escapeHtml(displayTitle(tab))}</span>
    <span class="main-tab-close" data-tab-close="${escapeHtml(tab.id)}" role="button" aria-label="关闭 ${escapeHtml(displayTitle(tab))}">×</span>
  </button>`;

  const scrollActiveIntoView = (tabList) => {
    const active = tabList.querySelector('.main-tab.is-active');
    active?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const contentMarkup = (tab) => {
    if (tab?.kind === 'architecture') return '<div class="architecture-host" data-architecture-host></div>';
    return `<div class="empty-state" data-testid="empty-state">${getState().activity === 'architecture' ? EMPTY_ARCHITECTURE_TEXT : EMPTY_TEXT}</div>`;
  };

  const render = () => {
    const state = getState();
    for (const regionId of REGION_IDS) {
      const target = regionOf(state, regionId);
      const regionEl = regionElements[regionId];
      const tabList = tabListElements[regionId];
      const content = contentElements[regionId];
      if (!regionEl || !tabList || !content) continue;
      regionEl.hidden = !target;
      regionEl.classList.toggle('is-active', activeRegion(state) === regionId);
      if (!target) {
        tabList.innerHTML = '';
        content.innerHTML = contentMarkup(null);
        content.classList.remove('is-restoring', 'is-transitioning');
        continue;
      }
      tabList.innerHTML = target.tabs.map((tab) => tabMarkup(tab, tab.id === target.activeTabId, regionId)).join('');
      scrollActiveIntoView(tabList);
      architectureViews.get(regionId)?.destroy?.();
      architectureViews.delete(regionId);
      const active = activeTabFor(state, regionId);
      const page = pageForRegion(state, regionId);
      const restoring = page?.status === 'restoring';
      const transitioning = ['cooling', 'saved', 'exiting'].includes(page?.status);
      if (restoring) {
        for (const tab of page.tabs) {
          const key = `${regionId}:${tab.id}`;
          if (restoringKeys.has(key)) continue;
          restoringKeys.add(key);
          const stale = contentViews.get(key);
          stale?.destroy?.();
          contentViews.delete(key);
        }
      } else {
        for (const key of restoringKeys) if (key.startsWith(`${regionId}:`)) restoringKeys.delete(key);
      }
      if (active?.kind === 'architecture') {
        content.innerHTML = contentMarkup(active);
        const host = content.querySelector('[data-architecture-host]');
        if (host) {
          const view = mountArchitecturePage(host, {
            workspace: workspaceForTab(active),
            onOpenDetail: (item) => navigateFrom(regionId, item),
          });
          architectureViews.set(regionId, view);
          if (restoring) window.queueMicrotask(() => handleContentReady(regionId, active, true));
          else if (shouldRestoreTab(regionId, active.id)) window.queueMicrotask(() => handleTabReady(regionId, active));
        }
      } else if (active) {
        const view = getContentView(regionId, active);
        if (view?.element) {
          if (content.firstElementChild !== view.element) content.replaceChildren(view.element);
          for (const other of contentViews.values()) if (other?.element && other.element !== view.element) other.element.dispatchEvent(new CustomEvent('chorus:content-hidden'));
          view.element.dispatchEvent(new CustomEvent('chorus:content-shown'));
        } else content.innerHTML = contentMarkup(null);
      } else {
        content.innerHTML = contentMarkup(null);
      }
      content.classList.toggle('is-restoring', Boolean(restoring));
      content.classList.toggle('is-transitioning', Boolean(transitioning));
      let overlay = content.querySelector('[data-testid="page-overlay"]');
      if (restoring || transitioning) {
        if (!overlay) {
          overlay = document.createElement('div');
          overlay.className = 'page-overlay';
          overlay.dataset.testid = 'page-overlay';
          content.append(overlay);
        }
        overlay.textContent = restoring ? '正在恢复页面…' : '正在切换分页面…';
      } else overlay?.remove();
      const activeKey = active?.id ?? null;
      const activeChanged = lastActiveTab.get(regionId) !== activeKey;
      if (active && (activeChanged || shouldRestoreTab(regionId, active.id))) applyScene(regionId, active);
      if (activeChanged) lastActiveTab.set(regionId, activeKey);
      if (regionId === 'A') content.dataset.activeScreen = active?.kind ?? 'workspace';
    }
    if (focusRequest) {
      const target = document.querySelector(`[data-tab-id="${CSS.escape(focusRequest.id)}"][data-tab-region="${focusRequest.region}"]`);
      focusRequest = null;
      target?.focus({ preventScroll: true });
    }
  };

  const open = (item) => {
    captureTargetScene();
    const result = store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: item }, { canFitDual: !isNarrow() }));
    handleTriggerResult(result);
    render();
    fitArchitecture();
    return result;
  };

  const navigateFrom = (sourceRegion, item) => {
    const intent = navigationIntent(sourceRegion, item);
    if (!intent) {
      onToast('无法打开该页签');
      render();
      refitArchitecture();
      return { status: 'no-op', reason: 'unsupported-navigation' };
    }
    captureTargetScene();
    const result = store.dispatch(actions.pageTrigger(
      { intent, targetView: item, sourceSide: sourceRegion === 'B' ? 'right' : 'left' },
      { canFitDual: !isNarrow() },
    ));
    handleTriggerResult(result);
    render();
    refitArchitecture();
    // 同一文件 tab 已存在（含 restored）时把 locate 交给目标侧 view；新 tab 由 mount 时消费 tab.locate。
    const locateRegion = result?.targetSide ? (result.targetSide === 'right' ? 'B' : 'A') : sourceRegion;
    if (item?.kind === 'file') contentViews.get(locateRegion + ':' + activeTabFor(getState(), locateRegion)?.id)?.locateByReference?.({ location: item.locate ?? null, excerpt: item.excerpt ?? '', section: item.section ?? '', label: item.label ?? '', ...(item.binding ? { binding: item.binding } : {}) });
    return result;
  };

  const activate = (regionId, id) => {
    captureScene(regionId);
    const result = store.dispatch(actions.pageActivateTab(regionId, id));
    if (result.status !== 'activated') return;
    focusRequest = { region: regionId, id };
    render();
  };

  const close = (regionId, id) => {
    captureScene(regionId);
    const result = store.dispatch(actions.pageCloseTab(regionId, id));
    render();
    refitArchitecture();
    return result;
  };

  const resize = () => {
    const state = getState();
    if (isNarrow() && state.regions.B) {
      captureScene('A');
      captureScene('B');
      const result = store.dispatch(actions.pageCollapse());
      if (result.status === 'collapsed') onToast('窗口过窄，仅保留当前分页面');
    }
    render();
    refitArchitecture();
  };

  const fitArchitecture = () => refitArchitecture();

  for (const regionId of REGION_IDS) {
    const regionEl = regionElements[regionId];
    const tabList = tabListElements[regionId];
    if (!regionEl || !tabList) continue;
    regionEl.addEventListener('pointerdown', (event) => {
      if (!getState().regions[regionId] || activeRegion(getState()) === regionId) return;
      const interactive = event.target instanceof Element ? event.target.closest('button, a, [data-tab-id]') : null;
      if (interactive) return;
      store.dispatch(actions.pageFocusSide(regionId));
      render();
    });
    attachHorizontalWheel(tabList);
    tabList.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target.closest('[data-tab-id]') : null;
      if (!target) return;
      const closeButton = event.target instanceof Element ? event.target.closest('[data-tab-close]') : null;
      if (closeButton) {
        event.preventDefault();
        event.stopPropagation();
        close(regionId, closeButton.getAttribute('data-tab-close') ?? '');
        return;
      }
      activate(regionId, target.getAttribute('data-tab-id') ?? '');
    });
    tabList.addEventListener('auxclick', (event) => {
      if (event.button !== 1) return;
      const target = event.target instanceof Element ? event.target.closest('[data-tab-id]') : null;
      if (target) close(regionId, target.getAttribute('data-tab-id') ?? '');
    });
    tabList.addEventListener('keydown', (event) => {
      const current = event.target instanceof Element ? event.target.closest('[data-tab-id]') : null;
      if (!current) return;
      const tabs = Array.from(tabList.querySelectorAll('[data-tab-id]'));
      const index = tabs.indexOf(current);
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        tabs[next]?.focus();
      } else if (event.key === 'Delete') {
        event.preventDefault();
        close(regionId, current.getAttribute('data-tab-id') ?? '');
      }
    });
    tabList.addEventListener('contextmenu', (event) => {
      const target = event.target instanceof Element ? event.target.closest('[data-tab-id]') : null;
      if (!target) return;
      event.preventDefault();
      const context = { regionId, tabId: target.getAttribute('data-tab-id') ?? '', x: event.clientX, y: event.clientY, anchor: target };
      store.dispatch(actions.contextMenuOpen({ regionId, tabId: context.tabId, x: context.x, y: context.y }));
      contextMenu.open(context);
    });
  }

  return { render, open, navigateFrom, close, activate, resize, fitArchitecture, state: getState, activeTab: () => activeTab(getState()) };
}
