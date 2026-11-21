/** UI-30 文件 tab：只读调用现有 /api/workspace/file；本模块不新增后端。 */
import { api } from '../../api.js';
import { escapeHtml } from '../../render-utils.js';

const DOCUMENT_MODULE_URL = '/document/index.js';
const LARGE_MARKDOWN_BYTES = 256 * 1024;
let documentModule;

export function formatBytes(bytes) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function fileErrorCopy(error) {
  const code = typeof error?.code === 'string' ? error.code : '';
  if (code === 'file-too-large') return { title: '文件过大，无法预览', detail: error?.message ?? '文件超过只读预览上限', testid: 'file-too-large' };
  if (code === 'forbidden') return { title: '无权访问该文件', detail: '该路径被工作区安全规则禁止读取', testid: 'file-forbidden' };
  if (code === 'not-found') return { title: '文件不存在', detail: '文件可能已被移动或删除', testid: 'file-not-found' };
  return { title: '文件加载失败', detail: error?.message ?? '请求本地 daemon 失败', testid: 'file-error' };
}

export function filePayloadCopy(payload) {
  if (payload?.encoding === 'binary') return { kind: 'binary', title: '二进制文件，不显示内容', language: null, size: payload.size };
  if (payload?.encoding === 'utf8' && typeof payload.content === 'string') {
    return { kind: 'text', content: payload.content, language: payload.language ?? 'text', size: payload.size, lines: payload.content === '' ? 0 : payload.content.split('\n').length };
  }
  return { kind: 'unknown', title: '文件内容格式未知', language: null, size: payload?.size };
}

function isMarkdownPath(filePath) {
  return /\.md(?:own)?$/i.test(filePath);
}

function loadDocumentModule() {
  documentModule ??= import(DOCUMENT_MODULE_URL);
  return documentModule;
}

function resolveDocLink(currentPath, href) {
  const clean = (href.split('#')[0] ?? '').trim();
  if (clean === '') return null;
  if (clean.startsWith('/')) return clean.replace(/^\/+/, '');
  const parts = currentPath.split('/').slice(0, -1);
  for (const segment of clean.split('/')) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') parts.pop();
    else parts.push(segment);
  }
  return parts.join('/');
}

function basename(filePath) {
  return filePath.split('/').pop() ?? filePath;
}

