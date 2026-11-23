/**
 * D-137：证据引用绑定生命周期（纯函数）。
 * binding 是 additive 元数据；旧证据无 binding 时返回 legacy，调用方继续走原兼容链。
 * 目标行与提示由单一 resolver 决定，本文件只负责创建 / 重绑 / 解绑 / 批量校验。
 */
import { normalizeEvidencePath } from './evidence-path.js';
import { normalizeEvidenceLocation } from './evidence-location.js';
import { normalizeExcerptText } from './evidence-intent.js';
import { sha256HexSync } from '../../../../contracts/decision/evidence-locate/evidence-primitives.ts';
import { resolveEvidenceBindingTarget } from '../../../../contracts/decision/evidence-locate/evidence-resolve.ts';

export { sha256HexSync } from '../../../../contracts/decision/evidence-locate/evidence-primitives.ts';

const excerptHash = (excerpt) => sha256HexSync(normalizeExcerptText(excerpt));

/** 创建绑定：path⇒location 仍受 D-114 约束；裸 path 或无内容无法创建。 */
export function createEvidenceRef({ path = '', location = null, excerpt = '', content = '', label = '', section = '' } = {}) {
  const cleanPath = normalizeEvidencePath(path);
  const cleanLocation = normalizeEvidenceLocation(location);
  if (!cleanPath || !cleanLocation || typeof content !== 'string') return null;
  const cleanExcerpt = normalizeExcerptText(excerpt);
  return {
    path: cleanPath,
    label: typeof label === 'string' ? label : '',
    excerpt: cleanExcerpt,
    section: typeof section === 'string' ? section : '',
    location: cleanLocation,
    binding: {
      path: cleanPath,
      location: cleanLocation,
      fileSha256: sha256HexSync(content),
      excerptHash: cleanExcerpt ? excerptHash(cleanExcerpt) : '',
    },
  };
}

/** 解析绑定：exact / rebound / stale / unbound / legacy；不猜、不 clamp。 */
export function resolveEvidenceRef(ref, content = '', options = {}) {
  return resolveEvidenceBindingTarget(ref, content, options);
}

/** 重绑只产出新 ref + drift；调用方负责 append-only 落盘，不改旧记录。 */
export function rebindEvidenceRef(ref, content = '', options = {}) {
  const resolved = resolveEvidenceRef(ref, content, options);
  if (resolved.status !== 'rebound') return { ref, drift: null, status: resolved.status, message: resolved.message };
  const next = {
    ...ref,
    location: resolved.location,
    binding: { ...ref.binding, location: resolved.location, fileSha256: sha256HexSync(content) },
  };
  return {
    ref: next,
    drift: { path: ref.path, fromLine: resolved.fromLine, toLine: resolved.toLine, fileSha256: next.binding.fileSha256, at: options.at ?? 0, reason: 'rebound' },
    status: 'rebound',
    message: resolved.message,
  };
}

/** 解绑同样只产出记录，不改旧 ref。 */
export function unbindEvidenceRef(ref, reason = 'unbound', options = {}) {
  return {
    ...ref,
    unbound: true,
    unboundReason: reason,
    unboundAt: options.at ?? 0,
    binding: ref?.binding ? { ...ref.binding, unbound: true, unboundReason: reason } : ref?.binding,
  };
}

export function verifyEvidenceRefs(refs, files = {}) {
  return (Array.isArray(refs) ? refs : []).map((ref) => {
    const resolved = resolveEvidenceRef(ref, typeof files[ref?.path] === 'string' ? files[ref.path] : '');
    return { path: ref?.path ?? '', status: resolved.status, message: resolved.message, fromLine: resolved.fromLine, toLine: resolved.toLine };
  });
}

/** 从证据按钮 DOM 还原完整 ref；坏 JSON 返回 null，调用方继续走兼容链。 */
export function evidenceRefFromAnchor(anchor) {
  if (!anchor || typeof anchor.getAttribute !== 'function') return null;
  try {
    const raw = anchor.getAttribute('data-decision-evidence-binding');
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      path: anchor.getAttribute('data-decision-evidence-path') ?? '',
      excerpt: anchor.getAttribute('data-decision-evidence-excerpt') ?? '',
      label: anchor.getAttribute('data-decision-evidence-label') ?? '',
      location: parsed.location ?? null,
      binding: parsed,
    };
  } catch {
    return null;
  }
}
