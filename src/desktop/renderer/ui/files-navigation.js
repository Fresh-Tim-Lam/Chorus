/**
 * Files A-lite 导航纯函数（UI-14/15）：tabs、会话历史、breadcrumb、editor mode。
 * 不碰 DOM/localStorage；workbench/viewer 只消费结果。
 */
export const MAX_FILE_TABS = 10;
export const FILE_HISTORY_LIMIT = 50;
export const EDITOR_MODES = ['preview', 'source'];

export function isSafeFilePath(value) {
  if (typeof value !== 'string' || value.trim() === '') return false;
  if (value.startsWith('/') || value.includes('\\') || value.includes('\0')) return false;
  return !value.split('/').some((segment) => segment === '' || segment === '.' || segment === '..');
}

export function normalizeTabs(value) {
  const tabs = [];
  for (const item of Array.isArray(value) ? value : []) {
    if (!isSafeFilePath(item) || tabs.includes(item)) continue;
    tabs.push(item);
    if (tabs.length === MAX_FILE_TABS) break;
  }
  return tabs;
}

export function normalizeActiveTab(tabs, value) {
  const safeTabs = normalizeTabs(tabs);
  return typeof value === 'string' && safeTabs.includes(value) ? value : safeTabs[0] ?? null;
}

export function openTab(tabs, path) {
  const current = normalizeTabs(tabs);
  if (!isSafeFilePath(path)) return { tabs: current, added: false, limitReached: false };
  if (current.includes(path)) return { tabs: current, added: false, limitReached: false };
  if (current.length >= MAX_FILE_TABS) return { tabs: current, added: false, limitReached: true };
  return { tabs: [...current, path], added: true, limitReached: false };
}

export function closeTab(tabs, active, path) {
  const current = normalizeTabs(tabs);
  const index = current.indexOf(path);
  if (index === -1) return { tabs: current, active: normalizeActiveTab(current, active) };
  const next = current.filter((item) => item !== path);
  if (next.length === 0) return { tabs: [], active: null };
  if (active !== path) return { tabs: next, active: normalizeActiveTab(next, active) };
  return { tabs: next, active: next[Math.min(index, next.length - 1)] ?? null };
}

export function createHistory(initialPath = null) {
  if (!isSafeFilePath(initialPath)) return { entries: [], index: -1 };
  return { entries: [initialPath], index: 0 };
}

export function canGoBack(history) {
  return Boolean(history && history.index > 0);
}

export function canGoForward(history) {
  return Boolean(history && history.index >= 0 && history.index < (history.entries?.length ?? 0) - 1);
}

export function pushHistory(history, path) {
  const current = history && Array.isArray(history.entries) ? history : { entries: [], index: -1 };
  if (!isSafeFilePath(path) || current.entries[current.index] === path) return current;
  const entries = current.entries.slice(0, current.index + 1);
  entries.push(path);
  while (entries.length > FILE_HISTORY_LIMIT) entries.shift();
  return { entries, index: entries.length - 1 };
}

export function moveHistory(history, delta) {
  const current = history && Array.isArray(history.entries) ? history : { entries: [], index: -1 };
  const nextIndex = current.index + (delta < 0 ? -1 : 1);
  if (nextIndex < 0 || nextIndex >= current.entries.length) return { history: current, path: null, moved: false };
  return { history: { entries: current.entries, index: nextIndex }, path: current.entries[nextIndex] ?? null, moved: true };
}

export function normalizeEditorMode(value) {
  return EDITOR_MODES.includes(value) ? value : 'preview';
}

export function breadcrumbSegments(pathname) {
  const root = { label: 'workspace', path: '', kind: 'root' };
  if (!isSafeFilePath(pathname)) return [root];
  const parts = pathname.split('/');
  const file = parts.pop();
  const segments = [root];
  let current = '';
  for (const part of parts) {
    current = current ? `${current}/${part}` : part;
    segments.push({ label: part, path: current, kind: 'dir' });
  }
  if (file) segments.push({ label: file, path: pathname, kind: 'file' });
  return segments;
}
