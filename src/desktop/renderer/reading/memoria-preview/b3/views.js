/**
 * EXP-002 B3 FilePage 视图控制器：Preview|Source|Split、窗口化、Split 同步、选区引用。
 * 仅 flag=memoria-vendor 时启用窗口化/同步/引用；S1a 保持普通预览。
 */
import { createWindowedPreview } from '../windowing.js';
import { mountSplitSync } from '../split-sync.js';
import { isCitationStale, mountSelectionCitation, sha256Hex, sha256Prefix } from '../citation.js';

const VIEW_BUTTONS = [
  ['preview', '预览'],
  ['source', '源码'],
  ['split', '分栏'],
];

function sourceLineMarkup(content) {
  return String(content ?? '').split('\n').map((line, index) => `<div class="file-source-line" data-src-line="${index + 1}"><span class="file-source-gutter">${index + 1}</span><span class="file-source-text">${escapeLine(line)}</span></div>`).join('');
}

function escapeLine(line) {
  return String(line).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function mountB3Views({ element, article, content, path, vendor = false, shaPrefix = '', fileSha256 = '', enhance = async () => undefined, status = () => undefined }) {
  if (!element || !article) return null;
  const previewPane = document.createElement('div');
  previewPane.className = 'file-preview-pane';
  previewPane.dataset.previewPane = '';
  previewPane.dataset.testid = 'file-preview-pane';
  article.replaceWith(previewPane);
  previewPane.append(article);

  const sourcePane = document.createElement('div');
  sourcePane.className = 'file-source-pane';
  sourcePane.dataset.sourcePane = '';
  sourcePane.dataset.testid = 'file-source-pane';
  sourcePane.dataset.rendered = 'false';

  const viewHost = document.createElement('div');
  viewHost.className = 'file-view';
  viewHost.dataset.viewMode = 'preview';
  viewHost.dataset.testid = 'file-view';
  previewPane.replaceWith(viewHost);
  viewHost.append(previewPane, sourcePane);

  const submeta = element.querySelector('.content-submeta');
  if (submeta && !submeta.querySelector('[data-file-view]')) {
    submeta.insertAdjacentHTML('beforeend', `<div class="file-view-switch" data-file-view-switch role="group" aria-label="阅读视图">${VIEW_BUTTONS.map(([mode, label], index) => `<button type="button" class="file-view-button${index === 0 ? ' is-active' : ''}" data-file-view="${mode}" aria-pressed="${index === 0}">${label}</button>`).join('')}</div>`);
  }

  let mode = 'preview';
  let windowController = null;
  let splitController = null;
  let citationController = null;
  let staleTimer = null;
  let destroyed = false;
  let enhanced = false;
  const ensureSource = () => {
    if (sourcePane.dataset.rendered === 'true') return;
    sourcePane.innerHTML = `<pre class="file-source-lines" data-testid="file-source" aria-label="源码">${sourceLineMarkup(content)}</pre>`;
    sourcePane.dataset.rendered = 'true';
  };

  const setMode = async (next) => {
    if (destroyed || !['preview', 'source', 'split'].includes(next)) return;
    if (next !== 'preview') ensureSource();
    mode = next;
    element.dataset.viewMode = next;
    viewHost.dataset.viewMode = next;
    for (const button of element.querySelectorAll('[data-file-view]')) {
      const active = button.getAttribute('data-file-view') === next;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    if (next === 'split') await initSplit();
    if (next !== 'split') splitController?.destroy();
    if (next !== 'split') splitController = null;
  };

  const initSplit = async () => {
    if (!vendor || splitController) return;
    ensureSource();
    if (windowController?.active) {
      windowController.destroy();
      windowController = null;
      await enhance(article);
      citationController?.destroy();
      citationController = mountCitation();
    }
    splitController = mountSplitSync({ sourcePane, previewPane, article, lineHeight: 20 });
    status('分栏同步已开启（block 级）', 'success');
  };

  const mountCitation = () => mountSelectionCitation({
    article,
    path,
    sha256Prefix: shaPrefix,
    fileSha256,
    onInsert: async (record) => {
      element.dataset.lastCitation = JSON.stringify(record);
      status(record.inserted ? '引用已插入 composer' : '引用已复制（当前无 composer）', record.inserted ? 'success' : 'neutral');
      watchCitationStale();
    },
  });

  const showCitationStale = () => {
    if (previewPane.querySelector('[data-testid="citation-stale"]')) return;
    const stale = document.createElement('div');
    stale.className = 'file-citation-stale';
    stale.dataset.testid = 'citation-stale';
    stale.textContent = '引用已过期：文件内容已变化';
    previewPane.prepend(stale);
    element.dataset.citationStale = 'true';
  };

  const validateCitation = async () => {
    const record = globalThis.__CHORUS_LAST_CITATION__;
    if (!record?.path || !record.fileSha256) return { stale: false, reason: 'no-citation' };
    try {
      const response = await fetch(`/api/workspace/file?path=${encodeURIComponent(record.path)}`);
      if (!response.ok) return { stale: false, reason: `http-${response.status}` };
      const payload = await response.json();
      const currentSha = await sha256Hex(payload?.content ?? '');
      const result = isCitationStale(record, currentSha);
      if (result.stale) showCitationStale();
      return { ...result, path: record.path, currentSha };
    } catch (error) {
      return { stale: false, reason: `error:${String(error)}` };
    }
  };
  globalThis.__CHORUS_VALIDATE_CITATION__ = validateCitation;

  const watchCitationStale = () => {
    clearInterval(staleTimer);
    staleTimer = setInterval(() => { void validateCitation(); }, 2000);
  };

  const enhanceVisible = async (node) => {
    if (!vendor || destroyed) return;
    try {
      await enhance(node);
    } catch (error) {
      node.dataset.enhanceError = String(error);
      node.classList.add('md-enhance-fallback');
      element.dataset.windowFallback = 'visible';
      status('该段增强失败，已保留原文显示', 'neutral');
    }
  };

  if (vendor) {
    try {
      windowController = createWindowedPreview(article, {
        onMaterialize: (node) => enhanceVisible(node),
        onMaterializeError: (node, index, error) => {
          element.dataset.windowFallback = 'source';
          status(`窗口块 ${index} 渲染失败，已降级显示源码`, 'neutral');
          console.warn('[reading] window materialize failed', index, error);
        },
      });
      element.dataset.previewWindowing = windowController.active ? 'on' : 'off';
      element.__B3_WINDOW__ = windowController;
      element.addEventListener('chorus:content-shown', () => windowController?.update?.());
      element.addEventListener('chorus:content-hidden', () => windowController?.suspend?.());
    } catch (error) {
      element.dataset.previewWindowing = 'fallback';
      element.dataset.previewWindowingError = String(error);
    }
  }

  const finishEnhance = async () => {
    if (enhanced || destroyed) return;
    enhanced = true;
    if (vendor) {
    citationController = mountCitation();
    const previous = globalThis.__CHORUS_LAST_CITATION__;
    if (previous?.path === path && isCitationStale(previous, fileSha256).stale) {
      const stale = document.createElement('div');
      stale.className = 'file-citation-stale';
      stale.dataset.testid = 'citation-stale';
      stale.textContent = '引用已过期：文件内容已变化';
      previewPane.prepend(stale);
      element.dataset.citationStale = 'true';
    }
  }
    if (mode === 'split') await initSplit();
    element.dataset.b3Ready = 'true';
  };

  const onClick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const button = target?.closest('[data-file-view]');
    if (!button) return;
    event.preventDefault();
    void setMode(button.getAttribute('data-file-view') ?? 'preview');
  };
  submeta?.addEventListener('click', onClick);

  return {
    setMode,
    finishEnhance,
    get mode() { return mode; },
    get windowController() { return windowController; },
    get splitController() { return splitController; },
    get citationController() { return citationController; },
    getStats() {
      return {
        mode,
        windowing: windowController?.stats?.() ?? null,
        split: vendor && splitController ? { anchored: splitController.anchored, echoed: splitController.echoed } : null,
        citation: element.dataset.lastCitation ? JSON.parse(element.dataset.lastCitation) : null,
      };
    },
    destroy() {
      destroyed = true;
      clearInterval(staleTimer);
      if (globalThis.__CHORUS_VALIDATE_CITATION__ === validateCitation) delete globalThis.__CHORUS_VALIDATE_CITATION__;
      submeta?.removeEventListener('click', onClick);
      windowController?.destroy();
      splitController?.destroy();
      citationController?.destroy();
    },
  };
}

export async function mountB3ForFile(options) {
  const fileSha256 = await sha256Hex(options.content ?? '');
  const shaPrefix = fileSha256.slice(0, 16);
  options.element.dataset.sha256Prefix = shaPrefix;
  options.element.dataset.fileSha256 = fileSha256;
  return mountB3Views({ ...options, shaPrefix, fileSha256 });
}

export { sha256Hex, sha256Prefix };
