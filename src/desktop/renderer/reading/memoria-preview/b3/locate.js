/**
 * 证据定位（FilePage 内部消费）：location/excerpt → 目标行 → 现有 smooth 动画 → 1.6s 临时高亮。
 * 只复用 split-sync/split-scroll 的既有能力，不引入新滚动算法。
 */
import { normalizeEvidenceLocation } from '../../../shell/decisions/evidence-location.js';
import { resolveEvidenceTarget, resolveEvidenceBindingTarget } from '../../../contracts/decision/evidence-locate/evidence-resolve.js';
import { readBlockRanges } from '../split-sync.js';

export const HIGHLIGHT_MS = 1600;
const HIGHLIGHT_ATTR = 'data-evidence-located';

/** 目标行：blockId 优先（sourceMap block 的 data-src-start-line），否则 startLine；都没有返回 null。 */
export function resolveLocateLine(article, location) {
  const normalized = normalizeEvidenceLocation(location);
  if (!normalized) return null;
  if (normalized.blockId) {
    const node = article?.querySelector?.(`[data-chorus-block-id="${normalized.blockId}"]`);
    const fromBlock = Number(node?.getAttribute('data-src-start-line'));
    if (Number.isFinite(fromBlock) && fromBlock > 0) return fromBlock;
  }
  return normalized.startLine ?? null;
}

/** 行号 → 包含它的 preview block（用于 preview 模式滚到 block 顶部并高亮）。 */
export function blockForLine(blocks, line) {
  if (!Array.isArray(blocks) || !Number.isFinite(line)) return null;
  return blocks.find((block) => line >= block.start && line <= block.end) ?? null;
}

/** 持久高亮：加 `data-evidence-located`，保持到下一次定位或显式清除；返回清理函数。 */
export function markLocated(nodes) {
  const marked = nodes.filter((node) => node?.setAttribute);
  if (marked.length === 0) return () => undefined;
  for (const node of marked) node.setAttribute(HIGHLIGHT_ATTR, 'true');
  return () => {
    for (const node of marked) node.removeAttribute?.(HIGHLIGHT_ATTR);
    // 窗口化 preview 会重建 block 节点（克隆属性），按选择器兜底清除旧高亮。
    if (typeof document !== 'undefined') for (const node of document.querySelectorAll(`[${HIGHLIGHT_ATTR}="true"]`)) node.removeAttribute?.(HIGHLIGHT_ATTR);
  };
}

/** preview 模式实际滚动容器是 `[data-testid="file-view"]`（read-body 只承载布局）；回退到 read-body。 */
function previewScroller(article, previewPane) {
  return previewPane?.closest?.('[data-testid="file-view"]') ?? article?.closest?.('[data-file-reader-body]') ?? null;
}

/** preview 模式：平滑滚到目标 block 顶部（等价 TOC heading 的 smooth 行为）。 */
function smoothPreviewBlock({ article, previewPane, block }) {
  const scroller = previewScroller(article, previewPane);
  if (!scroller || !block?.node) return false;
  const delta = block.node.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
  const target = Math.max(0, scroller.scrollTop + delta - 8);
  const reduced = typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
  article.dataset.evidenceLocateMode = 'preview';
  if (reduced || typeof scroller.scrollTo !== 'function') {
    scroller.scrollTop = target;
    article.dataset.smoothState = 'done';
    article.dataset.smoothReduced = String(Boolean(reduced));
    return true;
  }
  article.dataset.smoothState = 'running';
  article.dataset.smoothReduced = 'false';
  scroller.scrollTo({ top: target, behavior: 'smooth' });
  setTimeout(() => { if (article?.dataset) article.dataset.smoothState = 'done'; }, 420);
  return true;
}

/** source 模式：按实际 rect 平滑滚到源码行（不假设固定行高）。 */
function smoothSourceLine({ article, sourcePane, line }) {
  const node = sourcePane?.querySelector?.(`[data-src-line="${line}"]`);
  if (!sourcePane || !node) return false;
  const delta = node.getBoundingClientRect().top - sourcePane.getBoundingClientRect().top;
  const target = Math.max(0, sourcePane.scrollTop + delta - 8);
  if (article?.dataset) article.dataset.evidenceLocateMode = 'source';
  if (typeof sourcePane.scrollTo === 'function') sourcePane.scrollTo({ top: target, behavior: 'smooth' });
  else sourcePane.scrollTop = target;
  return true;
}

function resetToTop({ article, previewPane, sourcePane }) {
  const scroller = previewScroller(article, previewPane);
  if (scroller) scroller.scrollTop = 0;
  if (previewPane) previewPane.scrollTop = 0;
  if (sourcePane) sourcePane.scrollTop = 0;
}

