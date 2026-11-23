/**
 * B3 Split 内容对应：源码行 ↔ 预览 block 锚定。
 * 顶部可见行 + 块内比例（end-start+1）；300ms 按 pane echo、rAF lock、render-in-flight、
 * 用户输入取消补差；只做 L1 行+块内比例，不声称 inline 精确。
 */
import { clamp01, lineFromBlockFraction, lineToBlock, blockFraction } from './split-anchors.js';
import { animatePaneScroll, prefersReducedMotion } from './split-scroll.js';

export function readBlockRanges(article) {
  return Array.from(article?.children ?? [])
    .filter((node) => node.hasAttribute?.('data-chorus-block-id'))
    .map((node) => ({
      id: node.getAttribute('data-chorus-block-id') ?? '',
      kind: node.getAttribute('data-chorus-block-kind') ?? '',
      start: Number(node.getAttribute('data-src-start-line') ?? 1) || 1,
      end: Number(node.getAttribute('data-src-end-line') ?? node.getAttribute('data-src-start-line') ?? 1) || 1,
      node,
    }));
}

/** 每 pane 一条 300ms echo；记录程序化滚动后的实际 scrollTop，消费一次同位置 scroll。 */
export function createPaneEcho(now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()), durationMs = 300) {
  const slots = new Map();
  return {
    record(pane, top) { slots.set(pane, { top: Number(top) || 0, until: now() + durationMs }); },
    consume(pane, top) {
      const slot = slots.get(pane);
      if (!slot || now() > slot.until) { slots.delete(pane); return false; }
      if (Math.abs((Number(top) || 0) - slot.top) <= 2) { slots.delete(pane); return true; }
      return false;
    },
    get recorded() { return slots.size; },
    clear() { slots.clear(); },
  };
}

export function createEchoGuard(now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())) {
  let until = 0;
  let echoed = 0;
  let lastSource = '';
  return {
    suppress(durationMs = 300) { until = now() + durationMs; },
    isSuppressed() { return now() < until; },
    recordEcho(source) { echoed += 1; lastSource = source; },
    get echoed() { return echoed; },
    get lastSource() { return lastSource; },
  };
}

function paneTop(pane) {
  return pane.getBoundingClientRect().top;
}

export function captureSourceAnchor(sourcePane) {
  const top = paneTop(sourcePane);
  const lines = Array.from(sourcePane?.querySelectorAll?.('[data-src-line]') ?? []);
  const line = lines.find((node) => node.getBoundingClientRect().bottom > top + 0.5) ?? lines[0];
  if (!line) return null;
  return { origin: 'source', line: Number(line.getAttribute('data-src-line')) || 1, offset: line.getBoundingClientRect().top - top };
}

export function capturePreviewAnchor(previewPane, blocks = []) {
  const top = paneTop(previewPane);
  const block = blocks.find((item) => item.node.getBoundingClientRect().bottom > top + 0.5) ?? blocks[0];
  if (!block) return null;
  const rect = block.node.getBoundingClientRect();
  const offset = rect.top - top;
  const fraction = block.end >= block.start ? clamp01(-offset / Math.max(1, rect.height)) : 0;
  return { origin: 'preview', line: lineFromBlockFraction(block.start, block.end, fraction), offset, blockId: block.id, blockStart: block.start, blockEnd: block.end, fraction };
}

export function sourceTargetForAnchor(sourcePane, anchor) {
  if (!sourcePane || !anchor) return null;
  const line = sourcePane.querySelector(`[data-src-line="${anchor.line}"]`);
  if (!line) return null;
  const top = paneTop(sourcePane);
  const targetOffset = anchor.origin === 'source' ? anchor.offset : 0;
  return Math.max(0, sourcePane.scrollTop + line.getBoundingClientRect().top - top - targetOffset);
}

export function previewTargetForAnchor(previewPane, blocks, anchor) {
  if (!previewPane || !anchor || !blocks.length) return null;
  const same = anchor.origin === 'preview' ? blocks.find((block) => block.id === anchor.blockId) : null;
  const target = same ?? lineToBlock(blocks, anchor.line);
  if (!target) return null;
  const rect = target.node.getBoundingClientRect();
  const fraction = same ? anchor.fraction : blockFraction(anchor.line, target.start, target.end);
  const targetOffset = same ? anchor.offset : -fraction * Math.max(1, rect.height);
  let next = previewPane.scrollTop + rect.top - paneTop(previewPane) - targetOffset;
  if (anchor.line <= 1 && next < 0) next = 0;
  return Math.max(0, next);
}

