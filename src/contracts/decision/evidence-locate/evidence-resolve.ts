// @ts-nocheck -- 由 renderer JS 等价迁移而来，保持原 JS 的宽松索引语义；行为由单测与负控锁定。
/**
 * 证据定位的单一决策层（纯函数，无 DOM）：集中选择目标行、来源、提示与状态。
 * view 策略服务 FilePage locate；binding 策略服务证据绑定生命周期。
 * 不新增语义：location 优先，显式章节失败后禁止 heading/token 救回。
 */
import { lineBadge, normalizeEvidenceLocation } from './evidence-anchor.js';
import {
  normalizeExcerptText,
  findExcerptMatches, excerptLocateMessage,
  findSectionHeading, sectionLocateMessage,
  findTokenLine, tokenLocateMessage,
  findHeadingLine, headingLocateMessage,
  sha256HexSync, excerptHash,
} from './evidence-primitives.js';

type Note = { located: boolean; tone: string; message: string } | null;

export interface EvidenceResolution {
  status: 'located' | 'missing' | 'out-of-range';
  located: boolean;
  line: number | null;
  source: string;
  message: string;
  tone: string;
  bindingStatus?: string | null;
  totalLines: number;
  normalizedLocation: ReturnType<typeof normalizeEvidenceLocation>;
  flags: {
    binding: boolean; rebound: boolean; section: boolean; excerpt: boolean;
    heading: boolean; token: boolean; reported: boolean;
  };
}

/** view 策略：FilePage 的目标行决策；initialLine 由调用方从 DOM/blockId 解析。 */
export function resolveEvidenceTarget({
  content = '', location = null, initialLine = null, excerpt = '', section = '', label = '', bindingResult = null,
}: {
  content?: unknown; location?: unknown; initialLine?: number | null; excerpt?: unknown;
  section?: unknown; label?: unknown; bindingResult?: any;
} = {}): EvidenceResolution {
  const totalLines = typeof content === 'string' && content !== '' ? content.split('\n').length : 0;
  const normalizedLocation = normalizeEvidenceLocation(location);
  const bindingStatus = bindingResult?.status ?? null;
  const maybeLine = initialLine as number | null;
  let line = typeof maybeLine === 'number' && Number.isFinite(maybeLine) ? maybeLine : null;

  if (bindingStatus === 'stale' || bindingStatus === 'unbound') {
    return {
      status: 'missing', located: false, line: null, source: bindingStatus,
      message: bindingResult.message, tone: 'warn', bindingStatus, totalLines,
      normalizedLocation, flags: { binding: true, rebound: false, section: false, excerpt: false, heading: false, token: false, reported: false },
    };
  }

  const bindingNote: Note = bindingStatus === 'rebound'
    ? { located: true, tone: 'ok', message: bindingResult.message }
    : bindingStatus === 'exact' && bindingResult.message
      ? { located: false, tone: 'neutral', message: bindingResult.message }
      : null;

  let excerptNote: Note = null;
  let sectionNote: Note = null;
  let sectionAttempted = false;
  let headingNote: Note = null;
  let tokenNote: Note = null;
  if (line === null && typeof excerpt === 'string' && excerpt.trim() !== '') {
    const matches = findExcerptMatches(content, excerpt);
    const note = excerptLocateMessage(matches);
    excerptNote = note;
    if (note.located) line = matches.startLine;
  }
  if (line === null && typeof section === 'string' && section.trim() !== '') {
    sectionAttempted = true;
    const matches = findSectionHeading(content, section);
    const note = sectionLocateMessage(matches);
    sectionNote = note;
    if (note.located) line = matches.startLine;
  }
  if (line === null && !sectionAttempted && typeof content === 'string' && content !== '') {
    const matches = findHeadingLine(content, label);
    const note = headingLocateMessage(matches);
    headingNote = note;
    if (note.located) line = matches.startLine;
  }
  if (line === null && !sectionAttempted && typeof content === 'string' && content !== '') {
    const matches = findTokenLine(content, label, excerpt);
    const note = tokenLocateMessage(matches);
    tokenNote = note;
    if (note.located) line = matches.startLine;
  }

  const successNote = bindingNote?.located ? bindingNote : sectionNote?.located ? sectionNote : excerptNote?.located ? excerptNote : headingNote?.located ? headingNote : tokenNote?.located ? tokenNote : null;
  const flags = {
    binding: Boolean(bindingNote?.located),
    rebound: bindingStatus === 'rebound',
    section: Boolean(sectionNote?.located),
    excerpt: Boolean(excerptNote?.located),
    heading: Boolean(headingNote?.located),
    token: Boolean(tokenNote?.located),
    reported: Boolean(successNote?.located),
  };

  if (line === null) {
    const note = bindingNote?.message ? bindingNote : sectionNote?.message ? sectionNote : tokenNote?.message ? tokenNote : headingNote?.message ? headingNote : excerptNote;
    const source = bindingNote?.message ? 'binding' : sectionNote?.message ? 'section' : tokenNote?.message ? 'token' : headingNote?.message ? 'heading' : excerptNote?.message ? 'excerpt' : 'unbound';
    return {
      status: 'missing', located: false, line: null, source,
      message: note?.message ?? '该证据没有行号锚点；已打开文件顶部。',
      tone: note?.tone ?? 'neutral', bindingStatus, totalLines, normalizedLocation, flags,
    };
  }

  if (totalLines > 0 && line > totalLines) {
    return {
      status: 'out-of-range', located: false, line, source: 'location',
      message: `未找到第 ${line} 行（文件可能已变化，共 ${totalLines} 行）；未做定位。`,
      tone: 'warn', bindingStatus, totalLines, normalizedLocation, flags,
    };
  }

  const source = bindingNote?.located ? 'binding' : sectionNote?.located ? 'section' : excerptNote?.located ? 'excerpt' : headingNote?.located ? 'heading' : tokenNote?.located ? 'token' : 'location';
  const badge = lineBadge(normalizedLocation);
  const message = successNote ? successNote.message : `已定位到第 ${line} 行${badge ? ` · ${badge}` : ''}`;
  return { status: 'located', located: true, line, source, message, tone: 'ok', bindingStatus, totalLines, normalizedLocation, flags };
}

