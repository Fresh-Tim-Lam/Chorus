/** T-0044 / D-241 §15.3: one-shot coordinate slot + requestAnimationFrame coalescing. No DOM, no layout reads. */

const defaultRaf = (cb) => (typeof globalThis.requestAnimationFrame === 'function' ? globalThis.requestAnimationFrame(cb) : 0);
const defaultCaf = (id) => { if (typeof globalThis.cancelAnimationFrame === 'function') globalThis.cancelAnimationFrame(id); };

/**
 * schedule(value) overwrites the slot — it never queues and never accumulates. At most one rAF is pending.
 * The callback commits once at the frame boundary; flush() commits that same slot synchronously on release.
 */
export function createFrameScheduler(commit, raf = defaultRaf, caf = defaultCaf) {
  let slot = null;
  let scheduled = false;
  let id = 0;

  const run = () => {
    scheduled = false;
    id = 0;
    const value = slot;
    slot = null;
    if (value !== null) commit(value);
  };

  return {
    schedule(value) {
      slot = value;
      if (!scheduled) { scheduled = true; id = raf(run); }
    },
    flush() {
      if (scheduled) { caf(id); scheduled = false; id = 0; }
      const value = slot;
      slot = null;
      if (value !== null) commit(value);
    },
    cancel() {
      if (scheduled) caf(id);
      scheduled = false;
      id = 0;
      slot = null;
    },
    get pending() { return scheduled; },
  };
}
