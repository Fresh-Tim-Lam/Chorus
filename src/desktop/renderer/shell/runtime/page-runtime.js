/** UI-43/45 tabs 页面运行时：多 tab 全量 scene 捕获、restoring ready、逐 tab 懒恢复。 */
import { actions } from '../state/index.js';

const SCROLL_TARGETS = [
  ['main', null],
  ['content', '.content-pane'],
  ['file-code', '[data-testid="file-code"]'],
  ['file-content', '[data-testid="file-content"]'],
  ['agent-detail', '.agent-detail-content'],
  ['agent-session', '[data-testid="agent-session"]'],
  ['agent-commands', '[data-testid="agent-session-commands"]'],
  ['architecture-page', '[data-testid="architecture-page"]'],
  ['architecture-viewport', '[data-testid="architecture-viewport"]'],
  ['details', '.detail-fields'],
];
const MAX_SCROLL_KEYS = 16;
const asRecord = (value) => (typeof value === 'number' ? { main: value } : value && typeof value === 'object' && !Array.isArray(value) ? value : {});

export function createPageRuntime({ store, contentElements, getTabElement = () => null, getState, render, refitArchitecture = () => undefined, onToast = () => undefined }) {
  let transitionTimer = null;
  const pendingSceneTabs = new Set();

  const sideForRegion = (regionId) => (regionId === 'B' ? 'right' : 'left');
  const pageForRegion = (state, regionId) => {
    const main = state.mainState;
    if (!main) return null;
    if (main.kind === 'single') return regionId === 'A' ? main.page : null;
    if (main.kind === 'dual') return regionId === 'A' ? main.left : main.right;
    return null;
  };
  const isRestoringRegion = (state, regionId) => pageForRegion(state, regionId)?.status === 'restoring';
  const tabKey = (regionId, tabId) => `${regionId}:${tabId}`;
  const shouldRestoreTab = (regionId, tabId) => pendingSceneTabs.has(tabKey(regionId, tabId));
  const hostFor = (regionId, tabId) => getTabElement(regionId, tabId) ?? null;
  const scrollElementFor = (regionId, tabId, key) => {
    const host = hostFor(regionId, tabId);
    if (key === 'main') return contentElements[regionId] ?? host;
    if (!host) return null;
    const selector = SCROLL_TARGETS.find(([candidate]) => candidate === key)?.[1];
    if (!selector) return null;
    if (typeof host.matches === 'function' && host.matches(selector)) return host;
    return typeof host.querySelector === 'function' ? host.querySelector(selector) : null;
  };
  const captureTabScroll = (regionId, tab) => {
    const host = hostFor(regionId, tab.id);
    if (!host) return null;
    const record = {};
    for (const [key] of SCROLL_TARGETS.slice(0, MAX_SCROLL_KEYS)) {
      const element = scrollElementFor(regionId, tab.id, key);
      if (!element || typeof element.scrollTop !== 'number' || !Number.isFinite(element.scrollTop)) continue;
      if (element.scrollTop !== 0 || element.scrollHeight > element.clientHeight) record[key] = Math.round(element.scrollTop);
    }
    return Object.keys(record).length ? record : null;
  };
  const applyScene = (regionId, tab) => {
    const page = pageForRegion(getState(), regionId);
    const scene = page?.scene;
    if (!scene) return;
    const record = asRecord(scene.scrollByTab?.[tab.id]);
    for (const [key, scrollTop] of Object.entries(record)) {
      if (typeof scrollTop !== 'number' || !Number.isFinite(scrollTop)) continue;
      const element = scrollElementFor(regionId, tab.id, key);
      if (element) element.scrollTop = scrollTop;
    }
    const content = contentElements[regionId];
    const input = content?.querySelector('[data-testid="lead-composer-input"]');
    if (input && typeof scene.draft === 'string') input.value = scene.draft;
  };
  const captureScene = (regionId) => {
    const page = pageForRegion(getState(), regionId);
    if (!page) return;
    const scrollByTab = { ...(page.scene?.scrollByTab ?? {}) };
    for (const tab of page.tabs) {
      const captured = captureTabScroll(regionId, tab);
      if (captured) scrollByTab[tab.id] = { ...asRecord(scrollByTab[tab.id]), ...captured };
    }
    const content = contentElements[regionId];
    const input = content?.querySelector('[data-testid="lead-composer-input"]');
    const patch = { scrollByTab };
    if (input) patch.draft = input.value;
    store.dispatch(actions.pageUpdateScene(sideForRegion(regionId), patch));
  };
  const captureTargetScene = () => {
    const main = getState().mainState;
    if (main?.kind !== 'dual') return;
    captureScene(main.activeSide === 'left' ? 'B' : 'A');
  };
  const markPendingTabs = (regionId) => {
    const page = pageForRegion(getState(), regionId);
    for (const tab of page?.tabs ?? []) {
      if (tab.id !== page.activeTabId) pendingSceneTabs.add(tabKey(regionId, tab.id));
    }
  };
  const handleTabReady = (regionId, tab) => {
    if (!shouldRestoreTab(regionId, tab.id)) return;
    applyScene(regionId, tab);
    pendingSceneTabs.delete(tabKey(regionId, tab.id));
  };
  const setAgentDetail = (regionId, kind) => {
    store.dispatch(actions.pageUpdateScene(sideForRegion(regionId), { detailTab: kind }));
  };
  const handleContentReady = (regionId, tab, ok) => {
    if (isRestoringRegion(getState(), regionId)) {
      const result = store.dispatch(actions.pageFinishRestore(sideForRegion(regionId), { ok, now: Date.now() }));
      if (result.status === 'restored') {
        applyScene(regionId, tab);
        markPendingTabs(regionId);
      }
      render();
      refitArchitecture();
      return;
    }
    handleTabReady(regionId, tab);
  };
  const driveTransition = () => {
    if (transitionTimer) return;
    const phases = ['saved', 'exiting', 'replaced'];
    let index = 0;
    const step = () => {
      const phase = phases[index];
      index += 1;
      if (!phase) { transitionTimer = null; return; }
      store.dispatch(actions.pageAdvance(phase, Date.now()));
      render();
      refitArchitecture();
      if (index >= phases.length) { transitionTimer = null; return; }
      transitionTimer = window.setTimeout(step, 140);
    };
    transitionTimer = window.setTimeout(step, 80);
  };
  const handleTriggerResult = (result) => {
    if (!result) return;
    if (result.status === 'blocked') onToast(result.reason === 'limit' ? '每个分页面最多 10 个页签，请先关闭页签' : '当前正在切换分页面，请稍候');
    else if (result.status === 'narrow') onToast('窗口过窄，无法再开一个分页面');
    else if (result.status === 'invalid' || result.status === 'no-op') onToast('无法打开该页签');
    else if (result.status === 'replaced') { if (store.getState().mainState?.transition) { onToast('正在切换分页面…'); driveTransition(); } }
  };
  const navigationIntent = (sourceRegion, item) => {
    const main = getState().mainState;
    const source = main?.kind === 'dual' ? pageForRegion({ mainState: main }, sourceRegion) : main?.kind === 'single' ? main.page : null;
    const targetType = item?.kind;
    if (source?.type === 'architecture' && targetType === 'agent') return 'architecture-to-agent';
    if (source?.type === 'agent' && targetType === 'file') return 'agent-to-file';
    if (source?.type === 'file' && targetType === 'file') return 'file-to-file';
    if (source?.type === 'decision' && targetType === 'file') return 'decision-to-file';
    return null;
  };
  return {
    sideForRegion,
    pageForRegion,
    isRestoringRegion,
    shouldRestoreTab,
    captureScene,
    captureTargetScene,
    applyScene,
    handleContentReady,
    handleTabReady,
    setAgentDetail,
    handleTriggerResult,
    navigationIntent,
    driveTransition,
  };
}
