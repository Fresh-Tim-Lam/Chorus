/**
 * P0 布局纯函数（S3-3g / UI-7）：localStorage `chorus.layout.v1` 的读取/归一化/保存/恢复/重置。
 * 只处理数据，不碰 DOM；DOM 绑定在 layout-ui.js。不引入完整 IDE/停靠。
 */
export const LAYOUT_STORAGE_KEY = 'chorus.layout.v1';
export const SIDEBAR_MIN = 200;
export const SIDEBAR_MAX = 420;
export const SPLIT_MIN = 0.3;
export const SPLIT_MAX = 0.7;
export const FILES_EXPLORER_MIN = 200;
export const FILES_EXPLORER_MAX = 420;
export const FILES_EXPLORER_VIEWER_MIN = 360;
export const DEFAULT_LAYOUT = Object.freeze({
  sidebarWidth: 264,
  sidebarCollapsed: false,
  splitRatio: 0.5,
  filesExplorerWidth: 240,
  filesExplorerCollapsed: false,
});

export function clampSidebarWidth(value, viewportWidth = Number.POSITIVE_INFINITY) {
  const numeric = typeof value === 'number' && Number.isFinite(value) ? value : DEFAULT_LAYOUT.sidebarWidth;
  const viewportMax = Number.isFinite(viewportWidth) ? Math.max(SIDEBAR_MIN, viewportWidth - 560) : SIDEBAR_MAX;
  return Math.round(Math.min(Math.min(SIDEBAR_MAX, viewportMax), Math.max(SIDEBAR_MIN, numeric)));
}

export function clampFilesExplorerWidth(value, splitWidth = Number.POSITIVE_INFINITY) {
  const numeric = typeof value === 'number' && Number.isFinite(value) ? value : DEFAULT_LAYOUT.filesExplorerWidth;
  const available = Number.isFinite(splitWidth) ? splitWidth - FILES_EXPLORER_VIEWER_MIN - 8 : FILES_EXPLORER_MAX;
  const max = Math.max(FILES_EXPLORER_MIN, Math.min(FILES_EXPLORER_MAX, available));
  return Math.round(Math.min(max, Math.max(FILES_EXPLORER_MIN, numeric)));
}

export function clampSplitRatio(value) {
  const numeric = typeof value === 'number' && Number.isFinite(value) ? value : DEFAULT_LAYOUT.splitRatio;
  return Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, Math.round(numeric * 100) / 100));
}

export function normalizeLayout(value) {
  const record = typeof value === 'object' && value !== null ? value : {};
  return {
    sidebarWidth: clampSidebarWidth(record.sidebarWidth),
    sidebarCollapsed: record.sidebarCollapsed === true,
    splitRatio: clampSplitRatio(record.splitRatio),
    filesExplorerWidth: clampFilesExplorerWidth(record.filesExplorerWidth),
    filesExplorerCollapsed: record.filesExplorerCollapsed === true,
  };
}

export function parseLayout(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') return { ...DEFAULT_LAYOUT };
  try {
    return normalizeLayout(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_LAYOUT };
  }
}

export function readLayout(storage = globalThis.localStorage) {
  try {
    return parseLayout(storage?.getItem?.(LAYOUT_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_LAYOUT };
  }
}

export function writeLayout(storage = globalThis.localStorage, layout) {
  const normalized = normalizeLayout(layout);
  try {
    storage?.setItem?.(LAYOUT_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    /* localStorage 不可用/配额满：继续当前会话，不阻塞 UI */
  }
  return normalized;
}

export function resetLayout(storage = globalThis.localStorage) {
  const layout = { ...DEFAULT_LAYOUT };
  writeLayout(storage, layout);
  return layout;
}

export function layoutCssVars(layout) {
  const normalized = normalizeLayout(layout);
  return {
    '--sidebar-width': normalized.sidebarCollapsed ? '0px' : `${normalized.sidebarWidth}px`,
    '--split-a': `${Math.round(normalized.splitRatio * 100)}%`,
    '--files-explorer-width': normalized.filesExplorerCollapsed ? '0px' : `${normalized.filesExplorerWidth}px`,
  };
}

export function adjustSidebarWidth(current, delta) {
  return clampSidebarWidth((normalizeLayout({ sidebarWidth: current }).sidebarWidth) + delta);
}

export function adjustSplitRatio(current, delta) {
  return clampSplitRatio(current + delta);
}

export function adjustFilesExplorerWidth(current, delta) {
  return clampFilesExplorerWidth((normalizeLayout({ filesExplorerWidth: current }).filesExplorerWidth) + delta);
}

export function describeLayout(layout) {
  const normalized = normalizeLayout(layout);
  return normalized.sidebarCollapsed ? '侧栏已折叠' : `侧栏 ${normalized.sidebarWidth}px · 分栏 ${Math.round(normalized.splitRatio * 100)}%`;
}
