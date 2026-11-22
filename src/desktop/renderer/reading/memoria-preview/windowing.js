/**
 * EXP-002 B3 窗口化：只物化可视区 ± overscan 屏的 block，其余用等高占位。
 * 可见性用真实 DOM rect 判定（占位高度/增强后的 MathJax 高度都会变，纯累加估算会漂移）；
 * 任何进入稳定视口的占位必须物化，物化失败则显示源码降级，不允许空白。
 */
export const WINDOW_THRESHOLD = 24;
export const VISIBLE_PASSES = 4;

/** 纯函数兼容旧测试：按累计高度估算窗口。 */
export function computeWindowRange(heights, scrollTop, viewportHeight, overscanScreens = 2) {
  const total = heights.reduce((sum, height) => sum + height, 0);
  const viewTop = Math.max(0, scrollTop - overscanScreens * viewportHeight);
  const viewBottom = scrollTop + (1 + overscanScreens) * viewportHeight;
  let cursor = 0;
  let start = heights.length;
  let end = -1;
  for (let index = 0; index < heights.length; index += 1) {
    const next = cursor + heights[index];
    if (next >= viewTop && cursor <= viewBottom) {
      start = Math.min(start, index);
      end = index;
    }
    cursor = next;
  }
  if (heights.length === 0) return { start: 0, end: -1, totalHeight: 0 };
  if (end < 0) return { start: 0, end: 0, totalHeight: total };
  return { start, end, totalHeight: total };
}

/** 纯函数：哪些 block rect 与视口相交；用于测试真实几何判定。 */
export function selectVisibleBlockIndices(rects, viewportTop, viewportBottom) {
  const visible = [];
  for (let index = 0; index < rects.length; index += 1) {
    const rect = rects[index];
    if (rect && rect.bottom >= viewportTop && rect.top <= viewportBottom) visible.push(index);
  }
  return visible;
}

function intersects(rect, top, bottom) {
  return Boolean(rect) && rect.bottom >= top && rect.top <= bottom;
}

function findScrollParent(node) {
  let parent = node.parentElement;
  while (parent && parent !== document.body) {
    const style = typeof getComputedStyle === 'function' ? getComputedStyle(parent) : null;
    if (style && /(auto|scroll)/.test(`${style.overflowY}${style.overflow}`)) return parent;
    parent = parent.parentElement;
  }
  return document.scrollingElement ?? document.documentElement;
}

function viewportBounds(scrollParent) {
  const fallbackHeight = (typeof window !== 'undefined' && window.innerHeight) || 800;
  if (!scrollParent || scrollParent === document.scrollingElement || scrollParent === document.documentElement || scrollParent === document.body) {
    return { top: 0, bottom: fallbackHeight, height: fallbackHeight };
  }
  const rect = scrollParent.getBoundingClientRect?.();
  if (!rect) return { top: 0, bottom: fallbackHeight, height: fallbackHeight };
  const height = scrollParent.clientHeight || rect.height || fallbackHeight;
  return { top: rect.top, bottom: rect.top + height, height };
}

