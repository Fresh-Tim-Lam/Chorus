/**
 * EXP-002 B3 窗口化：只物化可视区 ± overscan 屏的 block，其余用等高占位。
 * 纯函数 computeWindowRange 可在 Node 测试；DOM 控制器在真机使用。
 */
export const WINDOW_THRESHOLD = 24;

/** heights: block 高度数组；返回物化 index 区间与总高度。 */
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

function findScrollParent(node) {
  let parent = node.parentElement;
  while (parent && parent !== document.body) {
    const style = typeof getComputedStyle === 'function' ? getComputedStyle(parent) : null;
    if (style && /(auto|scroll)/.test(`${style.overflowY}${style.overflow}`)) return parent;
    parent = parent.parentElement;
  }
  return document.scrollingElement ?? document.documentElement;
}

/** 创建窗口控制器；返回 active=false 表示文档太小，使用全量渲染。 */
export function createWindowedPreview(article, options = {}) {
  const scrollParent = options.scrollParent ?? findScrollParent(article);
  const threshold = options.threshold ?? WINDOW_THRESHOLD;
  const overscanScreens = options.overscanScreens ?? 2;
  const onMaterialize = typeof options.onMaterialize === 'function' ? options.onMaterialize : () => undefined;
  const blocks = Array.from(article.children).filter((node) => node.hasAttribute?.('data-chorus-block-id'));
  if (blocks.length <= threshold) {
    return { active: false, total: blocks.length, materialized: blocks.length, placeholders: 0, update() {}, destroy() {}, stats() { return { active: false, total: blocks.length, materialized: blocks.length, placeholders: 0 }; } };
  }
  const heights = blocks.map((node) => {
    const height = node.getBoundingClientRect?.().height ?? 0;
    return Number.isFinite(height) && height > 1 ? Math.round(height) : 48;
  });
  const nodes = new Map();
  const placeholders = new Map();
  let destroyed = false;
  let scheduled = false;
  let materialized = new Set();
  const makePlaceholder = (index) => {
    const source = blocks[index];
    const placeholder = document.createElement('div');
    placeholder.className = 'md-window-placeholder';
    placeholder.dataset.windowPlaceholder = String(index);
    if (source?.dataset.chorusBlockId) placeholder.dataset.chorusBlockId = source.dataset.chorusBlockId;
    if (source?.dataset.chorusBlockKind) placeholder.dataset.chorusBlockKind = source.dataset.chorusBlockKind;
    if (source?.dataset.srcStartLine) placeholder.dataset.srcStartLine = source.dataset.srcStartLine;
    if (source?.dataset.srcEndLine) placeholder.dataset.srcEndLine = source.dataset.srcEndLine;
    placeholder.style.height = `${heights[index]}px`;
    placeholder.setAttribute('aria-hidden', 'true');
    return placeholder;
  };
  const recycle = (index) => {
    if (!materialized.has(index)) return;
    const node = nodes.get(index);
    const placeholder = placeholders.get(index);
    if (!node || !placeholder || node.parentElement !== article) return;
    heights[index] = Math.max(24, Math.round(node.getBoundingClientRect().height || heights[index]));
    placeholder.style.height = `${heights[index]}px`;
    node.replaceWith(placeholder);
    materialized.delete(index);
  };
  const materialize = (index) => {
    if (materialized.has(index)) return;
    const node = nodes.get(index);
    const placeholder = placeholders.get(index);
    if (!node || !placeholder || placeholder.parentElement !== article) return;
    placeholder.replaceWith(node);
    materialized.add(index);
    try { onMaterialize(node, index); } catch { /* 增强失败不阻塞滚动 */ }
  };
  for (let index = 0; index < blocks.length; index += 1) {
    nodes.set(index, blocks[index]);
    placeholders.set(index, makePlaceholder(index));
  }
  // 先按初始滚动位置替换离屏块；此时高度已测量。
  const applyRange = () => {
    if (destroyed) return;
    scheduled = false;
    const viewport = scrollParent.clientHeight || window.innerHeight || 800;
    const visualTop = Math.max(0, -(article.getBoundingClientRect?.().top ?? 0));
    const range = computeWindowRange(heights, visualTop, viewport, overscanScreens);
    for (const index of [...materialized]) {
      if (index < range.start || index > range.end) recycle(index);
    }
    for (let index = range.start; index <= range.end; index += 1) materialize(index);
    article.dataset.windowRange = `${range.start}-${range.end}`;
    article.dataset.windowMaterialized = String(materialized.size);
    article.dataset.windowPlaceholders = String(article.querySelectorAll('[data-window-placeholder]').length);
    article.dataset.windowTotal = String(blocks.length);
  };
  const schedule = () => {
    if (scheduled || destroyed) return;
    scheduled = true;
    setTimeout(applyRange, 16);
  };
  article.dataset.windowTotal = String(blocks.length);
  for (let index = 0; index < blocks.length; index += 1) {
    if (index < 0) materialize(index);
  }
  // 初始先全部换成占位，再物化窗口，保证首屏只排版窗口内 block。
  for (let index = 0; index < blocks.length; index += 1) {
    if (blocks[index]?.parentElement === article) blocks[index].replaceWith(placeholders.get(index));
  }
  applyRange();
  const scrollTargets = [];
  for (let node = article.parentElement; node; node = node.parentElement) {
    node.addEventListener('scroll', schedule, { passive: true });
    scrollTargets.push(node);
  }
  scrollParent.addEventListener('scroll', schedule, { passive: true });
  document.addEventListener('scroll', schedule, { capture: true, passive: true });
  window.addEventListener('resize', schedule);
  let lastVisualTop = Math.round(-(article.getBoundingClientRect().top));
  const poll = setInterval(() => {
    if (destroyed) return;
    const top = Math.round(-(article.getBoundingClientRect().top));
    if (Math.abs(top - lastVisualTop) > 2) { lastVisualTop = top; schedule(); }
  }, 250);
  return {
    active: true,
    total: blocks.length,
    get materialized() { return materialized.size; },
    get placeholders() { return article.querySelectorAll('[data-window-placeholder]').length; },
    update: schedule,
    stats() { return { active: true, total: blocks.length, materialized: materialized.size, placeholders: article.querySelectorAll('[data-window-placeholder]').length, range: article.dataset.windowRange }; },
    destroy() {
      destroyed = true;
      scrollParent.removeEventListener('scroll', schedule);
      for (const node of scrollTargets) node.removeEventListener('scroll', schedule);
      document.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
      clearInterval(poll);
      for (let index = 0; index < blocks.length; index += 1) materialize(index);
    },
  };
}
