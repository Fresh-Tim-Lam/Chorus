/**
 * Files Viewer（UI-11）：只读文件查看；Markdown 用 `/document/index.js` 安全编译 + 块源码范围，
 * 文本/代码等宽只读，二进制/413/403/404/空/错误明确提示；不执行 HTML、不打开外链。
 */
import { api } from '../api.js';
import { escapeHtml } from '../render-utils.js';
import { button } from './primitives.js';
import {
  FILE_API_LIMIT,
  MARKDOWN_PREVIEW_LIMIT,
  fileTypeLabel,
  formatBreadcrumb,
  formatFileSize,
  isMarkdownPath,
  mapFileError,
} from './files-model.js';

const DOCUMENT_MODULE_URL = '/document/index.js';
const TYPE_LABELS = {
  heading: '标题', paragraph: '段落', codeBlock: '代码块', blockquote: '引用', list: '列表', thematicBreak: '分隔线',
};
let documentModule;

function loadDocumentModule() {
  documentModule ??= import(DOCUMENT_MODULE_URL);
  return documentModule;
}

function stateHtml(kind, title, message, testid) {
  return `<div class="c-state c-state--${kind}" data-testid="${testid}"><strong>${escapeHtml(title)}</strong><p>${escapeHtml(message)}</p></div>`;
}

