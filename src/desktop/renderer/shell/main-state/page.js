/** UI-40 Page：单类型同类型 tabs + 可序列化现场；不包含任何渲染数据。 */
import {
  MAX_TABS_PER_PAGE,
  normalizePageTab,
  pageIdentityOf,
  PAGE_SCENE_VERSION,
  PAGE_TYPES,
} from './tab-id.js';

export const PAGE_STATUSES = ['active', 'background', 'cooling', 'saved', 'exiting', 'restoring'];
export const SCENE_FIELDS = ['scrollByTab', 'selection', 'draft', 'selectedNodeId', 'popover'];

const sceneDefaults = () => ({
  version: PAGE_SCENE_VERSION,
  pageType: null,
  identity: '',
  tabIds: [],
  activeTabId: null,
  scrollByTab: {},
  selection: null,
  draft: null,
  selectedNodeId: null,
  popover: null,
});

export function createEmptyScene() {
  return sceneDefaults();
}

export function createPage(type, tabs = [], activeTabId = null, status = 'active') {
  if (!PAGE_TYPES.includes(type)) return null;
  const choices = tabs.map((tab) => normalizePageTab(tab)).filter((tab) => tab?.type === type);
  if (choices.length === 0) return null;
  const active = choices.some((tab) => tab.id === activeTabId) ? activeTabId : choices[0].id;
  const page = { type, tabs: choices, activeTabId: active, status, scene: sceneDefaults() };
  return syncScene(page);
}

export function createPageFromTab(tab, status = 'active') {
  const normalized = normalizePageTab(tab);
  return normalized ? createPage(normalized.type, [normalized], normalized.id, status) : null;
}

export function activeTabOf(page) {
  return page?.tabs.find((tab) => tab.id === page.activeTabId) ?? null;
}

export function pageIdentityOfPage(page) {
  const active = activeTabOf(page);
  return active ? pageIdentityOf(active) : '';
}

/** 现场只从 Page 身份/tabs/合法 UI 字段重建，任何旧渲染数据不会被带入。 */
export function sceneFromPage(page) {
  const scene = sceneDefaults();
  if (!page) return scene;
  const source = page.scene ?? {};
  scene.pageType = page.type;
  scene.identity = pageIdentityOfPage(page);
  scene.tabIds = page.tabs.map((tab) => tab.id);
  scene.activeTabId = page.activeTabId;
  if (source.scrollByTab && typeof source.scrollByTab === 'object' && !Array.isArray(source.scrollByTab)) {
    scene.scrollByTab = Object.fromEntries(Object.entries(source.scrollByTab)
      .filter(([key, value]) => scene.tabIds.includes(key) && typeof value === 'number' && Number.isFinite(value))
      .map(([key, value]) => [key, value]));
  }
  if (source.selection && typeof source.selection === 'object') {
    const kind = source.selection.kind;
    if (['agent', 'file', 'architecture-node'].includes(kind) && typeof source.selection.id === 'string') {
      scene.selection = { kind, id: source.selection.id };
    }
  }
  if (typeof source.draft === 'string') scene.draft = source.draft;
  if (typeof source.selectedNodeId === 'string') scene.selectedNodeId = source.selectedNodeId;
  if (source.popover && typeof source.popover === 'object') {
    const nodeId = source.popover.nodeId;
    const anchor = source.popover.anchor === 'canvas' ? 'canvas' : 'node';
    if (typeof nodeId === 'string') scene.popover = { nodeId, anchor, pinned: source.popover.pinned === true };
  }
  return scene;
}

export function syncScene(page) {
  if (!page) return page;
  return { ...page, scene: sceneFromPage(page) };
}

export function setScene(page, patch = {}) {
  if (!page) return page;
  const nextScene = { ...(page.scene ?? sceneDefaults()) };
  for (const key of SCENE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(patch, key)) nextScene[key] = patch[key];
  }
  return syncScene({ ...page, scene: nextScene });
}

export function withTab(page, tab) {
  if (!page) return { page: null, status: 'missing' };
  const normalized = normalizePageTab(tab);
  if (!normalized) return { page, status: 'invalid' };
  if (normalized.type !== page.type) return { page, status: 'type-mismatch' };
  const existing = page.tabs.find((candidate) => candidate.id === normalized.id);
  if (existing) {
    return { page: syncScene({ ...page, activeTabId: existing.id }), status: 'focused', tab: existing };
  }
  if (page.tabs.length >= MAX_TABS_PER_PAGE) return { page, status: 'limit' };
  return {
    page: syncScene({ ...page, tabs: [...page.tabs, normalized], activeTabId: normalized.id }),
    status: 'opened',
    tab: normalized,
  };
}

export function withoutTab(page, tabId) {
  if (!page) return null;
  const index = page.tabs.findIndex((tab) => tab.id === tabId);
  if (index < 0) return page;
  const tabs = page.tabs.filter((tab) => tab.id !== tabId);
  if (tabs.length === 0) return null;
  const activeTabId = page.activeTabId === tabId ? (tabs[index] ?? tabs[index - 1] ?? tabs[0]).id : page.activeTabId;
  return syncScene({ ...page, tabs, activeTabId });
}

export function setCamera(page, { scrollTop, tabId } = {}) {
  if (!page || typeof scrollTop !== 'number') return page;
  const key = tabId ?? page.activeTabId;
  if (!key) return page;
  return setScene(page, { scrollByTab: { ...(page.scene?.scrollByTab ?? {}), [key]: scrollTop } });
}