export function scrollSourceToAnchor(sourcePane, anchor) {
  const target = sourceTargetForAnchor(sourcePane, anchor);
  if (target === null) return 0;
  sourcePane.scrollTop = target;
  return sourcePane.scrollTop;
}

export function scrollPreviewToAnchor(previewPane, blocks, anchor) {
  const target = previewTargetForAnchor(previewPane, blocks, anchor);
  if (target === null) return 0;
  previewPane.scrollTop = target;
  return previewPane.scrollTop;
}

/** preview 模式 body 是滚动容器；按同一 block+frac 还原顶部行，不依赖 previewPane 自身滚动。 */
export function scrollPreviewToAnchorInBody(previewPane, blocks, anchor) {
  if (!previewPane || !anchor || !blocks.length) return 0;
  const scroller = previewPane.closest?.('[data-file-reader-body]') ?? previewPane;
  const same = anchor.origin === 'preview' ? blocks.find((block) => block.id === anchor.blockId) : null;
  const target = same ?? lineToBlock(blocks, anchor.line);
  if (!target) return 0;
  const rect = target.node.getBoundingClientRect();
  const fraction = same ? anchor.fraction : blockFraction(anchor.line, target.start, target.end);
  const targetOffset = same ? anchor.offset : -fraction * Math.max(1, rect.height);
  let next = scroller.scrollTop + rect.top - scroller.getBoundingClientRect().top - targetOffset;
  if (anchor.line <= 1 && next < 0) next = 0;
  scroller.scrollTop = Math.max(0, next);
  return scroller.scrollTop;
}