export function mountFileContent(tab, { workspace = {}, onOpenFile = () => undefined, onReady = () => undefined, onError = () => undefined } = {}) {
  const element = document.createElement('section');
  element.className = 'content-pane file-content';
  element.dataset.testid = 'file-content';
  const path = tab.path ?? tab.id.replace(/^file:/, '');
  element.dataset.path = path;
  let destroyed = false;

  const setStatus = (text, tone = 'neutral') => {
    const status = document.querySelector('[data-files-status]');
    if (status) {
      status.textContent = text;
      status.dataset.tone = tone;
    }
  };
  const renderLoading = () => {
    element.innerHTML = `<div class="content-state" data-testid="file-loading">加载文件…</div>`;
  };
  const renderError = (error) => {
    const copy = fileErrorCopy(error);
    element.innerHTML = `<div class="content-state content-state--error" data-testid="${copy.testid}" data-error-code="${escapeHtml(typeof error?.code === 'string' ? error.code : 'error')}"><strong>${escapeHtml(copy.title)}</strong><span>${escapeHtml(copy.detail)}</span><button class="content-action" type="button" data-file-retry>重试</button></div>`;
  };
  const renderPlainText = (view) => {
    element.innerHTML = `<div class="content-submeta"><span data-testid="file-lines">${view.lines} 行</span><span>${formatBytes(view.size)}</span><span>只读</span></div><pre class="content-code" data-testid="file-code"></pre>`;
    const code = element.querySelector('[data-testid="file-code"]');
    if (code) code.textContent = view.content === '' ? '（空文件）' : view.content;
  };
  const renderSourceFallback = (view, note, testid) => {
    element.innerHTML = `<div class="content-state content-state--warning" data-testid="${testid}"><strong>${escapeHtml(note.title)}</strong><span>${escapeHtml(note.detail)}</span></div><div class="content-submeta"><span data-testid="file-lines">${view.lines} 行</span><span>${formatBytes(view.size)}</span><span>只读</span></div><pre class="content-code" data-testid="file-code"></pre>`;
    const code = element.querySelector('[data-testid="file-code"]');
    if (code) code.textContent = view.content === '' ? '（空文件）' : view.content;
  };
  const renderMarkdown = async (view, payload) => {
    const docModule = await loadDocumentModule();
    const bytes = typeof payload?.size === 'number' ? payload.size : new TextEncoder().encode(view.content).length;
    if (bytes > LARGE_MARKDOWN_BYTES) {
      renderSourceFallback(view, { title: '大文件降级为源码阅读', detail: `文件 ${formatBytes(bytes)} 超过 ${formatBytes(LARGE_MARKDOWN_BYTES)} 阅读预算；已保留完整源码，不阻塞打开。` }, 'file-large-document');
      return;
    }
    let result;
    try {
      result = docModule.compileDocument(view.content, { sourcePath: path });
    } catch (error) {
      renderSourceFallback(view, { title: 'Markdown 渲染失败，已降级为源码', detail: error instanceof Error ? error.message : String(error) }, 'file-markdown-error');
      return;
    }
    const tocHtml = typeof docModule.renderTocHtml === 'function' ? docModule.renderTocHtml(result.toc ?? []) : '';
    const toc = result.toc?.length ? `<aside class="file-doc-toc" data-testid="file-toc">${tocHtml}</aside>` : '';
    const layoutClass = result.toc?.length ? 'file-doc-layout' : 'file-doc-layout file-doc-layout--single';
    element.innerHTML = `<div class="content-submeta"><span data-testid="file-lines">${view.lines} 行</span><span>${formatBytes(view.size)}</span><span>只读</span></div><div class="${layoutClass}">${toc}<article class="file-markdown doc-reading" data-testid="file-markdown">${result.html}</article></div><details class="file-doc-source"><summary>查看源码</summary><pre class="content-code" data-testid="file-code"></pre></details>`;
    const code = element.querySelector('[data-testid="file-code"]');
    if (code) code.textContent = view.content === '' ? '（空文件）' : view.content;
    element.dataset.rendered = 'markdown';
  };
  const renderPayload = async (payload) => {
    const view = filePayloadCopy(payload);
    if (view.kind === 'binary') {
      element.innerHTML = `<div class="content-state" data-testid="file-binary"><strong>${escapeHtml(view.title)}</strong><span>${formatBytes(view.size)} · encoding=binary</span></div>`;
      return;
    }
    if (view.kind !== 'text') {
      element.innerHTML = `<div class="content-state" data-testid="file-unknown"><strong>${escapeHtml(view.title)}</strong><span>${formatBytes(view.size)}</span></div>`;
      return;
    }
    if (isMarkdownPath(path)) {
      await renderMarkdown(view, payload);
      return;
    }
    renderPlainText(view);
  };

  const handleMarkdownClick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const copyButton = target.closest('[data-copy-code]');
    if (copyButton) {
      const code = copyButton.closest('.doc-code')?.querySelector('code')?.textContent ?? '';
      const clipboard = navigator.clipboard;
      if (!clipboard?.writeText) {
        element.dataset.lastCopy = 'unsupported';
        return;
      }
      void clipboard.writeText(code).then(() => {
        element.dataset.lastCopy = 'ok';
        copyButton.textContent = '已复制';
        setStatus('代码已复制', 'success');
        window.setTimeout(() => { copyButton.textContent = '复制'; }, 1200);
      }).catch(() => {
        element.dataset.lastCopy = 'error';
        setStatus('复制失败', 'error');
      });
      return;
    }
    const tocLink = target.closest('[data-toc-link]');
    if (tocLink) {
      event.preventDefault();
      const id = tocLink.getAttribute('data-toc-link') ?? '';
      const heading = Array.from(element.querySelectorAll('[id]')).find((node) => node.id === id);
      heading?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    const docLink = target.closest('a[data-doc-link]');
    if (docLink) {
      event.preventDefault();
      const href = docLink.getAttribute('data-doc-link') ?? '';
      const resolved = resolveDocLink(path, href);
      if (!resolved) return;
      onOpenFile({ kind: 'file', workspaceId: tab.workspaceId ?? workspace?.workspace?.id ?? workspace?.id, path: resolved, title: basename(resolved) });
    }
  };

  const load = async () => {
    renderLoading();
    try {
      const payload = await api.getWorkspaceFile(path);
      if (!destroyed) {
        await renderPayload(payload);
        if (!destroyed) onReady(payload);
      }
    } catch (error) {
      if (!destroyed) {
        renderError(error);
        onError(error);
      }
    }
  };
  element.addEventListener('click', (event) => {
    const retry = event.target instanceof Element ? event.target.closest('[data-file-retry]') : null;
    if (retry) load();
    else handleMarkdownClick(event);
  });
  load();
  return { element, destroy: () => { destroyed = true; } };
}