export function mountFileViewer(container, { onStatus = () => undefined } = {}) {
  if (!container) return null;
  const breadcrumb = container.querySelector('[data-testid="file-breadcrumb"]');
  const meta = container.querySelector('[data-testid="file-meta"]');
  const body = container.querySelector('[data-testid="file-body"]');
  const status = container.querySelector('[data-files-status]');
  const refresh = container.querySelector('[data-testid="file-refresh"]');
  const copy = container.querySelector('[data-testid="file-copy-path"]');
  const sourceToggle = container.querySelector('[data-testid="file-source-ranges"]');
  const rangeList = container.querySelector('[data-doc-ranges]');
  const viewerRoot = container.querySelector('[data-testid="file-viewer"]') ?? container;
  let currentPath = '';
  let currentRanges = [];
  let requestId = 0;

  const setStatus = (text, tone = 'neutral') => {
    if (status) {
      status.textContent = text;
      status.dataset.tone = tone;
    }
    onStatus(text, tone);
  };
  const setBreadcrumb = (pathname) => {
    if (!breadcrumb) return;
    breadcrumb.innerHTML = formatBreadcrumb(pathname).map((part) => `<span>${escapeHtml(part)}</span>`).join('');
  };
  const setMeta = (payload, type) => {
    if (!meta) return;
    const parts = [];
    if (payload) {
      parts.push(formatFileSize(payload.size));
      if (payload.encoding === 'binary') parts.push('二进制');
      else if (type) parts.push(type);
      if (payload.language) parts.push(escapeHtml(payload.language));
    }
    meta.innerHTML = parts.map((part) => `<span>${part}</span>`).join('');
  };
  const resetRanges = () => {
    currentRanges = [];
    if (rangeList) rangeList.innerHTML = '';
    if (sourceToggle) {
      sourceToggle.hidden = true;
      sourceToggle.setAttribute('aria-expanded', 'false');
    }
  };
  const setBusy = (busy) => {
    if (refresh) refresh.disabled = busy || currentPath === '';
    if (copy) copy.disabled = busy || currentPath === '';
  };

  const renderRanges = (entries) => {
    currentRanges = entries;
    if (!rangeList || !sourceToggle) return;
    if (entries.length === 0) {
      sourceToggle.hidden = true;
      rangeList.innerHTML = '';
      return;
    }
    sourceToggle.hidden = false;
    rangeList.hidden = sourceToggle.getAttribute('aria-expanded') !== 'true';
    rangeList.innerHTML = entries
      .map((entry) => {
        const snippet = entry.text.replace(/\s+/g, ' ').trim().slice(0, 48);
        return `<li><button class="document-range" type="button" data-doc-block-id="${escapeHtml(entry.blockId)}" data-src-start="${entry.range.startLine}" data-src-end="${entry.range.endLine}">
          <span class="command-id">${escapeHtml(entry.blockId)}</span>
          <span>${escapeHtml(TYPE_LABELS[entry.type] ?? entry.type)} · 行 ${entry.range.startLine}–${entry.range.endLine}</span>
          <span class="muted">${escapeHtml(snippet)}</span>
        </button></li>`;
      })
      .join('');
  };

  const renderText = (content, testid = 'file-body-content') => {
    currentRanges = [];
    if (body) body.innerHTML = `<pre class="file-text"><code data-testid="${testid}">${escapeHtml(content)}</code></pre>`;
    resetRanges();
  };

  const renderMarkdown = async (payload, generation) => {
    if (!body) return;
    if (payload.content.trim() === '') {
      body.innerHTML = stateHtml('empty', '空文件', '该文件没有内容。', 'file-empty');
      resetRanges();
      setStatus('空文件', 'ok');
      return;
    }
    if (payload.size > MARKDOWN_PREVIEW_LIMIT) {
      body.innerHTML = `<div class="c-banner banner banner-warn" id="file-markdown-fallback">Markdown 预览上限 256 KiB，已降级为纯文本。</div>${'<pre class="file-text"><code>' + escapeHtml(payload.content) + '</code></pre>'}`;
      resetRanges();
      setStatus('Markdown 超过 256 KiB，已降级纯文本', 'warn');
      return;
    }
    try {
      const module = await loadDocumentModule();
      if (generation !== requestId) return;
      const compiled = module.compileDocument(payload.content, { format: 'markdown' });
      if (generation !== requestId) return;
      body.innerHTML = `<div class="file-markdown" data-testid="file-markdown">${compiled.html || ''}</div>`;
      renderRanges(compiled.sourceMap.blocks);
      setStatus(`Markdown 已渲染 · ${compiled.sourceMap.blocks.length} 块 · ${formatFileSize(payload.size)}`, 'ok');
    } catch (error) {
      if (generation !== requestId) return;
      const code = error && typeof error === 'object' && 'code' in error ? `[${String(error.code)}] ` : '';
      body.innerHTML = stateHtml('error', 'Markdown 编译失败', `${code}${error instanceof Error ? error.message : String(error)}`, 'file-error');
      resetRanges();
      setStatus('Markdown 编译失败', 'error');
    }
  };

  const renderPayload = async (payload, generation) => {
    const pathname = payload.path || currentPath;
    setBreadcrumb(pathname);
    setMeta(payload, fileTypeLabel(pathname, payload.encoding));
    if (sourceToggle) sourceToggle.hidden = true;
    if (payload.encoding === 'binary') {
      body.innerHTML = stateHtml('empty', '二进制文件，暂不支持预览', `${formatFileSize(payload.size)} · ${pathname}`, 'file-binary');
      resetRanges();
      setStatus('二进制文件，不显示内容', 'neutral');
      return;
    }
    if (isMarkdownPath(pathname)) {
      await renderMarkdown(payload, generation);
      return;
    }
    if (typeof payload.content !== 'string' || payload.content.trim() === '') {
      body.innerHTML = stateHtml('empty', '空文件', `${formatFileSize(payload.size)} · ${pathname}`, 'file-empty');
      resetRanges();
      setStatus('空文件', 'neutral');
      return;
    }
    renderText(payload.content);
    setStatus(`${fileTypeLabel(pathname, payload.encoding)} 已加载 · ${formatFileSize(payload.size)}`, 'ok');
  };

  const open = async (pathname) => {
    const wanted = String(pathname ?? '');
    if (wanted === '') return;
    currentPath = wanted;
    const generation = ++requestId;
    setBreadcrumb(wanted);
    setMeta(null, '');
    setBusy(true);
    resetRanges();
    if (body) body.innerHTML = '<div class="c-state c-state--loading" data-testid="file-loading"><span class="c-spinner c-spinner--sm" aria-hidden="true"></span><strong>正在加载文件…</strong></div>';
    setStatus(`正在加载 ${wanted}…`, 'pending');
    try {
      const payload = await api.getWorkspaceFile(wanted);
      if (generation !== requestId) return;
      currentPath = payload.path || wanted;
      await renderPayload(payload, generation);
    } catch (error) {
      if (generation !== requestId) return;
      const mapped = mapFileError(error);
      const testids = { 'too-large': 'file-too-large', protected: 'file-error', 'not-found': 'file-error', error: 'file-error' };
      if (body) body.innerHTML = stateHtml(mapped.kind === 'too-large' ? 'error' : 'error', mapped.title, mapped.message, testids[mapped.kind] ?? 'file-error');
      resetRanges();
      setStatus(`${mapped.title}${mapped.kind === 'too-large' ? `（上限 ${FILE_API_LIMIT / 1024} KiB）` : ''}`, 'error');
    } finally {
      if (generation === requestId) setBusy(false);
    }
  };

  viewerRoot.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('[data-testid="file-refresh"]')) {
      if (currentPath) void open(currentPath);
      return;
    }
    if (target.closest('[data-testid="file-copy-path"]')) {
      if (!currentPath) return;
      const write = navigator.clipboard?.writeText?.(currentPath);
      if (write) {
        void write.then(
          () => setStatus('已复制相对路径', 'ok'),
          () => setStatus('复制失败，请手动选择路径', 'error'),
        );
      } else {
        setStatus('复制失败，请手动选择路径', 'error');
      }
      return;
    }
    if (target.closest('[data-testid="file-source-ranges"]')) {
      if (!sourceToggle || !rangeList) return;
      const expanded = sourceToggle.getAttribute('aria-expanded') === 'true';
      sourceToggle.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      rangeList.hidden = expanded;
      return;
    }
    const range = target.closest('[data-doc-block-id]');
    if (range) {
      const blockId = range.getAttribute('data-doc-block-id') ?? '';
      const block = body?.querySelector(`[data-block-id="${CSS.escape(blockId)}"]`);
      block?.classList.add('is-source-active');
      block?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      setStatus(`已定位 ${blockId} · 行 ${range.getAttribute('data-src-start')}–${range.getAttribute('data-src-end')}`, 'ok');
      return;
    }
    const link = target.closest('a');
    if (link) {
      event.preventDefault();
      setStatus('只读预览，不打开外部链接', 'warn');
    }
  });

  if (body) body.innerHTML = stateHtml('empty', '选择一个文件', '从左侧文件树选择文件，只读查看（不上传/不执行 HTML）。', 'file-empty');
  setBusy(false);
  return { open, getPath: () => currentPath, getRanges: () => [...currentRanges] };
}
