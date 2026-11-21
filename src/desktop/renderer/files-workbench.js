/**
 * Files A-lite workbench（UI-13/14/15）：tabs + 可点击 breadcrumb + 会话历史 + 只读全高文本区。
 * 只读：无编辑器/保存/dirty；tabs 只存 path；history 不持久化；不新增 nav/API。
 */
import { escapeHtml } from './render-utils.js';
import { icon } from './ui/primitives.js';
import { getLayout, setFilesExplorerCollapsed, updateLayout } from './ui/layout-ui.js';
import { mountFileTree } from './ui/files-tree.js';
import { mountFileViewer } from './ui/files-viewer.js';
import { attachHorizontalWheel } from './ui/scroll/horizontal-wheel.js';
import {
  breadcrumbSegments,
  canGoBack,
  canGoForward,
  closeTab,
  createHistory,
  moveHistory,
  normalizeActiveTab,
  normalizeEditorMode,
  normalizeTabs,
  openTab,
  pushHistory,
} from './ui/files-navigation.js';

export function renderFileWorkbenchShell(workspaceName = 'workspace') {
  const name = escapeHtml(workspaceName || 'workspace');
  return `<div class="c-files-workbench" data-testid="files-workbench">
    <div class="c-files-tabs-row">
      <div class="c-files-tabs" data-testid="file-tabs" data-file-tabs data-wheel-x role="tablist" aria-label="已打开文件"><span class="c-files-tabs-empty" data-testid="file-tabs-empty">尚未打开文件</span></div>
    </div>
    <div class="c-files-breadcrumb-row">
      <nav class="c-files-breadcrumb" data-testid="file-breadcrumb" data-wheel-x aria-label="文件路径"><span>workspace</span></nav>
      <div class="c-files-history" role="group" aria-label="文件历史">
        <button class="c-icon-button c-files-history-btn" type="button" data-testid="file-history-back" aria-label="后退（Alt+←）" title="后退（Alt+←）" disabled>←</button>
        <button class="c-icon-button c-files-history-btn" type="button" data-testid="file-history-forward" aria-label="前进（Alt+→）" title="前进（Alt+→）" disabled>→</button>
      </div>
    </div>
    <div class="c-files-main">
      <aside class="c-files-explorer" data-testid="files-explorer">
        <header class="c-files-pane-head">
          <div><p class="c-files-eyebrow">EXPLORER</p><strong data-files-root-name>${name}</strong></div>
          <div class="c-files-pane-actions">
            <button class="c-icon-button" type="button" data-files-refresh data-testid="files-refresh" aria-label="刷新文件树" title="刷新文件树">${icon('refresh', 16)}</button>
          </div>
        </header>
        <div class="file-tree" data-file-tree data-testid="file-tree" role="tree" aria-label="工作区文件" tabindex="-1"></div>
        <footer class="c-files-foot">只读 · 已隐藏 <code>.git</code> / <code>node_modules</code> / <code>.chorus</code> / <code>dist</code> 等</footer>
      </aside>
      <button class="c-resizer c-resizer--files" type="button" data-resizer="files" data-testid="files-resizer" role="separator" aria-orientation="vertical" aria-label="调整 Explorer 宽度" aria-valuemin="200" aria-valuemax="320" aria-valuenow="260"></button>
      <section class="c-files-editor" data-testid="file-viewer" aria-label="文件查看器（只读）">
        <div class="c-files-editor-toolbar">
          <div class="c-files-mode" data-testid="file-editor-mode" role="group" aria-label="Markdown 视图" hidden>
            <button class="c-files-mode-btn" type="button" data-file-mode="preview" aria-pressed="true">Preview</button>
            <button class="c-files-mode-btn" type="button" data-file-mode="source" aria-pressed="false">Source</button>
          </div>
          <div class="c-files-viewer-meta" data-testid="file-meta"></div>
          <span class="c-badge c-badge--neutral" data-testid="file-readonly" aria-label="只读文件">只读</span>
          <div class="c-files-viewer-actions">
            <button class="c-button c-button--ghost c-button--sm" type="button" data-testid="file-refresh">刷新</button>
            <button class="c-button c-button--ghost c-button--sm" type="button" data-testid="file-copy-path">复制路径</button>
            <button class="c-button c-button--ghost c-button--sm" type="button" data-testid="file-source-ranges" aria-expanded="false" hidden>源码范围</button>
          </div>
        </div>
        <div class="c-files-editor-body" data-testid="file-body" tabindex="0"></div>
        <ol class="c-files-ranges" data-doc-ranges hidden></ol>
        <p class="c-files-status" data-files-status aria-live="polite"></p>
      </section>
    </div>
  </div>`;
}