/** 创建窗口控制器；active=false 表示文档太小，使用全量渲染。 */
export function createWindowedPreview(article, options = {}) {
  const scrollParent = options.scrollParent ?? findScrollParent(article);
  const threshold = options.threshold ?? WINDOW_THRESHOLD;
  const overscanScreens = options.overscanScreens ?? 0;
  const onMaterialize = typeof options.onMaterialize === 'function' ? options.onMaterialize : () => undefined;
  const onMaterializeError = typeof options.onMaterializeError === 'function' ? options.onMaterializeError : () => undefined;
  const blockElements = Array.from(article.children).filter((node) => node.hasAttribute?.('data-chorus-block-id'));
  const blocks = blockElements.map((node) => {
    const height = node.getBoundingClientRect?.().height ?? 0;
    return {
      id: node.getAttribute('data-chorus-block-id') ?? '',
      kind: node.getAttribute('data-chorus-block-kind') ?? '',
      startLine: node.getAttribute('data-src-start-line') ?? '?',
      endLine: node.getAttribute('data-src-end-line') ?? node.getAttribute('data-src-start-line') ?? '?',
      html: node.outerHTML,
      height: Number.isFinite(height) && height > 1 ? Math.round(height) : 48,
    };
  });
  const inactive = { active: false, total: blocks.length, materialized: blocks.length, placeholders: 0, update() {}, destroy() {}, stats() { return { active: false, total: blocks.length, materialized: blocks.length, placeholders: 0 }; } };
  if (blocks.length <= threshold) return inactive;

  const heights = blocks.map((block) => block.height);
  const nodes = new Map();
  const placeholders = new Map();
  const materialized = new Set();
  const failed = new Set();
  const enhanced = new Set();
  const renderedHtml = new Map();
  let destroyed = false;
  let scheduled = false;

  const blockLabel = (index) => {
    const source = blocks[index];
    if (!source) return '?';
    return `L${source.startLine}${source.endLine !== source.startLine ? `-L${source.endLine}` : ''}`;
  };
  const makePlaceholder = (index) => {
    const source = blocks[index];
    const placeholder = document.createElement('div');
    placeholder.className = 'md-window-placeholder';
    placeholder.dataset.windowPlaceholder = String(index);
    if (source?.id) placeholder.dataset.chorusBlockId = source.id;
    if (source?.kind) placeholder.dataset.chorusBlockKind = source.kind;
    if (source?.startLine !== '?') placeholder.dataset.srcStartLine = source.startLine;
    if (source?.endLine !== '?') placeholder.dataset.srcEndLine = source.endLine;
    placeholder.style.height = `${heights[index]}px`;
    placeholder.setAttribute('aria-hidden', 'true');
    return placeholder;
  };
  const showFallback = (index, error) => {
    const placeholder = placeholders.get(index);
    if (!placeholder || placeholder.parentElement !== article) return;
    failed.add(index);
    placeholder.classList.add('md-window-fallback');
    placeholder.dataset.windowFallback = 'source';
    placeholder.removeAttribute('aria-hidden');
    placeholder.textContent = `源码块 ${blockLabel(index)} 渲染失败，已降级显示（滚动可重试）`;
    onMaterializeError(placeholder, index, error);
  };
  const recycle = (index) => {
    if (!materialized.has(index)) return false;
    const node = nodes.get(index);
    const placeholder = placeholders.get(index);
    if (!node || !placeholder || node.parentElement !== article) return false;
    heights[index] = Math.max(24, Math.round(node.getBoundingClientRect().height || heights[index]));
    placeholder.style.height = `${heights[index]}px`;
    placeholder.classList.remove('md-window-fallback');
    placeholder.removeAttribute('data-window-fallback');
    placeholder.textContent = '';
    placeholder.setAttribute('aria-hidden', 'true');
    if (enhanced.has(index)) renderedHtml.set(index, node.outerHTML);
    node.replaceWith(placeholder);
    materialized.delete(index);
    nodes.delete(index);
    return true;
  };
  const materialize = (index) => {
    if (materialized.has(index)) return false;
    let node = nodes.get(index);
    const placeholder = placeholders.get(index);
    if (!placeholder) return false;
    const alreadyEnhanced = enhanced.has(index);
    if (!node) {
      const template = document.createElement('template');
      template.innerHTML = (alreadyEnhanced ? renderedHtml.get(index) : blocks[index]?.html) ?? '';
      node = template.content.firstElementChild;
      if (!node) { showFallback(index, new Error('raw block missing')); return false; }
      nodes.set(index, node);
    }
    if (placeholder.parentElement !== article) {
      if (node.parentElement !== article) { showFallback(index, new Error('placeholder detached')); return false; }
      materialized.add(index);
      return true;
    }
    try {
      placeholder.replaceWith(node);
      materialized.add(index);
      failed.delete(index);
      if (alreadyEnhanced) return true;
      const result = onMaterialize(node, index);
      const finish = () => {
        if (destroyed) return;
        // 即使节点已因滚动被回收，也缓存增强后的 HTML，避免下次物化重复 MathJax/Mermaid 渲染并造成堆增长。
        renderedHtml.set(index, node.outerHTML);
        enhanced.add(index);
      };
      if (result && typeof result.then === 'function') result.then(finish, (error) => onMaterializeError(node, index, error));
      else finish();
      return true;
    } catch (error) {
      materialized.add(index);
      onMaterializeError(node, index, error);
      return true;
    }
  };
  for (let index = 0; index < blocks.length; index += 1) {
    placeholders.set(index, makePlaceholder(index));
  }
  for (let index = 0; index < blockElements.length; index += 1) {
    blockElements[index]?.replaceWith(placeholders.get(index));
  }
  blockElements.length = 0;

  const update = () => {
    scheduled = false;
    if (destroyed || !article.isConnected) return;
    const stable = viewportBounds(findScrollParent(article) ?? scrollParent);
    if (!stable.height) return;
    const margin = stable.height * overscanScreens;
    const expanded = { top: stable.top - margin, bottom: stable.bottom + margin };
    let changed = true;
    let passes = 0;
    while (changed && passes < VISIBLE_PASSES) {
      changed = false;
      passes += 1;
      for (const index of [...materialized]) {
        const node = nodes.get(index);
        if (!node || node.parentElement !== article) continue;
        const rect = node.getBoundingClientRect();
        if (!intersects(rect, expanded.top, expanded.bottom)) {
          if (recycle(index)) changed = true;
        }
      }
      for (let index = 0; index < blocks.length; index += 1) {
        if (materialized.has(index) || failed.has(index)) continue;
        const placeholder = placeholders.get(index);
        if (!placeholder || placeholder.parentElement !== article) continue;
        if (intersects(placeholder.getBoundingClientRect(), expanded.top, expanded.bottom)) {
          if (materialize(index)) changed = true;
        }
      }
    }
    // 稳定可见区是硬约束：仍有占位则最后再物化/源码降级，绝不能留空白。
    for (let index = 0; index < blocks.length; index += 1) {
      if (materialized.has(index) || failed.has(index)) continue;
      const placeholder = placeholders.get(index);
      if (!placeholder || placeholder.parentElement !== article) continue;
      const rect = placeholder.getBoundingClientRect();
      if (!intersects(rect, stable.top, stable.bottom)) continue;
      if (!materialize(index) && placeholder.parentElement === article) showFallback(index, new Error('materialize failed in stable viewport'));
    }
    let visiblePlaceholders = 0;
    for (let index = 0; index < blocks.length; index += 1) {
      const placeholder = placeholders.get(index);
      if (placeholder?.parentElement !== article) continue;
      if (placeholder.classList.contains('md-window-fallback')) continue;
      if (intersects(placeholder.getBoundingClientRect(), stable.top, stable.bottom)) visiblePlaceholders += 1;
    }
    const indexes = [...materialized].sort((a, b) => a - b);
    article.dataset.windowRange = indexes.length ? `${indexes[0]}-${indexes[indexes.length - 1]}` : '0--1';
    article.dataset.windowMaterialized = String(materialized.size);
    article.dataset.windowPlaceholders = String(article.querySelectorAll('[data-window-placeholder]').length);
    article.dataset.windowVisiblePlaceholders = String(visiblePlaceholders);
    article.dataset.windowTotal = String(blocks.length);
    article.dataset.windowPasses = String(passes);
  };
  const schedule = () => {
    if (scheduled || destroyed) return;
    scheduled = true;
    setTimeout(update, 16);
  };

  article.dataset.windowTotal = String(blocks.length);
  update();
  const scrollTargets = [];
  for (let node = article.parentElement; node; node = node.parentElement) {
    node.addEventListener('scroll', schedule, { passive: true });
    scrollTargets.push(node);
  }
  scrollParent.addEventListener('scroll', schedule, { passive: true });
  document.addEventListener('scroll', schedule, { capture: true, passive: true });
  window.addEventListener('resize', schedule);
  const onVisible = () => schedule();
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('focus', onVisible);
  let lastVisualTop = Math.round(-(article.getBoundingClientRect().top));
  const poll = setInterval(() => {
    if (destroyed) return;
    const top = Math.round(-(article.getBoundingClientRect().top));
    if (Math.abs(top - lastVisualTop) > 2) { lastVisualTop = top; schedule(); }
  }, 250);
  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(() => schedule()) : null;
  const intersectionObserver = typeof IntersectionObserver === 'function' ? new IntersectionObserver(() => schedule(), { threshold: 0 }) : null;
  resizeObserver?.observe(article); intersectionObserver?.observe(article);
  return {
    active: true,
    total: blocks.length,
    get materialized() { return materialized.size; },
    get placeholders() { return article.querySelectorAll('[data-window-placeholder]').length; },
    update: schedule,
    stats() {
      return {
        active: true,
        total: blocks.length,
        materialized: materialized.size,
        placeholders: article.querySelectorAll('[data-window-placeholder]').length,
        visiblePlaceholders: Number(article.dataset.windowVisiblePlaceholders ?? 0),
        range: article.dataset.windowRange,
      };
    },
    suspend() { for (const index of [...materialized]) recycle(index); renderedHtml.clear(); enhanced.clear(); },
    destroy() {
      destroyed = true;
      scrollParent.removeEventListener('scroll', schedule);
      for (const node of scrollTargets) node.removeEventListener('scroll', schedule);
      document.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      clearInterval(poll);
      resizeObserver?.disconnect(); intersectionObserver?.disconnect();
      for (let index = 0; index < blocks.length; index += 1) materialize(index);
    },
  };
}
