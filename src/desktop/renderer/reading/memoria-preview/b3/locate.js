/**
 * 证据定位（FilePage 内部消费）：location/excerpt → 目标行 → 现有 smooth 动画 → 1.6s 临时高亮。
 * 只复用 split-sync/split-scroll 的既有能力，不引入新滚动算法。
 */
import { lineBadge, normalizeEvidenceLocation } from '../../../shell/decisions/evidence-location.js';
import { findExcerptMatches, excerptLocateMessage, findSectionHeading, sectionLocateMessage, findTokenLine, tokenLocateMessage, findHeadingLine, headingLocateMessage } from '../../../shell/decisions/evidence-intent.js';
import { resolveEvidenceRef } from '../../../shell/decisions/evidence-binding.js';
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

/** 临时高亮：加 `data-evidence-located`，1.6s 后移除；返回清理函数。 */
export function markLocated(nodes) {
  const marked = nodes.filter((node) => node?.setAttribute);
  if (marked.length === 0) return () => undefined;
  for (const node of marked) node.setAttribute(HIGHLIGHT_ATTR, 'true');
  let timer = null;
  const clear = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    for (const node of marked) node.removeAttribute?.(HIGHLIGHT_ATTR);
    // 窗口化 preview 会在平滑滚动中重建 block 节点（克隆属性），按选择器兜底清除，避免高亮残留。
    if (typeof document !== 'undefined') for (const node of document.querySelectorAll(`[${HIGHLIGHT_ATTR}="true"]`)) node.removeAttribute?.(HIGHLIGHT_ATTR);
  };
  timer = setTimeout(clear, HIGHLIGHT_MS);
  if (typeof timer?.unref === 'function') timer.unref();
  return clear;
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
 * 执行一次定位。返回 `{ located, line, mode, message, tone }`：
 * - 无锚点且无匹配摘录 → 顶部 + 可读提示；
 * - 行号越界/块不存在 → 不 clamp，明确提示（不伪造定位）；
 * - 唯一摘录匹配 → 同样走行定位管线；
 * - location 缺失且摘录无唯一匹配 → 按 label 章节号找同名标题，命中即按标题行走同一管线；
 * - 章节也无/多匹配 → 用 label+excerpt 的通用 token 找唯一高分行；
 * - 每一级无/多匹配都给可见提示，不伪造、不 clamp；成功 → 临时高亮 1.6s。
 */