/**
 * 执行一次定位。目标行 / 来源 / 文案由单一 resolver 决定；本函数只负责采集 DOM 上下文并驱动滚动 / 高亮。
 * 返回形状保持 `{ located, line, mode, message, tone }`，额外携带 resolver 给出的来源标记。
 */
export function locateInViews({ article, previewPane, sourcePane, mode, splitController, location = null, excerpt = '', section = '', label = '', content = '', binding = null, blockLines = null, status = () => undefined }) {
  const derivedBlockLines = blockLines ?? Object.fromEntries(
    Array.from(article?.querySelectorAll?.('[data-chorus-block-id]') ?? [])
      .map((node) => [node.getAttribute('data-chorus-block-id'), Number(node.getAttribute('data-src-start-line'))])
      .filter(([id, lineNo]) => Boolean(id) && Number.isFinite(lineNo) && lineNo > 0),
  );
  const bindingResult = binding ? resolveEvidenceBindingTarget(binding, content, { blockLines: derivedBlockLines }) : null;
  const effectiveLocation = bindingResult?.location ?? location;
  const normalized = normalizeEvidenceLocation(effectiveLocation);
  const initialLine = normalized ? resolveLocateLine(article, normalized) : null;
  const decision = resolveEvidenceTarget({ content, location: effectiveLocation, initialLine, excerpt, section, label, bindingResult });

  if (decision.status !== 'located') {
    resetToTop({ article, previewPane, sourcePane });
    if (article?.dataset) article.dataset.evidenceLocateMode = 'none';
    return {
      located: false, line: decision.line, mode, message: decision.message, tone: decision.tone,
      ...(decision.bindingStatus ? { binding: decision.bindingStatus } : {}),
      source: decision.source,
    };
  }

  const line = decision.line;
  const blocks = readBlockRanges(article);
  const block = blockForLine(blocks, line);
  const finish = (clear) => {
    if (article?.dataset) article.dataset.evidenceLocatedLine = String(line);
    if (decision.flags.reported) status(decision.message, 'success');
    return {
      located: true, line, mode, clear, message: decision.message, tone: decision.tone, source: decision.source,
      ...(decision.flags.binding ? { binding: true, rebound: decision.flags.rebound } : {}),
      ...(decision.flags.section ? { section: true } : decision.flags.excerpt ? { excerpt: true } : decision.flags.heading ? { heading: true } : decision.flags.token ? { token: true } : {}),
    };
  };
  // 平滑滚动期间窗口化 preview 会重建 block 节点：动画结束后按当前 DOM 重新取节点再标记，否则标记会落在被替换的旧节点上。
  const currentBlockNode = () => blockForLine(readBlockRanges(article), line)?.node ?? null;
  const locateNodes = () => [currentBlockNode(), sourcePane?.querySelector?.(`[data-src-line="${line}"]`)];
  const markAfter = (delayMs) => (delayMs > 0 ? setTimeout(() => markLocated(locateNodes()), delayMs) : markLocated(locateNodes()));
  if (mode === 'split' && splitController) {
    const result = splitController.smoothToLine(line);
    if (result) return finish(markAfter(Number(result.durationMs ?? 0) + 120));
  }
  if (mode === 'source' && smoothSourceLine({ article, sourcePane, line })) return finish(markAfter(0));
  if (block && smoothPreviewBlock({ article, previewPane, block })) return finish(markAfter(560));
  resetToTop({ article, previewPane, sourcePane });
  return { located: false, line, mode, message: `未找到第 ${line} 行对应的内容；已打开文件顶部。`, tone: 'warn', source: decision.source };
}

/** FilePage 定位入口：未 ready（vendor 增强中）时排队，ready 后由 flush 执行，不要求用户再点一次。 */
export function createLocateController({ getContext, onLocated = () => undefined, status = () => undefined }) {
  let pending = null;
  let clearActiveHighlight = () => undefined;
  const build = (request) => ({ ...getContext(), location: request?.location ?? null, excerpt: request?.excerpt ?? '', section: request?.section ?? '', label: request?.label ?? '', binding: request?.binding ?? null, blockLines: request?.blockLines ?? null });
  const execute = (options) => {
    clearActiveHighlight();
    const result = locateInViews({ ...options, status });
    clearActiveHighlight = typeof result?.clear === 'function' ? result.clear : () => undefined;
    return result;
  };
  const locateByReference = (request) => {
    const options = build(request);
    if (!options.enhanced) { pending = options; status('文件仍在渲染，定位将在完成后执行…', 'neutral'); return { located: false, pending: true }; }
    return execute(options);
  };
  return {
    locateByReference,
    locateEvidence: locateByReference,
    clearHighlight() { clearActiveHighlight(); clearActiveHighlight = () => undefined; },
    flush() {
      if (!pending) return null;
      const options = { ...pending, ...getContext() };
      pending = null;
      const result = execute(options);
      onLocated(result);
      return result;
    },
    get pending() { return Boolean(pending); },
  };
}