/** binding 策略：保持 sha→section硬约束→blockId→excerpt 的原有优先级。 */
function lineExcerptMatches(content: string, excerpt: unknown) {
  const normalized = String(excerpt ?? '').trim();
  if (!normalized) return { count: 0, startLine: null, endLine: null };
  const lines = content.split('\n');
  const hits = lines.flatMap((line, index) => (line.includes(normalized) ? [index + 1] : []));
  if (hits.length !== 1) return { count: hits.length, startLine: null, endLine: null };
  return { count: 1, startLine: hits[0] ?? null, endLine: hits[0] ?? null };
}

export function resolveEvidenceBindingTarget(ref: any, content = '', { blockLines = null, excerptMatcher = 'normalized' }: { blockLines?: Record<string, number> | null; excerptMatcher?: 'normalized' | 'line' } = {}) {
  const hasBinding = Boolean(ref && typeof ref === 'object' && ref.binding && typeof ref.binding === 'object');
  if (!hasBinding) {
    return {
      status: 'legacy', source: 'legacy', location: normalizeEvidenceLocation(ref?.location),
      fromLine: null, toLine: null, message: '旧证据无绑定，走兼容定位链。', ref,
    };
  }
  const binding = ref.binding;
  const fileSha = sha256HexSync(content);
  const fromLine = binding.location?.startLine ?? null;
  const result = (status: string, location: any, message: string, toLine: number | null = fromLine) => ({
    status, source: status === 'exact' || status === 'rebound' ? 'binding' : status,
    location, fromLine, toLine, message, ref,
  });
  if (binding.fileSha256 === fileSha) {
    if (binding.status === 'rebound') {
      const message = binding.message ?? `证据已重绑到第 ${binding.toLine ?? fromLine ?? '?'} 行（原第 ${binding.fromLine ?? '?'} 行）。`;
      return result('rebound', normalizeEvidenceLocation(binding.location), message, binding.toLine ?? fromLine);
    }
    return result('exact', normalizeEvidenceLocation(binding.location), '证据文件未变化。');
  }
  if (ref.excerptHash && ref.excerptHash !== excerptHash(ref.excerpt)) {
    return result('stale', null, '证据摘录哈希不匹配；已打开文件顶部，请人工核对。', null);
  }
  if (ref.section && findSectionHeading(content, ref.section).count !== 1) {
    return result('stale', null, `章节 §${ref.section} 未唯一命中；已打开文件顶部，请人工核对。`, null);
  }
  const blockId = binding.location?.blockId as string | undefined;
  const blockLine = blockId && blockLines ? blockLines[blockId] : undefined;
  if (blockId && typeof blockLine === 'number' && Number.isFinite(blockLine) && blockLine > 0) {
    return result('rebound', { ...binding.location, startLine: blockLine, endLine: blockLine }, `证据已重绑到第 ${blockLine} 行（原第 ${fromLine ?? '?'} 行）。`, blockLine);
  }
  const matches = excerptMatcher === 'line' ? lineExcerptMatches(content, ref.excerpt) : findExcerptMatches(content, ref.excerpt);
  if (matches.count === 1) {
    return result('rebound', { ...binding.location, startLine: matches.startLine, endLine: matches.endLine }, `证据已重绑到第 ${matches.startLine} 行（原第 ${fromLine ?? '?'} 行）。`, matches.startLine);
  }
  if (matches.count > 1) {
    return result('stale', null, `证据摘录在文件中出现 ${matches.count} 次，无法重绑；已打开文件顶部。`, null);
  }
  return result('unbound', null, '文件中未找到证据内容，无法定位；已打开文件顶部。', null);
}
