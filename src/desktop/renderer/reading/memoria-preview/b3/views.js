/**
 * EXP-002 B3 FilePage 视图控制器：Preview|Source|Split、窗口化、Split 同步、选区引用。
 * 三控件由 reader-toolbar 统一渲染；vendor 只决定窗口化/同步/引用能力。
 */
import { createWindowedPreview } from '../windowing.js';
import { capturePreviewAnchor, captureSourceAnchor, mountSplitSync, readBlockRanges, scrollPreviewToAnchor, scrollPreviewToAnchorInBody, scrollSourceToAnchor } from '../split-sync.js';
import { isCitationStale, mountSelectionCitation, sha256Hex, sha256Prefix } from '../citation.js';
import { mountReaderToolbar } from './reader-toolbar.js';
import { createLocateController } from './locate.js';

function sourceLineMarkup(content) {
  return String(content ?? '').split('\n').map((line, index) => `<div class="file-source-line" data-src-line="${index + 1}"><span class="file-source-gutter">${index + 1}</span><span class="file-source-text">${escapeLine(line)}</span></div>`).join('');
}

function escapeLine(line) {
  return String(line).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function mountB3Views({ element, article, content, path, vendor = false, shaPrefix = '', fileSha256 = '', largeFile = false, enhance = async () => undefined, status = () => undefined, onLocated = () => undefined }) {
  if (!element || !article) return null;
  let previewPane = article.closest('.file-preview-pane');
  if (!previewPane) {
    previewPane = document.createElement('div');
    previewPane.className = 'file-preview-pane';
    previewPane.dataset.previewPane = '';
    previewPane.dataset.testid = 'file-preview-pane';
    const layout = element.querySelector('.file-doc-layout');
    if (layout) { layout.replaceWith(previewPane); previewPane.append(layout); } else { article.replaceWith(previewPane); previewPane.append(article); }
  }
  let viewHost = element.querySelector('[data-testid="file-view"]');
  if (!viewHost) {
    viewHost = document.createElement('div');
    viewHost.className = 'file-view';
    viewHost.dataset.viewMode = 'preview';
    viewHost.dataset.testid = 'file-view';
    previewPane.replaceWith(viewHost);
    viewHost.append(previewPane);
  }
  let sourcePane = viewHost.querySelector('[data-source-pane]');
  if (!sourcePane) {
    sourcePane = document.createElement('div');
    sourcePane.className = 'file-source-pane';
    sourcePane.dataset.sourcePane = '';
    sourcePane.dataset.testid = 'file-source-pane';
    sourcePane.dataset.rendered = 'false';
  }
  viewHost.prepend(sourcePane);
  viewHost.dataset.viewMode = 'preview';
  element.dataset.viewMode = 'preview';

  let mode = 'preview';
  let windowController = null;
  let splitController = null;
  let splitMounted = false;
  let citationController = null;
  let staleTimer = null;
  let destroyed = false;
  let enhanced = false;
  let userChanged = false;
  let autoFellBack = false;
  let lastSplitAnchor = null;
  let pendingEntryAnchor = null;
  const narrowQuery = window.matchMedia?.('(min-width: 900px)');
  const isNarrow = () => narrowQuery ? !narrowQuery.matches : window.innerWidth < 900;
  const splitReason = () => largeFile ? '大文件请用预览/源码' : isNarrow() ? '窗口较窄，分栏需≥900' : '';
  const ensureSource = () => {
    if (sourcePane.dataset.rendered === 'true') return;
    sourcePane.innerHTML = `<pre class="file-source-lines" data-testid="file-source" aria-label="源码">${sourceLineMarkup(content)}</pre>`;
    sourcePane.dataset.rendered = 'true';
  };
  const toolbar = mountReaderToolbar({
    element,
    onChange: (next, meta = {}) => { void choose(next, meta); },
  });
  const refreshToolbar = (announce = false) => toolbar?.update({ mode, splitDisabled: Boolean(splitReason()), splitReason: splitReason(), announce });
  const choose = async (next, meta = {}) => {
    if (destroyed || !['preview', 'source', 'split'].includes(next)) return false;
    if (meta.blocked) { status(meta.reason ?? '当前不可用', 'neutral'); refreshToolbar(false); return false; }
    if (next === 'split' && splitReason()) { status(splitReason(), 'neutral'); refreshToolbar(false); return false; }
    if (meta.user) userChanged = true;
    let leavingAnchor = null;
    if (next === 'split' && !splitMounted) {
      pendingEntryAnchor = mode === 'source' ? captureSourceAnchor(sourcePane) : capturePreviewAnchor(previewPane, readBlockRanges(article));
    }
    if (next !== 'split' && splitMounted) {
      leavingAnchor = splitController?.lastAnchor ?? null;
      splitController?.destroy();
      splitController = null;
      splitMounted = false;
    }
    if (next !== 'preview') ensureSource();
    mode = next;
    element.dataset.viewMode = next;
    viewHost.dataset.viewMode = next;
    if (next === 'split') await initSplit();
    if (leavingAnchor) {
      lastSplitAnchor = leavingAnchor;
      if (next === 'preview') scrollPreviewToAnchorInBody(previewPane, readBlockRanges(article), leavingAnchor);
      if (next === 'source') scrollSourceToAnchor(sourcePane, leavingAnchor);
    }
    refreshToolbar(true);
    return true;
  };
  const initSplit = async () => {
    if (splitMounted) return;
    splitMounted = true;
    ensureSource();
    if (vendor && windowController?.active) {
      windowController.destroy();
      windowController = null;
      await enhance(article);
      citationController?.destroy();
      citationController = mountCitation();
    }
    const blocks = readBlockRanges(article);
    splitController = mountSplitSync({ sourcePane, previewPane, article });
    if (!blocks.length) {
      status('分栏（未同步：缺少映射）', 'neutral');
      return;
    }
    if (pendingEntryAnchor) splitController.scrollToAnchor(pendingEntryAnchor);
    pendingEntryAnchor = null;
    splitController.scheduleReanchor();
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
    refreshToolbar(false);
    element.dataset.b3Ready = 'true';
    const flushed = locator.flush();
    if (flushed?.located) status(flushed.message, 'ok');
  };
  const onResize = () => {
    const reason = splitReason();
    if (reason && mode === 'split') {
      autoFellBack = true;
      status(reason, 'neutral');
      void choose('preview', { user: false });
      return;
    }
    if (!reason && autoFellBack && mode === 'preview' && !userChanged) {
      autoFellBack = false;
      void choose('split', { user: false });
      return;
    }
    refreshToolbar(false);
  };
  narrowQuery?.addEventListener?.('change', onResize);
  window.addEventListener('resize', onResize);
  refreshToolbar(false);
  const scrollToHeading = (headingId) => {
    const heading = Array.from(article.querySelectorAll('[id]')).find((node) => node.id === headingId);
    if (!heading) return false;
    if (mode === 'split' && splitController) {
      const block = heading.closest('[data-chorus-block-id]');
      const line = Number(block?.getAttribute('data-src-start-line'));
      if (Number.isFinite(line)) { splitController.smoothToLine(line); return true; }
    }
    heading.scrollIntoView({ block: 'start', behavior: 'smooth' });
    return true;
  };
  /** 证据定位入口（排队/执行由 locate.js 的 controller 负责，避免 views 继续膨胀）。 */
  const locator = createLocateController({
    getContext: () => ({ article, previewPane, sourcePane, mode, splitController, content, enhanced: enhanced || !vendor }),
    onLocated,
    status,
  });
  return {
    setMode: (next) => choose(next, { user: true }),
    scrollToHeading,
    locateByReference: locator.locateByReference,
    locateEvidence: locator.locateByReference,
    clearLocateHighlight: locator.clearHighlight,
    flushPendingLocate: locator.flush,
    get pendingLocate() { return locator.pending; },
    finishEnhance,
    get mode() { return mode; },
    get windowController() { return windowController; },
    get splitController() { return splitController; },
    get citationController() { return citationController; },
    getStats() {
      return {
        mode,
        windowing: windowController?.stats?.() ?? null,
        split: splitController ? splitController.stats : null,
        citation: element.dataset.lastCitation ? JSON.parse(element.dataset.lastCitation) : null,
      };
    },
    destroy() {
      destroyed = true;
      clearInterval(staleTimer);
      if (globalThis.__CHORUS_VALIDATE_CITATION__ === validateCitation) delete globalThis.__CHORUS_VALIDATE_CITATION__;
      narrowQuery?.removeEventListener?.('change', onResize);
      window.removeEventListener('resize', onResize);
      toolbar?.destroy();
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
