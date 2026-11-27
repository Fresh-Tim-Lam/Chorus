/** T-0052 / D-247: pure identity primitives — windowId, monotonic ordinals, smallest-free cascade slot, DOM-safe title ids. No DOM. */

/** DOM-safe slug: every character outside [A-Za-z0-9_-] becomes '-' (tool ids contain '.', ids contain '#'). */
export const slug = (value) => String(value ?? '').replace(/[^A-Za-z0-9_-]/g, '-');

/** Stable canonical id: toolId + '#' + per-tool ordinal (ordinal is never reused within a process). */
export const windowIdFor = (toolId, ordinal) => `${toolId}#${ordinal}`;

/** Unique per-window DOM id for the title / aria-labelledby pair; createSeq is process-monotonic. */
export const titleIdFor = (windowId, createSeq) => `cvn-title-${slug(windowId)}-${createSeq}`;

export function parseWindowId(id) {
  const text = String(id ?? '');
  const at = text.lastIndexOf('#');
  if (at <= 0) return { toolId: text, ordinal: 0 };
  const ordinal = Number.parseInt(text.slice(at + 1), 10);
  return { toolId: text.slice(0, at), ordinal: Number.isFinite(ordinal) ? ordinal : 0 };
}

/** Per-tool ordinal allocator + process-wide createSeq; closing a window never rewinds either counter. */
export function createIdAllocator() {
  const nextOrdinal = new Map();
  let createSeq = 0;
  return {
    nextOrdinal(toolId) {
      const key = String(toolId ?? '');
      const next = (nextOrdinal.get(key) ?? 0) + 1;
      nextOrdinal.set(key, next);
      return next;
    },
    nextCreateSeq() {
      createSeq += 1;
      return createSeq;
    },
  };
}

/**
 * Smallest free cascade slot in 1..cap. A closed middle window frees its slot;
 * the per-tool ordinal above stays monotonic, so identity and placement stay decoupled.
 */
export function smallestFreeSlot(used, cap = 10) {
  const taken = new Set(Array.isArray(used) ? used : []);
  for (let slot = 1; slot <= cap; slot += 1) if (!taken.has(slot)) return slot;
  return cap;
}