function basename(pathname) {
  return pathname.split('/').filter(Boolean).pop() ?? pathname;
}

export function mountFileWorkbench(container, { workspaceName = 'workspace' } = {}) {
  if (!container) return null;
  const initial = getLayout();
  let tabs = normalizeTabs(initial.filesTabs);
  let active = normalizeActiveTab(tabs, initial.filesActiveTab);
  let mode = normalizeEditorMode(initial.filesEditorMode);
  let history = createHistory(active);
  const tabErrors = new Set();
  const tabsRoot = container.querySelector('[data-testid="file-tabs"]');
  const breadcrumb = container.querySelector('[data-testid="file-breadcrumb"]');
  const historyBack = container.querySelector('[data-testid="file-history-back"]');
  const historyForward = container.querySelector('[data-testid="file-history-forward"]');
  const headerPath = container.querySelector('[data-files-current-label]');
  attachHorizontalWheel(tabsRoot); attachHorizontalWheel(breadcrumb);
  const persist = () => updateLayout({ filesTabs: tabs, filesActiveTab: active, filesEditorMode: mode });
  const setStatus = (text, tone = 'neutral') => {
    const node = container.querySelector('[data-files-status]');
    if (node) { node.textContent = text; node.dataset.tone = tone; }
  };
  const setHeaderPath = () => {
    if (headerPath) headerPath.textContent = active ?? '未打开文件';
  };
  const renderTabs = () => {
    if (!tabsRoot) return;
    tabsRoot.innerHTML = tabs.length === 0
      ? '<span class="c-files-tabs-empty" data-testid="file-tabs-empty">尚未打开文件</span>'
      : tabs.map((path) => `<div class="c-files-tab${path === active ? ' is-active' : ''}${tabErrors.has(path) ? ' is-error' : ''}" role="tab" data-testid="file-tab" data-tab-path="${escapeHtml(path)}" aria-selected="${path === active}" tabindex="${path === active ? '0' : '-1'}" title="${escapeHtml(path)}">
          <span class="c-files-tab-name">${escapeHtml(basename(path))}</span>
          <button class="c-files-tab-close" type="button" data-close-tab="${escapeHtml(path)}" aria-label="关闭 ${escapeHtml(basename(path))}" title="关闭">×</button>
        </div>`).join('');
  };
  const renderBreadcrumb = () => {
    if (!breadcrumb) return;
    breadcrumb.innerHTML = breadcrumbSegments(active ?? '').map((segment, index) => {
      const label = escapeHtml(segment.label);
      const separator = index === 0 ? '' : '<span class="c-files-breadcrumb-sep" aria-hidden="true">/</span>';
      if (segment.kind === 'file') return `${separator}<span data-testid="file-breadcrumb-file">${label}</span>`;
      return `${separator}<button class="c-files-breadcrumb-link" type="button" data-breadcrumb-path="${escapeHtml(segment.path)}" data-breadcrumb-kind="${segment.kind}">${label}</button>`;
    }).join('');
  };
  const renderHistory = () => {
    if (historyBack) historyBack.disabled = !canGoBack(history);
    if (historyForward) historyForward.disabled = !canGoForward(history);
  };
  const render = () => {
    renderTabs();
    renderBreadcrumb();
    renderHistory();
    setHeaderPath();
  };

  const viewer = mountFileViewer(container, {
    onStatus: (text) => setStatus(text),
    onLoaded: ({ path }) => { tabErrors.delete(path); renderTabs(); },
    onError: ({ path }) => { tabErrors.add(path); renderTabs(); },
    onModeChange: (next) => { mode = next; persist(); },
  });
  const tree = mountFileTree(container, {
    rootName: workspaceName,
    onFileSelect: (path) => { void openPath(path); },
  });

  const openPath = async (path, { push = true, reveal = true } = {}) => {
    const result = openTab(tabs, path);
    if (result.limitReached) { setStatus('最多同时打开 10 个文件，请先关闭一个 tab', 'warn'); return false; }
    if (!result.added && !result.tabs.includes(path)) { setStatus('无法打开无效路径', 'error'); return false; }
    tabs = result.tabs;
    active = path;
    tabErrors.delete(path);
    if (push) history = pushHistory(history, path);
    persist();
    render();
    if (reveal) void tree?.selectPath?.(path);
    viewer?.open(path, { mode });
    return true;
  };
  const activatePath = (path) => {
    if (!tabs.includes(path)) return openPath(path);
    active = path;
    history = pushHistory(history, path);
    persist();
    render();
    void tree?.selectPath?.(path);
    viewer?.open(path, { mode });
    return true;
  };
  const closePath = (path) => {
    const result = closeTab(tabs, active, path);
    tabs = result.tabs;
    active = result.active;
    tabErrors.delete(path);
    persist();
    render();
    if (active) {
      void tree?.selectPath?.(active);
      viewer?.open(active, { mode });
    } else {
      viewer?.clear();
    }
  };
  const goHistory = (delta) => {
    const moved = moveHistory(history, delta);
    if (!moved.moved || !moved.path) return;
    const result = openTab(tabs, moved.path);
    if (result.limitReached) { setStatus('最多同时打开 10 个文件，请先关闭一个 tab', 'warn'); return; }
    history = moved.history;
    tabs = result.tabs;
    active = moved.path;
    tabErrors.delete(active);
    persist();
    render();
    void tree?.selectPath?.(active);
    viewer?.open(active, { mode });
  };

  container.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const close = target.closest('[data-close-tab]');
    if (close) {
      event.stopPropagation();
      closePath(close.getAttribute('data-close-tab') ?? '');
      return;
    }
    const tab = target.closest('[data-tab-path]');
    if (tab) { activatePath(tab.getAttribute('data-tab-path') ?? ''); return; }
    const crumb = target.closest('[data-breadcrumb-path]');
    if (crumb) {
      const path = crumb.getAttribute('data-breadcrumb-path') ?? '';
      if (crumb.getAttribute('data-breadcrumb-kind') === 'file') void openPath(path);
      else void tree?.reveal?.(path);
      return;
    }
    if (target.closest('[data-testid="file-history-back"]')) { goHistory(-1); return; }
    if (target.closest('[data-testid="file-history-forward"]')) { goHistory(1); }
  });

  tabsRoot?.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const index = tabs.indexOf(active ?? '');
    if (index === -1) return;
    event.preventDefault();
    const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[tabs.length - 1] : tabs[(index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    if (next) activatePath(next);
  });

  container.addEventListener('keydown', (event) => {
    if (!event.altKey || event.ctrlKey || event.metaKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
    event.preventDefault();
    goHistory(event.key === 'ArrowLeft' ? -1 : 1);
  });

  if (typeof window !== 'undefined' && window.innerWidth <= 1024 && initial.filesExplorerCollapsed !== true) {
    setFilesExplorerCollapsed(true);
  }
  render();
  if (active) {
    void tree?.selectPath?.(active);
    void viewer?.open(active, { mode });
  }
  return { tree, viewer, openPath, activatePath, closePath, goHistory, getTabs: () => [...tabs], getActive: () => active };
}
