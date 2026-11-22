/**
 * EXP-002 B2 preview cache pool：按内容哈希复用已排版 HTML（LRU，≤12 条）。
 * 只在 memoria-vendor flag 开启时由 FilePage 使用；不缓存源码/敏感内容，key 只含长度/哈希。
 */
const MAX_ENTRIES = 12;
const entries = new Map();
const stats = { hits: 0, misses: 0, evictions: 0, sets: 0 };

export function contentHash(value) {
  let hash = 5381;
  const text = String(value ?? '');
  for (let index = 0; index < text.length; index += 1) hash = ((hash << 5) + hash + text.charCodeAt(index)) >>> 0;
  return hash.toString(36);
}

export function cacheKey(path, content) {
  return `${path}:${String(content ?? '').length}:${contentHash(content)}`;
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
  if (entries.has(key)) entries.delete(key);
  entries.set(key, value);
  stats.sets += 1;
  while (entries.size > MAX_ENTRIES) {
    const oldest = entries.keys().next().value;
    if (oldest === undefined) break;
    entries.delete(oldest);
    stats.evictions += 1;
  }
}

export function previewCacheStats() {
  return { ...stats, size: entries.size, max: MAX_ENTRIES };
}

export function clearPreviewCache() {
  entries.clear();
  stats.hits = 0; stats.misses = 0; stats.evictions = 0; stats.sets = 0;
}
