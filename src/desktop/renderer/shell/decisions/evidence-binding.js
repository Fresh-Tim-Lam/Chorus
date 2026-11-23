/**
 * D-137：证据引用绑定生命周期（纯函数）。
 * binding 是 additive 元数据；旧证据无 binding 时返回 legacy，调用方继续走原兼容链。
 */
import { normalizeEvidencePath } from './evidence-path.js';
import { normalizeEvidenceLocation } from './evidence-location.js';
import { normalizeExcerptText, findExcerptMatches, findSectionHeading } from './evidence-intent.js';

const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];
const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;
const hex = (value) => value.toString(16).padStart(8, '0');

/** 同步 SHA-256；浏览器与 Node 共用，避免绑定解析变成异步管线。 */
export function sha256HexSync(text) {
  const bytes = new TextEncoder().encode(String(text ?? ''));
  const bitLen = bytes.length * 8;
  const padded = new Uint8Array((((bytes.length + 9) >> 6) + 1) << 6);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(padded.length - 4, bitLen >>> 0, false);
  const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Uint32Array(64);
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + hh) >>> 0;
  }
  return h.map(hex).join('');
}

const hasBinding = (ref) => Boolean(ref && typeof ref === 'object' && ref.binding && typeof ref.binding === 'object');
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

function reboundResult(ref, status, location, message, fromLine, toLine) {
  return { status, location, fromLine, toLine, message, ref };
}

/** 解析绑定：exact / rebound / stale / unbound / legacy；不猜、不 clamp。 */
export function resolveEvidenceRef(ref, content = '', { blockLines = null } = {}) {
  if (!hasBinding(ref)) {
    return { status: 'legacy', location: normalizeEvidenceLocation(ref?.location), fromLine: null, toLine: null, message: '旧证据无绑定，走兼容定位链。' };
  }
  const binding = ref.binding;
  const fileSha256 = sha256HexSync(content);
  const fromLine = binding.location?.startLine ?? null;
  if (binding.fileSha256 === fileSha256) {
    // D-138 overlay 会写入持久 rebound 元数据；即使文件已稳定，也保留“已重绑”可见提示。
    if (binding.status === 'rebound') {
      const message = binding.message ?? `证据已重绑到第 ${binding.toLine ?? fromLine ?? '?'} 行（原第 ${binding.fromLine ?? '?'} 行）。`;
      return reboundResult(ref, 'rebound', normalizeEvidenceLocation(binding.location), message, binding.fromLine ?? fromLine, binding.toLine ?? fromLine);
    }
    return reboundResult(ref, 'exact', normalizeEvidenceLocation(binding.location), '证据文件未变化。', fromLine, fromLine);
  }
  if (ref.excerptHash && ref.excerptHash !== excerptHash(ref.excerpt)) {
    return reboundResult(ref, 'stale', null, '证据摘录哈希不匹配；已打开文件顶部，请人工核对。', fromLine, null);
  }
  // 显式章节是硬约束：章节消失后不能用摘录/标题救回（D-132）。
  if (ref.section && findSectionHeading(content, ref.section).count !== 1) {
    return reboundResult(ref, 'stale', null, `章节 §${ref.section} 未唯一命中；已打开文件顶部，请人工核对。`, fromLine, null);
  }
  const blockId = binding.location?.blockId;
  if (blockId && blockLines && Number.isFinite(blockLines[blockId]) && blockLines[blockId] > 0) {
    const toLine = blockLines[blockId];
    return reboundResult(ref, 'rebound', { ...binding.location, startLine: toLine, endLine: toLine }, `证据已重绑到第 ${toLine} 行（原第 ${fromLine ?? '?'} 行）。`, fromLine, toLine);
  }
  const matches = findExcerptMatches(content, ref.excerpt);
  if (matches.count === 1) {
    const location = { ...binding.location, startLine: matches.startLine, endLine: matches.endLine };
    return reboundResult(ref, 'rebound', location, `证据已重绑到第 ${matches.startLine} 行（原第 ${fromLine ?? '?'} 行）。`, fromLine, matches.startLine);
  }
  if (matches.count > 1) {
    return reboundResult(ref, 'stale', null, `证据摘录在文件中出现 ${matches.count} 次，无法重绑；已打开文件顶部。`, fromLine, null);
  }
  return reboundResult(ref, 'unbound', null, '文件中未找到证据内容，无法定位；已打开文件顶部。', fromLine, null);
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
