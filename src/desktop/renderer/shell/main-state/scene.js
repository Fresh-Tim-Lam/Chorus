/** UI-40 PageScene archive：仅可序列化 UI 状态；内存 LRU（≤8/8KB/64KB）；restore consume。 */
import { PAGE_TYPES, pageIdentityOf, sceneKey } from './tab-id.js';
import { normalizeScrollByTab, sceneFromPage, AGENT_DETAIL_KINDS } from './page.js';

export const MAX_SCENES = 8;
export const MAX_SCENE_BYTES = 8 * 1024;
export const MAX_TOTAL_BYTES = 64 * 1024;
const FORBIDDEN_SEGMENTS = ['content', 'html', 'response', 'payload', 'dom', 'buffer', 'rendered', 'commandResult', 'result'];

export function createSceneArchive(options = {}) {
  return {
    version: 'chorus.pageSceneArchive.v1',
    entries: [],
    totalBytes: 0,
    maxScenes: options.maxScenes ?? MAX_SCENES,
    maxSceneBytes: options.maxSceneBytes ?? MAX_SCENE_BYTES,
    maxTotalBytes: options.maxTotalBytes ?? MAX_TOTAL_BYTES,
  };
}

function byteLength(value) {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

function sanitizeValue(value) {
  if (Array.isArray(value)) return value.map((item) => sanitizeValue(item));
  if (value && typeof value === 'object') {
    const result = {};
    for (const [key, child] of Object.entries(value)) {
      if (FORBIDDEN_SEGMENTS.some((segment) => key.toLowerCase().includes(segment.toLowerCase()))) continue;
      if (typeof child === 'function') continue;
      result[key] = sanitizeValue(child);
    }
    return result;
  }
  return value;
}

export function sanitizeScene(scene) {
  const rawScrollByTab = scene?.scrollByTab;
  const safe = sanitizeValue(scene ?? {});
  const tabIds = Array.isArray(safe.tabIds) ? safe.tabIds.filter((id) => typeof id === 'string') : [];
  const scrollSource = rawScrollByTab && typeof rawScrollByTab === 'object' && !Array.isArray(rawScrollByTab)
    ? rawScrollByTab
    : safe.scrollByTab && typeof safe.scrollByTab === 'object' && !Array.isArray(safe.scrollByTab) ? safe.scrollByTab : {};
  const scrollByTab = normalizeScrollByTab(scrollSource, tabIds.slice(0, 10));
  const selection = safe.selection && typeof safe.selection === 'object'
    && ['agent', 'file', 'architecture-node'].includes(safe.selection.kind)
    && typeof safe.selection.id === 'string'
    ? { kind: safe.selection.kind, id: safe.selection.id }
    : null;
  const popover = safe.popover && typeof safe.popover === 'object' && typeof safe.popover.nodeId === 'string'
    ? { nodeId: safe.popover.nodeId, anchor: safe.popover.anchor === 'canvas' ? 'canvas' : 'node', pinned: safe.popover.pinned === true }
    : null;
  const detailTab = safe.pageType === 'agent' && AGENT_DETAIL_KINDS.includes(safe.detailTab) ? safe.detailTab : null;
  return {
    version: 'chorus.pageScene.v1',
    pageType: PAGE_TYPES.includes(safe.pageType) ? safe.pageType : null,
    identity: typeof safe.identity === 'string' ? safe.identity : '',
    tabIds,
    activeTabId: typeof safe.activeTabId === 'string' ? safe.activeTabId : null,
    scrollByTab,
    selection,
    draft: typeof safe.draft === 'string' ? safe.draft : null,
    selectedNodeId: typeof safe.selectedNodeId === 'string' ? safe.selectedNodeId : null,
    popover,
    detailTab,
  };
}

export function sceneBytes(scene) {
  return byteLength(sanitizeScene(scene));
}

export function sceneKeyFor(scene) {
  return scene?.pageType && scene?.identity ? sceneKey(scene.pageType, scene.identity) : null;
}

function cloneArchive(archive) {
  return { ...archive, entries: archive.entries.map((entry) => ({ ...entry, scene: { ...entry.scene } })) };
}

function recalc(archive) {
  archive.totalBytes = archive.entries.reduce((sum, entry) => sum + entry.bytes, 0);
  return archive;
}

export function putScene(archive, scene) {
  const safe = sanitizeScene(scene);
  const key = sceneKeyFor(safe);
  if (!key) return { archive, status: 'invalid' };
  const bytes = byteLength(safe);
  if (bytes > archive.maxSceneBytes) return { archive, status: 'too-large', key, bytes };
  const next = cloneArchive(archive).entries.filter((entry) => entry.key !== key);
  next.push({ key, bytes, scene: safe });
  let nextArchive = recalc({ ...archive, entries: next });
  while (nextArchive.entries.length > archive.maxScenes) nextArchive.entries.shift();
  while (nextArchive.entries.length > 1 && nextArchive.totalBytes > archive.maxTotalBytes) nextArchive.entries.shift();
  nextArchive = recalc(nextArchive);
  return { archive: nextArchive, status: 'saved', key, bytes };
}

export function takeScene(archive, type, identity) {
  if (!type || !identity) return { archive, status: 'invalid', scene: null };
  const key = sceneKey(type, identity);
  const entry = archive.entries.find((candidate) => candidate.key === key);
  if (!entry) return { archive, status: 'miss', scene: null };
  const nextArchive = recalc({ ...archive, entries: archive.entries.filter((candidate) => candidate.key !== key) });
  return { archive: nextArchive, status: 'consumed', scene: { ...entry.scene }, key };
}

export function peekScene(archive, type, identity) {
  return archive.entries.find((entry) => entry.key === sceneKey(type, identity))?.scene ?? null;
}

/** 恢复时允许从任意 tab 身份找回整页 scene；取 tabIds 最全的候选（关闭顺序不同也可恢复全部 tabs）。 */
function bestSceneForTab(archive, type, tabId) {
  if (!type || !tabId) return null;
  const candidates = archive.entries.filter((entry) => entry.scene?.pageType === type && Array.isArray(entry.scene.tabIds) && entry.scene.tabIds.includes(tabId));
  if (!candidates.length) return null;
  return candidates.reduce((best, entry) => (entry.scene.tabIds.length >= best.scene.tabIds.length ? entry : best));
}

export function peekSceneForTab(archive, type, tabId) {
  return bestSceneForTab(archive, type, tabId)?.scene ?? null;
}

export function takeSceneForTab(archive, type, tabId) {
  const entry = bestSceneForTab(archive, type, tabId);
  if (!entry) return { archive, status: 'miss', scene: null };
  const nextArchive = recalc({ ...archive, entries: archive.entries.filter((candidate) => candidate.key !== entry.key) });
  return { archive: nextArchive, status: 'consumed', scene: { ...entry.scene }, key: entry.key };
}

export const consumeScene = takeScene;

export function savePageScene(archive, page) {
  return putScene(archive, sceneFromPage(page));
}

export function archiveBytes(archive) {
  return archive.totalBytes;
}

export function sceneIdentityOf(scene) {
  return scene?.identity ?? '';
}

export function pageSceneIdentity(page) {
  return pageIdentityOf(page?.tabs?.find((tab) => tab.id === page.activeTabId));
}
