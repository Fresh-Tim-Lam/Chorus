/**
 * Workspace Files 模式（A-lite，UI-13..15）：Overview ↔ Files 头 + 全高 workbench。
 * 只读；不新增第 7 nav；路由 #/workspace/files；workbench 见 files-workbench.js。
 */
import { escapeHtml } from './render-utils.js';
import { chip, icon } from './ui/primitives.js';
import { mountFileWorkbench, renderFileWorkbenchShell } from './files-workbench.js';
import { syncLayoutDom } from './ui/layout-ui.js';

export function renderFilesShell(workspaceName = 'workspace') {
  const name = escapeHtml(workspaceName || 'workspace');
  return `<div class="screen workspace-files" data-screen="workspace" data-mode="files" data-testid="workspace-files">
    <header class="c-files-header">
      <div class="workspace-mode-bar" data-testid="files-mode-switch" role="group" aria-label="Workspace 模式">
        ${chip({ label: 'Overview', active: false, attrs: { 'data-goto': '#/workspace', 'data-testid': 'files-mode-overview' } })}
        ${chip({ label: 'Files', active: true, attrs: { 'data-goto': '#/workspace/files', 'data-testid': 'files-mode-files', 'aria-current': 'page' } })}
      </div>
      <button class="c-icon-button" type="button" data-files-explorer-toggle data-testid="files-explorer-toggle" aria-expanded="true" aria-label="折叠文件 Explorer" title="折叠文件 Explorer">${icon('layout-panel-left', 16)}</button>
      <span class="c-files-header-path" data-files-current-label>未打开文件</span>
    </header>
    ${renderFileWorkbenchShell(name)}
  </div>`;
}

/** 挂载 Files 模式；返回 workbench 句柄（tree/viewer/tabs 操作）便于测试/扩展。 */
export function mountFilesScreen(root, workspace) {
  if (!root) return null;
  const name = workspace?.workspace?.name ?? workspace?.name ?? 'workspace';
  root.innerHTML = renderFilesShell(name);
  syncLayoutDom();
  return mountFileWorkbench(root, { workspaceName: name });
}
