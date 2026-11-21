/**
 * Files Explorer（UI-10）：懒加载只读文件树、展开/折叠、选中、键盘/ARIA、空/加载/错误/截断。
 * 只读：无新建/重命名/删除/保存；数据只来自 task-69 GET /api/workspace/tree。
 */
import { api } from '../api.js';
import { escapeHtml } from '../render-utils.js';
import { icon } from './primitives.js';
import { buildVisibleRows, fileIconName, mapTreeError, sortEntries } from './files-model.js';

const MAX_DEPTH = 8;

export function mountFileTree(container, { rootName = 'workspace', hideRoot = false, onFileSelect = () => undefined, onStatus = () => undefined } = {}) {
  if (!container) return null;
  const root = { name: rootName || 'workspace', path: '', type: 'dir' };
  const children = new Map();
  const expanded = new Set(['']);
  const loading = new Set();
  const errors = new Map();
  const truncated = new Set();
  const selected = { path: '' };
  let focused = '';
  let disposed = false;

  const tree = container.querySelector('[data-file-tree]') ?? container;
  tree.innerHTML = `<div class="file-tree-state" data-testid="file-tree-loading"><span class="c-spinner c-spinner--sm" aria-hidden="true"></span> 正在加载文件树…</div>`;

  const rowMarkup = (row) => {
    const depth = row.path === '' ? 0 : row.depth;
    const isDir = row.type === 'dir';
    const isExpanded = isDir && expanded.has(row.path);
    const isSelected = row.path !== '' && selected.path === row.path;
    const label = escapeHtml(row.name);
    const testid = row.path === '' ? 'file-tree-root' : 'file-tree-item';
    const iconName = isDir ? (isExpanded ? 'folder-open' : 'folder') : fileIconName(row.name);
    return `<div class="file-tree-row${isSelected ? ' is-selected' : ''}${row.path === focused ? ' is-focused' : ''}" role="treeitem" data-testid="${testid}" data-path="${escapeHtml(row.path)}" data-type="${isDir ? 'dir' : 'file'}" data-depth="${depth}" aria-level="${depth + 1}"${isDir ? ` aria-expanded="${isExpanded ? 'true' : 'false'}"` : ''}${isSelected ? ' aria-selected="true"' : ''} tabindex="${row.path === focused ? '0' : '-1'}" style="--tree-depth:${depth}">
      ${isDir ? `<span class="file-tree-chevron" aria-hidden="true">${icon(isExpanded ? 'chevron-down' : 'chevron-right', 16)}</span>` : '<span class="file-tree-chevron" aria-hidden="true"></span>'}
      <span class="file-tree-icon" aria-hidden="true">${icon(iconName, 16)}</span>
      <span class="file-tree-name" title="${escapeHtml(row.path || rootName)}">${label}</span>
    </div>`;
  };

  const inlineState = (path) => {
    if (!expanded.has(path)) return '';
    if (loading.has(path)) return `<div class="file-tree-inline" data-testid="file-tree-loading"><span class="c-spinner c-spinner--sm" aria-hidden="true"></span> 加载中…</div>`;
    const error = errors.get(path);
    if (error) return `<div class="file-tree-inline file-tree-inline--error" data-testid="file-tree-error"><span>${escapeHtml(error.title)}</span><button class="c-button c-button--ghost c-button--sm" type="button" data-tree-retry="${escapeHtml(path)}">重试</button></div>`;
    const list = children.get(path);
    if (list && list.length === 0) return `<div class="file-tree-inline file-tree-inline--muted" data-testid="file-tree-empty">${path === '' ? '工作区没有可显示的文件' : '空目录'}</div>`;
    if (truncated.has(path)) return '<div class="file-tree-inline file-tree-inline--muted" data-testid="file-tree-truncated">仅显示前 500 项（目录过大）</div>';
    return '';
  };

  const render = () => {
    if (disposed) return;
    const hadFocus = tree.contains(document.activeElement);
    const rootError = errors.get('');
    if (rootError && !children.has('')) {
      tree.innerHTML = `<div class="file-tree-inline file-tree-inline--error" data-testid="file-tree-error"><span>${escapeHtml(rootError.title)}</span><button class="c-button c-button--ghost c-button--sm" type="button" data-tree-retry="">重试</button></div>`;
      return;
    }
    if (loading.has('') && !children.has('')) {
      tree.innerHTML = '<div class="file-tree-state" data-testid="file-tree-loading"><span class="c-spinner c-spinner--sm" aria-hidden="true"></span> 正在加载文件树…</div>';
      return;
    }
    const rows = buildVisibleRows(children, expanded, root, { hideRoot });
    if (hideRoot && (focused === '' || !rows.some((row) => row.path === focused))) focused = rows[0]?.path ?? '';
    tree.innerHTML = `${hideRoot ? inlineState('') : ''}${rows.map((row) => `${rowMarkup(row)}${row.type === 'dir' ? inlineState(row.path) : ''}`).join('')}`;
    const active = tree.querySelector(`[data-path="${CSS.escape(focused)}"]`);
    if (hadFocus && active) active.focus({ preventScroll: true });
  };

  const load = async (path) => {
    if (disposed) return;
    if (loading.has(path)) return;
    loading.add(path);
    errors.delete(path);
    render();
    try {
      const data = await api.getWorkspaceTree(path, 1);
      children.set(path, sortEntries(data.entries ?? []));
      if (data.truncated === true) truncated.add(path);
      else truncated.delete(path);
      expanded.add(path);
      onStatus(path === '' ? '文件树已加载' : `已展开 ${path}`, 'ok');
    } catch (error) {
      errors.set(path, mapTreeError(error));
      onStatus(`目录读取失败：${errors.get(path).title}`, 'error');
    } finally {
      loading.delete(path);
      render();
    }
  };

  const select = (row) => {
    if (row.type === 'dir') {
      if (row.path === '') {
        if (expanded.has('')) expanded.delete('');
        else expanded.add('');
        focused = '';
        render();
        tree.querySelector('[data-path=""]')?.focus();
        return;
      }
      selected.path = row.path;
      if (expanded.has(row.path)) expanded.delete(row.path);
      else {
        expanded.add(row.path);
        if (!children.has(row.path) && !loading.has(row.path)) void load(row.path);
      }
      focused = row.path;
      render();
      tree.querySelector(`[data-path="${CSS.escape(row.path)}"]`)?.focus();
      return;
    }
    selected.path = row.path;
    focused = row.path;
    render();
    tree.querySelector(`[data-path="${CSS.escape(row.path)}"]`)?.focus();
    onFileSelect(row.path);
  };

  const visibleRows = () => buildVisibleRows(children, expanded, root, { hideRoot });

  const focusAt = (index) => {
    const rows = visibleRows();
    if (rows.length === 0) return;
    const next = Math.max(0, Math.min(rows.length - 1, index));
    focused = rows[next].path;
    render();
    const node = tree.querySelector(`[data-path="${CSS.escape(focused)}"]`);
    node?.focus();
  };

  const currentIndex = () => visibleRows().findIndex((row) => row.path === focused);

  tree.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const retry = target.closest('[data-tree-retry]');
    if (retry) {
      const path = retry.getAttribute('data-tree-retry') ?? '';
      void load(path);
      return;
    }
    const row = target.closest('[data-path]');
    if (!row || !tree.contains(row)) return;
    const path = row.getAttribute('data-path') ?? '';
    const record = visibleRows().find((entry) => entry.path === path);
    if (record) {
      focused = path;
      select(record);
    }
  });

  tree.addEventListener('keydown', (event) => {
    if (!(event.target instanceof Element)) return;
    const row = event.target.closest('[data-path]');
    if (!row) return;
    const path = row.getAttribute('data-path') ?? '';
    const record = visibleRows().find((entry) => entry.path === path);
    if (!record) return;
    if (event.key === 'ArrowDown') focusAt(currentIndex() + 1);
    else if (event.key === 'ArrowUp') focusAt(currentIndex() - 1);
    else if (event.key === 'Home') focusAt(0);
    else if (event.key === 'End') focusAt(visibleRows().length - 1);
    else if (event.key === 'ArrowRight') {
      if (record.type === 'dir') {
        if (!expanded.has(path)) select(record);
        else {
          const child = visibleRows().find((entry, index) => index > currentIndex() && entry.depth === record.depth + 1);
          if (child) focusAt(visibleRows().indexOf(child));
        }
      }
    } else if (event.key === 'ArrowLeft') {
      if (record.type === 'dir' && expanded.has(path)) select(record);
      else if (path !== '') {
        const parent = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
        focusAt(hideRoot && parent === '' ? currentIndex() : visibleRows().findIndex((entry) => entry.path === parent));
      }
    } else if (event.key === 'Enter' || event.key === ' ') select(record);
    else return;
    event.preventDefault();
  });

  container.querySelector('[data-files-refresh]')?.addEventListener('click', () => {
    children.clear();
    expanded.clear();
    expanded.add('');
    loading.clear();
    errors.clear();
    truncated.clear();
    selected.path = '';
    focused = '';
    void load('');
  });

  const expandDirectory = async (path) => {
    if (!children.has('')) await load('');
    let current = '';
    for (const segment of String(path ?? '').split('/').filter(Boolean)) {
      current = current ? `${current}/${segment}` : segment;
      if (!children.has(current) && !loading.has(current)) await load(current);
      expanded.add(current);
    }
    expanded.add(path);
    focused = path;
    selected.path = path;
    render();
    const row = tree.querySelector(`[data-path="${CSS.escape(path)}"]`);
    row?.scrollIntoView({ block: 'nearest' });
    return Boolean(row);
  };

  const reveal = (path) => expandDirectory(String(path ?? ''));

  const selectPath = async (path) => {
    const wanted = String(path ?? '');
    const parent = wanted.includes('/') ? wanted.slice(0, wanted.lastIndexOf('/')) : '';
    if (parent) await expandDirectory(parent);
    else if (!children.has('')) await load('');
    selected.path = wanted;
    focused = wanted;
    render();
    const row = tree.querySelector(`[data-path="${CSS.escape(wanted)}"]`);
    row?.scrollIntoView({ block: 'nearest' });
    if (row) row.focus({ preventScroll: true });
    return Boolean(row);
  };

  void load('');
  return { refresh: () => load(''), reveal, selectPath, destroy: () => { disposed = true; } };
}

export { MAX_DEPTH };
