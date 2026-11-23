/**
 * EXP-002 B1 feature flag：reading.engine。
 * 默认 memoria-vendor（EXP-002 生产化决定）；s1a 保留为显式回滚。
 * 显式回滚路径：localStorage、?reading.engine=、window.__CHORUS_READING_ENGINE__、
 * preload 的 CHORUS_READING_ENGINE，或握手 state/bridge 的 readingEngine。
 */
export const READING_ENGINE_S1A = 's1a';
export const READING_ENGINE_MEMORIA = 'memoria-vendor';
export const DEFAULT_READING_ENGINE = READING_ENGINE_MEMORIA;

export function normalizeReadingEngine(value) {
  return value === READING_ENGINE_S1A ? READING_ENGINE_S1A : READING_ENGINE_MEMORIA;
}

export function resolveReadingEngine(win = globalThis) {
  const state = win.__CHORUS_STATE__;
  const explicit = win.__CHORUS_READING_ENGINE__;
  if (typeof explicit === 'string' && explicit !== '') return normalizeReadingEngine(explicit);
  try {
    const url = new URL(win.location?.href ?? 'http://localhost/');
    const query = url.searchParams.get('reading.engine') ?? url.searchParams.get('readingEngine');
    if (query) return normalizeReadingEngine(query);
  } catch { /* ignore malformed location */ }
  try {
    const stored = win.localStorage?.getItem('chorus.reading.engine');
    if (stored) return normalizeReadingEngine(stored);
  } catch { /* storage may be blocked */ }
  const bridged = win.chorus?.desktop?.readingEngine ?? state?.readingEngine ?? state?.config?.readingEngine;
  if (typeof bridged === 'string' && bridged !== '') return normalizeReadingEngine(bridged);
  return DEFAULT_READING_ENGINE;
}
