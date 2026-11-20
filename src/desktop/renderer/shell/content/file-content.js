/** UI-30 文件 tab：只读调用现有 /api/workspace/file，本模块不新增后端。 */
import { api } from '../../api.js';
import { escapeHtml } from '../../render-utils.js';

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

function header(title, payload = {}) {
  const language = typeof payload.language === 'string' ? payload.language : null;
  const meta = [`${formatBytes(payload.size)}`, language ? escapeHtml(language) : null].filter(Boolean).join(' · ');
  return `<header class="content-header"><div class="content-heading"><span class="content-title content-title--file">${escapeHtml(title)}</span>${language ? `<span class="content-badge" data-testid="file-language">${escapeHtml(language)}</span>` : ''}</div><span class="content-meta">${meta}</span></header>`;
}

export function mountFileContent(tab, { onReady = () => undefined, onError = () => undefined } = {}) {
  const element = document.createElement('section');
  element.className = 'content-pane file-content';
  element.dataset.testid = 'file-content';
  const path = tab.path ?? tab.id.replace(/^file:/, '');
  element.dataset.path = path;
  let destroyed = false;

  const renderLoading = () => {
    element.innerHTML = `${header(path)}<div class="content-state" data-testid="file-loading">加载文件…</div>`;
  };
  const renderError = (error) => {
    const copy = fileErrorCopy(error);
    element.innerHTML = `${header(path)}<div class="content-state content-state--error" data-testid="${copy.testid}" data-error-code="${escapeHtml(typeof error?.code === 'string' ? error.code : 'error')}"><strong>${escapeHtml(copy.title)}</strong><span>${escapeHtml(copy.detail)}</span><button class="content-action" type="button" data-file-retry>重试</button></div>`;
  };
  const renderPayload = (payload) => {
    const view = filePayloadCopy(payload);
    if (view.kind === 'binary') {
      element.innerHTML = `${header(path, payload)}<div class="content-state" data-testid="file-binary"><strong>${escapeHtml(view.title)}</strong><span>${formatBytes(view.size)} · encoding=binary</span></div>`;
      return;
    }
    if (view.kind !== 'text') {
      element.innerHTML = `${header(path, payload)}<div class="content-state" data-testid="file-unknown"><strong>${escapeHtml(view.title)}</strong><span>${formatBytes(view.size)}</span></div>`;
      return;
    }
    element.innerHTML = `${header(path, payload)}<div class="content-submeta"><span data-testid="file-lines">${view.lines} 行</span><span>${formatBytes(view.size)}</span><span>只读</span></div><pre class="content-code" data-testid="file-code"></pre>`;
    const code = element.querySelector('[data-testid="file-code"]');
    if (code) code.textContent = view.content === '' ? '（空文件）' : view.content;
  };
  const load = async () => {
    renderLoading();
    try {
      const payload = await api.getWorkspaceFile(path);
      if (!destroyed) {
        renderPayload(payload);
        onReady(payload);
      }
    } catch (error) {
      if (!destroyed) {
        renderError(error);
        onError(error);
      }
    }
  };
  element.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-file-retry]') : null;
    if (target) load();
  });
  load();
  return { element, destroy: () => { destroyed = true; } };
}
