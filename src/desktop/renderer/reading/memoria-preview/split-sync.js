/**
 * EXP-002 B3 Split 同步：源码行 ↔ 预览 block 双向锚定、回声抑制、布局二次锚定。
 * 只做 block 级精度；块内按行比例，不声称 inline 精确。
 */
export function readBlockRanges(article) {
  return Array.from(article?.children ?? [])
    .filter((node) => node.hasAttribute?.('data-chorus-block-id'))
    .map((node) => ({
      id: node.getAttribute('data-chorus-block-id') ?? '',
      start: Number(node.getAttribute('data-src-start-line') ?? 1) || 1,
      end: Number(node.getAttribute('data-src-end-line') ?? node.getAttribute('data-src-start-line') ?? 1) || 1,
      node,
    }));
}

export function lineToBlock(blocks, line) {
  if (!blocks.length) return null;
  const value = Math.max(1, Number(line) || 1);
  for (const block of blocks) if (value >= block.start && value <= block.end) return { ...block, fraction: block.end > block.start ? (value - block.start) / (block.end - block.start) : 0 };
  const nearest = blocks.reduce((best, block) => (Math.abs(block.start - value) < Math.abs(best.start - value) ? block : best), blocks[0]);
  return { ...nearest, fraction: 0 };
}

export function blockToLine(blocks, blockId, fraction = 0) {
  const block = blocks.find((item) => item.id === blockId) ?? blocks[0];
  if (!block) return 1;
  return block.start + Math.round((block.end - block.start) * Math.max(0, Math.min(1, fraction)));
}

export function createEchoGuard(now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())) {
  let until = 0;
  let echoed = 0;
  let lastSource = '';
  return {
    suppress(durationMs = 140) { until = now() + durationMs; },
    isSuppressed() { return now() < until; },
    recordEcho(source) { echoed += 1; lastSource = source; },
    get echoed() { return echoed; },
    get lastSource() { return lastSource; },
  };
}

function paneOffset(previewPane, node) {
  const paneRect = previewPane.getBoundingClientRect();
  const nodeRect = node.getBoundingClientRect();
  return nodeRect.top - paneRect.top + previewPane.scrollTop;
}

/** 绑定 source pane 与 preview pane；返回控制器，便于测试统计。 */
export function mountSplitSync({ sourcePane, previewPane, article, lineHeight = 20 }) {
  const blocks = readBlockRanges(article);
  const guard = createEchoGuard();
  let anchored = 0;
  let destroyed = false;
  const setState = (source, line) => {
    article.dataset.syncSource = source;
    article.dataset.syncLine = String(line);
    article.dataset.syncAnchored = String(anchored);
    article.dataset.syncEchoSuppressed = String(guard.echoed);
    previewPane.dataset.syncSource = source;
  };
  const scrollPreviewToLine = (line) => {
    const match = lineToBlock(blocks, line);
    if (!match) return;
    const top = paneOffset(previewPane, match.node) + match.fraction * (match.node.getBoundingClientRect().height || 0);
    previewPane.scrollTop = Math.max(0, top - previewPane.clientHeight * 0.12);
    setState('source', line);
  };
  const scrollSourceToLine = (line) => {
    sourcePane.scrollTop = Math.max(0, (line - 1) * lineHeight);
    setState('preview', line);
  };
  const sourceLineAtCenter = () => {
    const top = sourcePane.scrollTop + Math.min(sourcePane.clientHeight * 0.2, 80);
    return Math.max(1, Math.round(top / lineHeight) + 1);
  };
  const previewLineAtTop = () => {
    const paneTop = previewPane.getBoundingClientRect().top + 24;
    let best = blocks[0];
    let bestDistance = Infinity;
    for (const block of blocks) {
      const rect = block.node.getBoundingClientRect();
      const distance = Math.abs(rect.top - paneTop);
      if (distance < bestDistance) { bestDistance = distance; best = block; }
    }
    return blockToLine(blocks, best?.id, 0);
  };
  const onSourceScroll = () => {
    if (destroyed) return;
    if (guard.isSuppressed()) { guard.recordEcho('source'); return; }
    const line = sourceLineAtCenter();
    scrollPreviewToLine(line);
    guard.suppress();
    anchored += 1;
  };
  const onPreviewScroll = () => {
    if (destroyed) return;
    if (guard.isSuppressed()) { guard.recordEcho('preview'); return; }
    const line = previewLineAtTop();
    scrollSourceToLine(line);
    guard.suppress();
    anchored += 1;
  };
  sourcePane.addEventListener('scroll', onSourceScroll, { passive: true });
  previewPane.addEventListener('scroll', onPreviewScroll, { passive: true });
  const reanchor = () => {
    if (destroyed) return;
    if (guard.isSuppressed()) { guard.suppress(); return; }
    const line = previewLineAtTop();
    scrollSourceToLine(line);
    guard.suppress();
    article.dataset.syncReanchored = String((Number(article.dataset.syncReanchored) || 0) + 1);
  };
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (!guard.isSuppressed()) requestAnimationFrame(reanchor); }) : null;
  observer?.observe(previewPane);
  observer?.observe(article);
  return {
    blocks,
    syncFromLine: scrollPreviewToLine,
    syncFromPreview: onPreviewScroll,
    get echoed() { return guard.echoed; },
    get anchored() { return anchored; },
    destroy() {
      destroyed = true;
      sourcePane.removeEventListener('scroll', onSourceScroll);
      previewPane.removeEventListener('scroll', onPreviewScroll);
      observer?.disconnect();
    },
  };
}
