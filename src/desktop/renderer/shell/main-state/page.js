/** UI-40 Page：单类型同类型 tabs + 可序列化现场；不包含任何渲染数据。 */
import {
  MAX_TABS_PER_PAGE,
  normalizeLocateIntent,
  normalizePageTab,
  pageIdentityOf,
  PAGE_SCENE_VERSION,
  PAGE_TYPES,
} from './tab-id.js';
export const PAGE_STATUSES = ['active', 'background', 'cooling', 'saved', 'exiting', 'restoring'];
export const AGENT_DETAIL_TABS = [
  { kind: 'overview', title: '概览' },
  { kind: 'session', title: '会话' },
  { kind: 'files', title: '文件引用' },
];
export const AGENT_DETAIL_KINDS = AGENT_DETAIL_TABS.map((tab) => tab.kind);
export const SCENE_FIELDS = ['scrollByTab', 'selection', 'draft', 'selectedNodeId', 'popover', 'detailTab'];
export const MAX_SCROLL_KEYS_PER_TAB = 16;
export const SCROLL_KEYS = [
  'main', 'content', 'file-code', 'file-content', 'agent-detail',
  'agent-session', 'agent-commands', 'architecture-page', 'architecture-viewport', 'details',
];

/** scrollByTab 兼容 UI-45 前的单 number 与新的 per-tab scrollKey 对象；只保留稳定 key/有限数字。 */
export function normalizeScrollByTab(input, tabIds = []) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const allowedTabs = tabIds.length ? new Set(tabIds) : null;
  const output = {};
  for (const [tabId, value] of Object.entries(input)) {
    if (typeof tabId !== 'string' || (allowedTabs && !allowedTabs.has(tabId))) continue;
    if (typeof value === 'number' && Number.isFinite(value)) {
      output[tabId] = { main: value };
      continue;
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const record = {};
    for (const [key, scrollTop] of Object.entries(value).slice(0, MAX_SCROLL_KEYS_PER_TAB)) {
      if (!SCROLL_KEYS.includes(key) || typeof scrollTop !== 'number' || !Number.isFinite(scrollTop)) continue;
      record[key] = scrollTop;
    }
    if (Object.keys(record).length) output[tabId] = record;
  }
  return output;
}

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
  detailTab: null,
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
    scene.scrollByTab = normalizeScrollByTab(source.scrollByTab, scene.tabIds);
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
  if (page.type === 'agent' && AGENT_DETAIL_KINDS.includes(source.detailTab)) scene.detailTab = source.detailTab;
  return scene;
}

export function agentDetailKind(page) {
  return page?.type === 'agent' && AGENT_DETAIL_KINDS.includes(page.scene?.detailTab) ? page.scene.detailTab : 'overview';
}

/** v0.7 identity 语义：Agent 只恢复目标 agent；File/Architecture 只恢复同 workspace tabs。 */
export function tabsFromScene(scene, target, options = {}) {
  const restored = (scene?.tabIds ?? [])
    .map((id) => normalizePageTab({ id }, options.currentWorkspaceId))
    .filter((candidate) => candidate?.type === target.type);
  let tabs = restored.length ? restored : [target];
  if (options.singletonPages && target.type === 'file') return tabs.slice(0, MAX_TABS_PER_PAGE);
  if (options.identityScoped) {
    if (target.type === 'agent') tabs = [target];
    else tabs = tabs.filter((candidate) => candidate.workspaceId === target.workspaceId);
    if (!tabs.length) tabs = [target];
  }
  return tabs.slice(0, MAX_TABS_PER_PAGE);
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

export function pageAcceptsTab(page, tab, { identityScoped = false } = {}) {
  if (!page || !tab || tab.type !== page.type) return false;
  if (!identityScoped) return true;
  const active = page.tabs[0];
  if (page.type === 'agent') return active?.agentId === tab.agentId;
  if (page.type === 'file') return active?.workspaceId === tab.workspaceId;
  return active?.workspaceId === tab.workspaceId;
}

export function withTab(page, tab, options = {}) {
  if (!page) return { page: null, status: 'missing' };
  const normalized = normalizePageTab(tab);
  if (!normalized) return { page, status: 'invalid' };
  if (normalized.type !== page.type) return { page, status: 'type-mismatch' };
  if (!pageAcceptsTab(page, normalized, options)) {
    return { page, status: page.type === 'agent' ? 'identity-mismatch' : 'workspace-mismatch' };
  }
  const existing = page.tabs.find((candidate) => candidate.id === normalized.id);
  if (existing) {
    // 同一文件 tab 已存在：激活并把新定位意图交给已有 view（不新建重复 tab）。
    const locate = normalizeLocateIntent(normalized.locate);
    if (locate) return { page: syncScene({ ...page, activeTabId: existing.id }), status: 'relocated', tab: existing, locate };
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

export function setCamera(page, { scrollTop, tabId, key = 'main' } = {}) {
  if (!page || typeof scrollTop !== 'number') return page;
  const targetTab = tabId ?? page.activeTabId;
  if (!targetTab) return page;
  const scrollByTab = normalizeScrollByTab(page.scene?.scrollByTab, page.tabs.map((tab) => tab.id));
  const prior = typeof scrollByTab[targetTab] === 'object' ? scrollByTab[targetTab] : {};
  return setScene(page, { scrollByTab: { ...scrollByTab, [targetTab]: { ...prior, [key]: scrollTop } } });
}

/** 同一 Page 已存在时把 archive 完整 tab 条合并进来；不替换已有 tabs，不丢身份/顺序。 */
export function mergeRestoredPage(existingPage, restoredPage, targetTabId) {
  if (!restoredPage || !Array.isArray(restoredPage.tabs)) return { ...withTab(existingPage, activeTabOf(restoredPage)), restored: false };
  const tabs = [...existingPage.tabs];
  for (const tab of restoredPage.tabs) {
    if (tabs.some((candidate) => candidate.id === tab.id)) continue;
    if (tabs.length >= MAX_TABS_PER_PAGE) break;
    tabs.push(tab);
  }
  if (!tabs.some((tab) => tab.id === targetTabId)) return { ...withTab(existingPage, activeTabOf(restoredPage)), restored: false };
  const page = syncScene({ ...existingPage, tabs, activeTabId: targetTabId });
  const scrollByTab = normalizeScrollByTab(
    { ...(existingPage.scene?.scrollByTab ?? {}), ...(restoredPage.scene?.scrollByTab ?? {}) },
    tabs.map((tab) => tab.id),
  );
  const restoredScene = restoredPage.scene ?? {};
  page.scene = {
    ...page.scene,
    scrollByTab,
    draft: typeof restoredScene.draft === 'string' && !existingPage.scene?.draft ? restoredScene.draft : page.scene.draft,
    selection: restoredScene.selection ?? page.scene.selection,
    selectedNodeId: restoredScene.selectedNodeId ?? page.scene.selectedNodeId,
    popover: restoredScene.popover ?? page.scene.popover,
  };
  return { page: syncScene(page), status: 'opened', tab: activeTabOf(page), restored: true };
}
