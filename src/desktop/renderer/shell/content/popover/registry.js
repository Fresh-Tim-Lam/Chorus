/** T-0052 / D-247: DOM-free keyed registry and open/close decisions (ADR §4.2 / §5.2). */

import { POPOVER_STATE, effectiveMode, isCloseable } from './state.js';

export const CAPACITY = 10;

/** D-244 generalized: a persistent window owns the screen; only a live hover preview is transient. */
export function isPersistent(record) {
  return !!record?.state?.tool && effectiveMode(record.state) !== POPOVER_STATE.HOVER;
}

/** Single authority for records: Map by windowId, order[] mirrors portal child order, one activeId. */
export function createRegistry(cap = CAPACITY) {
  const records = new Map();
  const order = [];
  let activeId = null;
  let touchSeq = 0;

  function attach(record) {
    records.set(record.id, record);
    order.push(record.id);
    activeId = record.id;
    touchSeq += 1;
    record.touchSeq = touchSeq;
    return record;
  }

  /** Topmost = last in order. touchSeq is for deterministic sorting only, never for z-index. */
  function activate(id) {
    const record = records.get(id);
    if (!record) return null;
    touchSeq += 1;
    record.touchSeq = touchSeq;
    const at = order.indexOf(id);
    if (at >= 0) order.splice(at, 1);
    order.push(id);
    activeId = id;
    return record;
  }

  function detach(id) {
    const record = records.get(id);
    if (!record) return null;
    records.delete(id);
    const at = order.indexOf(id);
    if (at >= 0) order.splice(at, 1);
    if (activeId === id) activeId = order.at(-1) ?? null;
    return record;
  }

  return {
    cap,
    get size() { return records.size; },
    get activeId() { return activeId; },
    get touchSeq() { return touchSeq; },
    ids: () => [...order],
    list: () => order.map((id) => records.get(id)).filter(Boolean),
    get: (id) => records.get(id) ?? null,
    has: (id) => records.has(id),
    hasPersistent: () => order.some((id) => isPersistent(records.get(id))),
    /** Most recently activated instance wins when forceNew created duplicates of one toolId. */
    findByToolId: (toolId) => {
      for (let index = order.length - 1; index >= 0; index -= 1) {
        const record = records.get(order[index]);
        if (record?.toolId === toolId) return record;
      }
      return null;
    },
    transient: () => order.map((id) => records.get(id)).filter((record) => record && !!record.state?.tool && !isPersistent(record)),
    isCloseable: (id) => { const record = records.get(id); return !!record && isCloseable(record.state); },
    usedSlots: () => order.map((id) => records.get(id)?.windowOrdinal).filter(Number.isFinite),
    attach,
    activate,
    detach,
    clear() { records.clear(); order.length = 0; activeId = null; },
  };
}
