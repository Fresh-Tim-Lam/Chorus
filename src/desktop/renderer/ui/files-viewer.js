/**
 * Files 文本区（UI-11/15）：只读内容渲染；Markdown Preview/Source，源码范围保留。
 * 不负责 tabs/breadcrumb/history（files-workbench 负责）；不执行 HTML、不打开外链。
 */
import { api } from '../api.js';
import { escapeHtml } from '../render-utils.js';
import { normalizeEditorMode } from './files-navigation.js';
import {
  FILE_API_LIMIT,
  MARKDOWN_PREVIEW_LIMIT,
  fileTypeLabel,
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

export function mountFileViewer(container, { onStatus = () => undefined, onLoaded = () => undefined, onError = () => undefined, onModeChange = () => undefined } = {}) {
  if (!container) return null;
  const body = container.querySelector('[data-testid="file-body"]');
  const meta = container.querySelector('[data-testid="file-meta"]');
  const status = container.querySelector('[data-files-status]');
  const refresh = container.querySelector('[data-testid="file-refresh"]');
  const copy = container.querySelector('[data-testid="file-copy-path"]');
  const sourceToggle = container.querySelector('[data-testid="file-source-ranges"]');
  const rangeList = container.querySelector('[data-doc-ranges]');
  const modeGroup = container.querySelector('[data-testid="file-editor-mode"]');
  const modeButtons = Array.from(container.querySelectorAll('[data-file-mode]'));
  const viewerRoot = container.querySelector('[data-testid="file-viewer"]') ?? container;
  let currentPath = '';
  let payload = null;
  let mode = 'preview';
  let ranges = [];
  let requestId = 0;

  const setStatus = (text, tone = 'neutral') => {
    if (status) {
      status.textContent = text;
      status.dataset.tone = tone;
    }
    onStatus(text, tone);
  };
  const setMeta = (data, type) => {
    if (!meta) return;
    const parts = [];
    if (data) {
      parts.push(formatFileSize(data.size));
      if (data.encoding === 'binary') parts.push('二进制');
      else if (type) parts.push(type);
      if (data.language) parts.push(escapeHtml(data.language));
    }
    meta.innerHTML = parts.map((part) => `<span>${part}</span>`).join('');
  };
  const setModeGroup = (visible, markdown) => {
    const show = visible && markdown;
    if (modeGroup) modeGroup.hidden = !show;
    for (const button of modeButtons) {
      button.hidden = !show;
      const active = button.dataset.fileMode === mode;
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
      button.classList.toggle('is-active', active);
    }
  };
  const resetRanges = () => {
    ranges = [];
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
  const renderText = (content, testid = 'file-body-content') => {
    if (body) body.innerHTML = `<pre class="file-text"><code data-testid="${testid}">${escapeHtml(content)}</code></pre>`;
    resetRanges();
  };
  const renderRanges = (entries) => {
    ranges = entries;
    if (!rangeList || !sourceToggle) return;
    sourceToggle.hidden = entries.length === 0;
    rangeList.hidden = sourceToggle.getAttribute('aria-expanded') !== 'true';
    rangeList.innerHTML = entries.length === 0 ? '' : entries.map((entry) => {
      const snippet = entry.text.replace(/\s+/g, ' ').trim().slice(0, 48);
      return `<li><button class="document-range" type="button" data-doc-block-id="${escapeHtml(entry.blockId)}" data-src-start="${entry.range.startLine}" data-src-end="${entry.range.endLine}">
        <span class="command-id">${escapeHtml(entry.blockId)}</span>
        <span>${escapeHtml(TYPE_LABELS[entry.type] ?? entry.type)} · 行 ${entry.range.startLine}–${entry.range.endLine}</span>
        <span class="muted">${escapeHtml(snippet)}</span>
      </button></li>`;
    }).join('');
  };
  const renderMarkdownPreview = async (data, generation) => {
    if (data.content.trim() === '') {
      body.innerHTML = stateHtml('empty', '空文件', '该文件没有内容。', 'file-empty');
      resetRanges();
      setStatus('空文件', 'ok');
      return;
    }
    if (data.size > MARKDOWN_PREVIEW_LIMIT) {
      body.innerHTML = `<div class="c-banner banner banner-warn" data-testid="file-markdown-fallback">Markdown 预览上限 256 KiB，已降级为纯文本。</div><pre class="file-text"><code>${escapeHtml(data.content)}</code></pre>`;
      resetRanges();
      setStatus('Markdown 超过 256 KiB，已降级纯文本', 'warn');
      return;
    }
    try {
      const module = await loadDocumentModule();
      if (generation !== requestId) return;
      const compiled = module.compileDocument(data.content, { format: 'markdown' });
      if (generation !== requestId) return;
      body.innerHTML = `<div class="file-markdown" data-testid="file-markdown">${compiled.html || ''}</div>`;
      renderRanges(compiled.sourceMap.blocks);
      setStatus(`Markdown 已渲染（Preview）· ${compiled.sourceMap.blocks.length} 块 · ${formatFileSize(data.size)}`, 'ok');
    } catch (error) {
      if (generation !== requestId) return;
      body.innerHTML = stateHtml('error', 'Markdown 编译失败', error instanceof Error ? error.message : String(error), 'file-error');
      resetRanges();
      setStatus('Markdown 编译失败', 'error');
    }
  };
  const renderPayload = async (data, generation) => {
    const pathname = data.path || currentPath;
    const markdown = isMarkdownPath(pathname);
    setMeta(data, fileTypeLabel(pathname, data.encoding));
    setModeGroup(markdown, markdown);
    if (data.encoding === 'binary') {
      body.innerHTML = stateHtml('empty', '二进制文件，暂不支持预览', `${formatFileSize(data.size)} · ${pathname}`, 'file-binary');
      resetRanges();
      setStatus('二进制文件，不显示内容', 'neutral');
      return;
    }
    if (markdown) {
      if (mode === 'source') {
        renderText(data.content, 'file-source-content');
        setStatus(`Markdown 源码（Source）· ${formatFileSize(data.size)}`, 'ok');
      } else {
        await renderMarkdownPreview(data, generation);
      }
      return;
    }
    if (typeof data.content !== 'string' || data.content.trim() === '') {
      body.innerHTML = stateHtml('empty', '空文件', `${formatFileSize(data.size)} · ${pathname}`, 'file-empty');
      resetRanges();
      setStatus('空文件', 'neutral');
      return;
    }
    renderText(data.content);
    setStatus(`${fileTypeLabel(pathname, data.encoding)} 已加载 · ${formatFileSize(data.size)}`, 'ok');
  };
  const open = async (pathname, options = {}) => {
    const wanted = String(pathname ?? '');
    if (wanted === '') return;
    if (options.mode) mode = normalizeEditorMode(options.mode);
    currentPath = wanted;
    payload = null;
    const generation = ++requestId;
    setMeta(null, '');
    setModeGroup(isMarkdownPath(wanted), isMarkdownPath(wanted));
    resetRanges();
    setBusy(true);
    if (body) body.innerHTML = '<div class="c-state c-state--loading" data-testid="file-loading"><span class="c-spinner c-spinner--sm" aria-hidden="true"></span><strong>正在加载文件…</strong></div>';
    setStatus(`正在加载 ${wanted}…`, 'pending');
    try {
      const data = await api.getWorkspaceFile(wanted);
      if (generation !== requestId) return;
      payload = data;
      currentPath = data.path || wanted;
      await renderPayload(data, generation);
      onLoaded({ path: currentPath, payload: data, markdown: isMarkdownPath(currentPath) });
    } catch (error) {
      if (generation !== requestId) return;
      const mapped = mapFileError(error);
      if (body) body.innerHTML = stateHtml('error', mapped.title, mapped.message, mapped.kind === 'too-large' ? 'file-too-large' : 'file-error');
      resetRanges();
      setModeGroup(false, false);
      setStatus(`${mapped.title}${mapped.kind === 'too-large' ? `（上限 ${FILE_API_LIMIT / 1024} KiB）` : ''}`, 'error');
      onError({ path: wanted, mapped });
    } finally {
      if (generation === requestId) setBusy(false);
    }
  };
  const setMode = async (value, { notify = false } = {}) => {
    mode = normalizeEditorMode(value);
    setModeGroup(Boolean(payload && isMarkdownPath(currentPath)), isMarkdownPath(currentPath));
    if (payload && isMarkdownPath(currentPath)) await renderPayload(payload, requestId);
    if (notify) onModeChange(mode);
  };
  const clear = () => {
    requestId += 1;
    currentPath = '';
    payload = null;
    ranges = [];
    setBusy(false);
    setMeta(null, '');
    setModeGroup(false, false);
    resetRanges();
    if (body) body.innerHTML = stateHtml('empty', '选择一个文件', '从左侧文件树选择文件，或点击已打开的 tab。', 'file-empty');
    setStatus('', 'neutral');
  };

  viewerRoot.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const modeButton = target.closest('[data-file-mode]');
    if (modeButton) {
      void setMode(modeButton.getAttribute('data-file-mode') ?? 'preview', { notify: true });
      return;
    }
    if (target.closest('[data-testid="file-refresh"]')) {
      if (currentPath) void open(currentPath);
      return;
    }
    if (target.closest('[data-testid="file-copy-path"]')) {
      if (!currentPath) return;
      const write = navigator.clipboard?.writeText?.(currentPath);
      if (write) void write.then(() => setStatus('已复制相对路径', 'ok'), () => setStatus('复制失败，请手动选择路径', 'error'));
      else setStatus('复制失败，请手动选择路径', 'error');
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

  clear();
  return {
    open,
    clear,
    setMode,
    refresh: () => (currentPath ? open(currentPath) : undefined),
    getMode: () => mode,
    getPath: () => currentPath,
    getRanges: () => [...ranges],
  };
}