export function locateInViews({ article, previewPane, sourcePane, mode, splitController, location = null, excerpt = '', section = '', label = '', content = '', binding = null, blockLines = null, status = () => undefined }) {
  const sourceLines = typeof content === 'string' && content !== '' ? content.split('\n') : [];
  const derivedBlockLines = blockLines ?? Object.fromEntries(
    Array.from(article?.querySelectorAll?.('[data-chorus-block-id]') ?? [])
      .map((node) => [node.getAttribute('data-chorus-block-id'), Number(node.getAttribute('data-src-start-line'))])
      .filter(([id, lineNo]) => Boolean(id) && Number.isFinite(lineNo) && lineNo > 0),
  );
  const bindingResult = binding ? resolveEvidenceRef(binding, content, { blockLines: derivedBlockLines }) : null;
  const bindingFailed = Boolean(bindingResult && ['stale', 'unbound'].includes(bindingResult.status));
  if (bindingFailed) {
    resetToTop({ article, previewPane, sourcePane });
    if (article?.dataset) article.dataset.evidenceLocateMode = 'none';
    return { located: false, line: null, mode, message: bindingResult.message, tone: 'warn', binding: bindingResult.status };
  }
  const effectiveLocation = bindingResult?.location ?? location;
  const normalized = normalizeEvidenceLocation(effectiveLocation);
  let line = normalized ? resolveLocateLine(article, normalized) : null;
  let bindingNote = bindingResult?.status === 'rebound' ? { located: true, message: bindingResult.message } : null;
  if (!bindingNote && line !== null && bindingResult?.status === 'exact' && bindingResult.message) bindingNote = { located: false, message: bindingResult.message };
  let excerptNote = null;
  let sectionNote = null;
  let sectionAttempted = false;
  let headingNote = null;
  let tokenNote = null;
  if (line === null && typeof excerpt === 'string' && excerpt.trim() !== '') {
    const matches = findExcerptMatches(content, excerpt);
    const note = excerptLocateMessage(matches);
    excerptNote = note;
    if (note.located) line = matches.startLine;
  }
  // 章节兜底：只在 location 缺失且 excerpt 未唯一定位时才尝试；显式行号/唯一摘录的优先级不变。
  if (line === null && typeof section === 'string' && section.trim() !== '') {
    sectionAttempted = true;
    const matches = findSectionHeading(content, section);
    const note = sectionLocateMessage(matches);
    sectionNote = note;
    if (note.located) line = matches.startLine;
  }
  // 标题级 label 兜底：处理 options P2 / protocols P7 这类只有标题能识别的旧证据。
  if (line === null && !sectionAttempted && typeof content === 'string' && content !== '') {
    const matches = findHeadingLine(content, label);
    const note = headingLocateMessage(matches);
    headingNote = note;
    if (note.located) line = matches.startLine;
  }
  // 通用 token 兜底：只对没有显式章节号的旧证据生效。
  // 若证据明确写了 §x.y 但该章节未唯一命中，不能用其他 token 把它救到另一个位置——那是假定位。
  if (line === null && !sectionAttempted && typeof content === 'string' && content !== '') {
    const matches = findTokenLine(content, label, excerpt);
    const note = tokenLocateMessage(matches);
    tokenNote = note;
    if (note.located) line = matches.startLine;
  }
  if (line === null) {
    resetToTop({ article, previewPane, sourcePane });
    if (article?.dataset) article.dataset.evidenceLocateMode = 'none';
    const note = bindingNote?.message ? bindingNote : sectionNote?.message ? sectionNote : tokenNote?.message ? tokenNote : headingNote?.message ? headingNote : excerptNote;
    return { located: false, line: null, mode, message: note?.message ?? '该证据没有行号锚点；已打开文件顶部。', tone: note?.tone ?? 'neutral' };
  }
  // 源码行渲染在 sourcePane（article 只有 preview block）；用源码文本行数判定越界，绝不 clamp。
  const totalLines = Array.isArray(sourceLines) ? sourceLines.length : 0;
  if (totalLines > 0 && line > totalLines) {
    resetToTop({ article, previewPane, sourcePane });
    return { located: false, line, mode, message: `未找到第 ${line} 行（文件可能已变化，共 ${totalLines} 行）；未做定位。`, tone: 'warn' };
  }
  const blocks = readBlockRanges(article);
  const block = blockForLine(blocks, line);
  const finish = (clear) => {
    if (article?.dataset) article.dataset.evidenceLocatedLine = String(line);
    // 兜底命中的专用文案已含精确行号，必须优先于通用「已定位到第 N 行」，
    // 且返回值就是上层 apply 写入状态行的唯一文案，避免被通用文案二次覆盖。
    // 章节兜底优先于摘录：摘录无匹配时其文案是失败提示，不能盖掉成功的章节定位。
    const note = bindingNote?.located ? bindingNote : sectionNote?.located ? sectionNote : excerptNote?.located ? excerptNote : headingNote?.located ? headingNote : tokenNote?.located ? tokenNote : null;
    const message = note ? note.message : `已定位到第 ${line} 行${lineBadge(normalized) ? ` · ${lineBadge(normalized)}` : ''}`;
    if (note?.located) status(message, 'success');
    return {
      located: true, line, mode, clear, message, tone: 'ok',
      ...(bindingNote?.located ? { binding: true, rebound: bindingResult?.status === 'rebound' } : {}),
      ...(sectionNote?.located ? { section: true } : excerptNote?.located ? { excerpt: true } : headingNote?.located ? { heading: true } : tokenNote?.located ? { token: true } : {}),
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
  return { located: false, line, mode, message: `未找到第 ${line} 行对应的内容；已打开文件顶部。`, tone: 'warn' };
}

/** FilePage 定位入口：未 ready（vendor 增强中）时排队，ready 后由 flush 执行，不要求用户再点一次。 */
export function createLocateController({ getContext, onLocated = () => undefined, status = () => undefined }) {
  let pending = null;
  const build = (request) => ({ ...getContext(), location: request?.location ?? null, excerpt: request?.excerpt ?? '', section: request?.section ?? '', label: request?.label ?? '', binding: request?.binding ?? null, blockLines: request?.blockLines ?? null });
  return {
    locateEvidence(request) {
      const options = build(request);
      if (!options.enhanced) { pending = options; status('文件仍在渲染，定位将在完成后执行…', 'neutral'); return { located: false, pending: true }; }
      return locateInViews({ ...options, status });
    },
    flush() {
      if (!pending) return null;
      const options = { ...pending, ...getContext() };
      pending = null;
      const result = locateInViews({ ...options, status });
      onLocated(result);
      return result;
    },
    get pending() { return Boolean(pending); },
  };
}