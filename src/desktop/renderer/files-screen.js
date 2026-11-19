/**
 * Workspace Files 模式（UI-10/11/12）：Overview ↔ Files 模式条 + Explorer/Viewer 分栏。
 * 只读；不新增第 7 nav；路由 #/workspace/files，Workspace nav 保持 active。
 */
import { escapeHtml } from './render-utils.js';
import { button, chip, icon } from './ui/primitives.js';
import { mountFileTree } from './ui/files-tree.js';
import { mountFileViewer } from './ui/files-viewer.js';
import { syncLayoutDom } from './ui/layout-ui.js';

export function renderFilesShell(workspaceName = 'workspace') {
  const name = escapeHtml(workspaceName || 'workspace');
  return `<div class="screen workspace-files" data-screen="workspace" data-mode="files" data-testid="workspace-files">
    <div class="workspace-mode-bar" data-testid="files-mode-switch" role="group" aria-label="Workspace 模式">
      ${chip({ label: 'Overview', active: false, attrs: { 'data-goto': '#/workspace', 'data-testid': 'files-mode-overview' } })}
      ${chip({ label: 'Files', active: true, attrs: { 'data-goto': '#/workspace/files', 'data-testid': 'files-mode-files', 'aria-current': 'page' } })}
      <button class="c-icon-button" type="button" data-files-explorer-toggle data-testid="files-explorer-toggle" aria-expanded="true" aria-label="折叠文件 Explorer" title="折叠文件 Explorer">${icon('layout-panel-left', 16)}</button>
      <span class="workspace-mode-hint">只读文件查看 · IDE Explorer</span>
    </div>
    <div class="c-files-split" data-files-split>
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
      <button class="c-resizer c-resizer--files" type="button" data-resizer="files" data-testid="files-resizer" role="separator" aria-orientation="vertical" aria-label="调整 Explorer 宽度" aria-valuemin="200" aria-valuemax="420" aria-valuenow="240"></button>
      <section class="c-files-viewer" data-testid="file-viewer" aria-label="文件查看器（只读）">
        <header class="c-files-viewer-head">
          <nav class="c-files-breadcrumb" data-testid="file-breadcrumb" aria-label="文件路径"><span>workspace</span></nav>
          <div class="c-files-viewer-meta" data-testid="file-meta"></div>
          <span class="c-badge c-badge--neutral" data-testid="file-readonly" aria-label="只读文件">只读</span>
          <div class="c-files-viewer-actions">
            ${button({ label: '刷新', variant: 'ghost', size: 'sm', attrs: { 'data-testid': 'file-refresh' } })}
            ${button({ label: '复制路径', variant: 'ghost', size: 'sm', attrs: { 'data-testid': 'file-copy-path' } })}
            ${button({ label: '源码范围', variant: 'ghost', size: 'sm', attrs: { 'data-testid': 'file-source-ranges', 'aria-expanded': 'false', hidden: true } })}
          </div>
        </header>
        <div class="c-files-viewer-body" data-testid="file-body"></div>
        <ol class="c-files-ranges" data-doc-ranges hidden></ol>
        <p class="c-files-status" data-files-status aria-live="polite"></p>
      </section>
    </div>
  </div>`;
}

/** 挂载 Files 模式；返回 tree/viewer 句柄便于后续扩展（当前 app 不持有）。 */
export function mountFilesScreen(root, workspace) {
  if (!root) return null;
  const name = workspace?.workspace?.name ?? workspace?.name ?? 'workspace';
  root.innerHTML = renderFilesShell(name);
  syncLayoutDom();
  const viewer = mountFileViewer(root);
  const tree = mountFileTree(root, { rootName: name, onFileSelect: (path) => { void viewer?.open(path); } });
  return { tree, viewer };
}
