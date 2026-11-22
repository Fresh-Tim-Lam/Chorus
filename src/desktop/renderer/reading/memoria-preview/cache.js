/**
 * EXP-002 B2 预览缓存：按内容哈希复用已排版 HTML（LRU，≤12 条且总字节自适应）。
 * 只在 memoria-vendor flag 时由 FilePage 使用；key 只含长度/哈希，不缓存源码或敏感内容。
 * 大文档会按总 UTF-16 估算压低缓存条数，避免 P3 常驻 heap 被缓存撑高。
 */
const MAX_ENTRIES = 12;
const MIN_ENTRIES = 2;
const MAX_TOTAL_BYTES = 2_000_000;
const MAX_ENTRY_BYTES = 256_000;
const entries = new Map();
const stats = { hits: 0, misses: 0, evictions: 0, sets: 0, skips: 0, bytes: 0 };
let totalBytes = 0;

export function contentHash(value) {
  let hash = 5381;
  const text = String(value ?? '');
  for (let index = 0; index < text.length; index += 1) hash = ((hash << 5) + hash + text.charCodeAt(index)) >>> 0;
  return hash.toString(36);
}

export function cacheKey(path, content) {
  return `${path}:${String(content ?? '').length}:${contentHash(content)}`;
}

function entryBytes(value) {
  return String(value ?? '').length * 2;
}

export function getCachedPreview(key) {
  if (!entries.has(key)) { stats.misses += 1; return null; }
  const value = entries.get(key);
  entries.delete(key);
  entries.set(key, value);
  stats.hits += 1;
  return value;
}

export function setCachedPreview(key, value) {
  if (!value) return;
  const bytes = entryBytes(value);
  if (bytes > MAX_ENTRY_BYTES) {
    if (entries.has(key)) {
      totalBytes -= entryBytes(entries.get(key));
      entries.delete(key);
    }
    stats.skips += 1;
    stats.bytes = totalBytes;
    return;
  }
  if (entries.has(key)) {
    totalBytes -= entryBytes(entries.get(key));
    entries.delete(key);
  }
  entries.set(key, value);
  totalBytes += bytes;
  stats.sets += 1;
  while (entries.size > MAX_ENTRIES || (totalBytes > MAX_TOTAL_BYTES && entries.size > MIN_ENTRIES)) {
    const oldest = entries.keys().next().value;
    if (oldest === undefined) break;
    totalBytes -= entryBytes(entries.get(oldest));
    entries.delete(oldest);
    stats.evictions += 1;
  }
  stats.bytes = totalBytes;
}

export function previewCacheStats() {
  return { ...stats, size: entries.size, max: MAX_ENTRIES, maxBytes: MAX_TOTAL_BYTES, bytes: totalBytes };
}

export function clearPreviewCache() {
  entries.clear();
  totalBytes = 0;
  stats.hits = 0; stats.misses = 0; stats.evictions = 0; stats.sets = 0; stats.skips = 0; stats.bytes = 0;
}