export function mountSplitSync({ sourcePane, previewPane, article }) {
  if (!sourcePane || !previewPane || !article) return null;
  let blocks = readBlockRanges(article);
  let lock = false;
  let renderInFlight = false;
  let destroyed = false;
  let lastAnchor = null;
  let userInterrupted = false;
  let anchored = 0;
  let timers = [];
  let observer = null;
  let smoothRun = null;
  let animating = false;
  const echo = createPaneEcho();
  const clearTimers = () => { for (const timer of timers) clearTimeout(timer); timers = []; };
  const cancelSmooth = () => {
    smoothRun?.cancel();
    smoothRun = null;
    animating = false;
  };
  const setDebug = () => {
    article.dataset.syncSource = lastAnchor?.origin ?? '';
    article.dataset.syncLine = String(lastAnchor?.line ?? '');
    article.dataset.syncAnchored = String(anchored);
    article.dataset.syncEchoSuppressed = String(echoed);
    article.dataset.syncTopSource = String(topLine('source'));
    article.dataset.syncTopPreview = String(topLine('preview'));
    previewPane.dataset.syncSource = lastAnchor?.origin ?? '';
    sourcePane.dataset.syncSource = lastAnchor?.origin ?? '';
  };
  const topLine = (pane) => {
    if (pane === 'source') return captureSourceAnchor(sourcePane)?.line ?? 1;
    return capturePreviewAnchor(previewPane, blocks)?.line ?? 1;
  };
  let echoed = 0;
  const markEcho = (pane, top) => { echo.record(pane, top); echoed += 1; };
  const restore = (anchor) => {
    if (!anchor) return;
    if (anchor.origin === 'source') markEcho('preview', scrollPreviewToAnchor(previewPane, blocks, anchor));
    else markEcho('source', scrollSourceToAnchor(sourcePane, anchor));
  };
  const capture = (pane) => pane === 'source' ? captureSourceAnchor(sourcePane) : capturePreviewAnchor(previewPane, blocks);
  const syncFromPane = (pane) => {
    if (destroyed || lock || renderInFlight || animating) return;
    const element = pane === 'source' ? sourcePane : previewPane;
    if (echo.consume(pane, element.scrollTop)) return;
    const anchor = capture(pane);
    if (!anchor) return;
    lastAnchor = anchor;
    lock = true;
    restore(anchor);
    anchored += 1;
    setDebug();
    requestAnimationFrame(() => { lock = false; });
  };
  const onSourceScroll = () => syncFromPane('source');
  const onPreviewScroll = () => syncFromPane('preview');
  const interrupt = () => {
    userInterrupted = true;
    clearTimers();
    if (animating) article.dataset.smoothState = 'interrupted';
    cancelSmooth();
  };
  const onInput = (event) => {
    if (event.type === 'keydown' && !['PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'Home', 'End', ' '].includes(event.key)) return;
    interrupt();
  };
  const scheduleReanchor = () => {
    clearTimers();
    const delays = [80, 260, 700, 1500];
    for (const delayMs of delays) {
      timers.push(setTimeout(() => {
        if (destroyed || userInterrupted || !lastAnchor) return;
        blocks = readBlockRanges(article);
        restore(lastAnchor);
        setDebug();
      }, delayMs));
    }
  };
  const onResize = () => { if (!destroyed) { userInterrupted = false; blocks = readBlockRanges(article); scheduleReanchor(); } };
  sourcePane.addEventListener('scroll', onSourceScroll, { passive: true });
  previewPane.addEventListener('scroll', onPreviewScroll, { passive: true });
  for (const pane of [sourcePane, previewPane]) {
    pane.addEventListener('wheel', interrupt, { passive: true });
    pane.addEventListener('pointerdown', interrupt, { passive: true });
    pane.addEventListener('touchstart', interrupt, { passive: true });
    pane.addEventListener('keydown', onInput);
  }
  const applyAnchorFinal = (anchor, sourceTarget, previewTarget) => {
    sourcePane.scrollTop = sourceTarget;
    previewPane.scrollTop = previewTarget;
    markEcho('source', sourcePane.scrollTop);
    markEcho('preview', previewPane.scrollTop);
    lastAnchor = anchor;
    setDebug();
  };
  const smoothToAnchor = (anchor, options = {}) => {
    if (destroyed || !anchor) return null;
    cancelSmooth();
    clearTimers();
    const sourceTarget = sourceTargetForAnchor(sourcePane, anchor);
    const previewTarget = previewTargetForAnchor(previewPane, blocks, anchor);
    if (sourceTarget === null || previewTarget === null) return null;
    lastAnchor = anchor;
    const reduced = options.reducedMotion ?? prefersReducedMotion(window);
    const distance = Math.max(Math.abs(sourceTarget - sourcePane.scrollTop), Math.abs(previewTarget - previewPane.scrollTop));
    const durationMs = reduced ? 0 : Math.max(0, Number(options.durationMs) || Math.max(320, Math.min(760, 300 + distance * 0.28)));
    article.dataset.smoothState = 'running';
    article.dataset.smoothReduced = String(reduced);
    article.dataset.smoothDuration = String(Math.round(durationMs));
    if (reduced || durationMs <= 0) {
      applyAnchorFinal(anchor, sourceTarget, previewTarget);
      article.dataset.smoothState = 'done';
      article.dataset.smoothFrames = '0';
      return { durationMs: 0, frames: 0, reduced: true };
    }
    animating = true;
    smoothRun = animatePaneScroll({
      sourcePane, previewPane, sourceTarget, previewTarget, durationMs,
      onDone: ({ frames }) => {
        smoothRun = null;
        animating = false;
        applyAnchorFinal(anchor, sourceTarget, previewTarget);
        article.dataset.smoothState = 'done';
        article.dataset.smoothFrames = String(frames);
      },
    });
    return { durationMs, frames: 0, reduced: false };
  };
  if (typeof ResizeObserver === 'function') { observer = new ResizeObserver(onResize); observer.observe(previewPane); observer.observe(article); }
  setDebug();
  return {
    refresh() { blocks = readBlockRanges(article); setDebug(); },
    capture,
    restore,
    scrollToAnchor(anchor) {
      cancelSmooth();
      lastAnchor = anchor;
      markEcho('source', scrollSourceToAnchor(sourcePane, anchor));
      markEcho('preview', scrollPreviewToAnchor(previewPane, blocks, anchor));
      setDebug();
    },
    scrollToLine(line) { this.scrollToAnchor({ origin: 'preview', line }); },
    smoothToAnchor,
    smoothToLine(line, options) { return smoothToAnchor({ origin: 'preview', line }, options); },
    cancelSmooth,
    setRenderInFlight(value) { renderInFlight = Boolean(value); },
    scheduleReanchor,
    get blocks() { return blocks; },
    get anchored() { return anchored; },
    get echoed() { return echoed; },
    get lastAnchor() { return lastAnchor; },
    get topSourceLine() { return topLine('source'); },
    get topPreviewLine() { return topLine('preview'); },
    get stats() { return { topSource: topLine('source'), topPreview: topLine('preview'), anchored, echoed, unmapped: Array.from(article.querySelectorAll('[data-chorus-unmapped="true"]')).length }; },
    destroy() {
      destroyed = true;
      clearTimers();
      cancelSmooth();
      sourcePane.removeEventListener('scroll', onSourceScroll);
      previewPane.removeEventListener('scroll', onPreviewScroll);
      for (const pane of [sourcePane, previewPane]) {
        pane.removeEventListener('wheel', interrupt);
        pane.removeEventListener('pointerdown', interrupt);
        pane.removeEventListener('touchstart', interrupt);
        pane.removeEventListener('keydown', onInput);
      }
      observer?.disconnect();
    },
  };
}
