/**
 * P0 布局纯函数（S3-3g / UI-7）：localStorage `chorus.layout.v1` 的读取/归一化/保存/恢复/重置。
 * 只处理数据，不碰 DOM；DOM 绑定在 layout-ui.js。不引入完整 IDE/停靠。
 */
import { normalizeActiveTab, normalizeEditorMode, normalizeTabs } from './files-navigation.js';

export const LAYOUT_STORAGE_KEY = 'chorus.layout.v1';
export const SIDEBAR_MIN = 200;
export const SIDEBAR_MAX = 420;
export const SPLIT_MIN = 0.3;
export const SPLIT_MAX = 0.7;
export const FILES_EXPLORER_MIN = 200;
export const FILES_EXPLORER_MAX = 320;
export const FILES_EXPLORER_VIEWER_MIN = 360;
export const PREVIEW_MIN = 300;
export const PREVIEW_MAX = 480;
export const SESSIONS_PANEL_MIN = 240;
export const SESSIONS_PANEL_MAX = 320;
export const SESSIONS_MAIN_MIN = 480;
const SESSIONS_ID_PATTERN = /^C-\d+$/;

export function normalizeSessionsSelectedId(value) {
  return typeof value === 'string' && SESSIONS_ID_PATTERN.test(value) ? value : null;
}

export const DEFAULT_LAYOUT = Object.freeze({
  sidebarWidth: 264,
  sidebarCollapsed: false,
  splitRatio: 0.5,
  filesExplorerWidth: 260,
  filesExplorerCollapsed: false,
  filesTabs: [],
  filesActiveTab: null,
  filesEditorMode: 'preview',
  filesPreviewWidth: 360,
  filesPreviewCollapsed: true,
  sessionsListWidth: 260,
  sessionsContextWidth: 260,
  sessionsContextCollapsed: false,
  sessionsSelectedId: null,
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

export function clampPreviewWidth(value) {
  const numeric = typeof value === 'number' && Number.isFinite(value) ? value : DEFAULT_LAYOUT.filesPreviewWidth;
  return Math.round(Math.min(PREVIEW_MAX, Math.max(PREVIEW_MIN, numeric)));
}

function clampSessionsPanelWidth(value, splitWidth) {
  const numeric = typeof value === 'number' && Number.isFinite(value) ? value : 260;
  const available = Number.isFinite(splitWidth) ? splitWidth - SESSIONS_MAIN_MIN - 16 : SESSIONS_PANEL_MAX;
  const max = Math.max(SESSIONS_PANEL_MIN, Math.min(SESSIONS_PANEL_MAX, available));
  return Math.round(Math.min(max, Math.max(SESSIONS_PANEL_MIN, numeric)));
}

export function clampSessionsListWidth(value, splitWidth = Number.POSITIVE_INFINITY) {
  return clampSessionsPanelWidth(value, splitWidth);
}

export function clampSessionsContextWidth(value, splitWidth = Number.POSITIVE_INFINITY) {
  return clampSessionsPanelWidth(value, splitWidth);
}

export function normalizeLayout(value) {
  const record = typeof value === 'object' && value !== null ? value : {};
  const filesTabs = normalizeTabs(record.filesTabs);
  return {
    sidebarWidth: clampSidebarWidth(record.sidebarWidth),
    sidebarCollapsed: record.sidebarCollapsed === true,
    splitRatio: clampSplitRatio(record.splitRatio),
    filesExplorerWidth: clampFilesExplorerWidth(record.filesExplorerWidth),
    filesExplorerCollapsed: record.filesExplorerCollapsed === true,
    filesTabs,
    filesActiveTab: normalizeActiveTab(filesTabs, record.filesActiveTab),
    filesEditorMode: normalizeEditorMode(record.filesEditorMode),
    filesPreviewWidth: clampPreviewWidth(record.filesPreviewWidth),
    filesPreviewCollapsed: record.filesPreviewCollapsed !== false,
    sessionsListWidth: clampSessionsListWidth(record.sessionsListWidth),
    sessionsContextWidth: clampSessionsContextWidth(record.sessionsContextWidth),
    sessionsContextCollapsed: record.sessionsContextCollapsed === true,
    sessionsSelectedId: normalizeSessionsSelectedId(record.sessionsSelectedId),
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
    '--sessions-list-width': `${normalized.sessionsListWidth}px`,
    '--sessions-context-width': normalized.sessionsContextCollapsed ? '0px' : `${normalized.sessionsContextWidth}px`,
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

export function adjustSessionsListWidth(current, delta) {
  return clampSessionsListWidth((normalizeLayout({ sessionsListWidth: current }).sessionsListWidth) + delta);
}

export function adjustSessionsContextWidth(current, delta) {
  return clampSessionsContextWidth((normalizeLayout({ sessionsContextWidth: current }).sessionsContextWidth) + delta);
}

export function describeLayout(layout) {
  const normalized = normalizeLayout(layout);
  return normalized.sidebarCollapsed ? '侧栏已折叠' : `侧栏 ${normalized.sidebarWidth}px · 分栏 ${Math.round(normalized.splitRatio * 100)}%`;
}
