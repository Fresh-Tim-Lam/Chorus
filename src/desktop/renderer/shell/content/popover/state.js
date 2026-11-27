/** T-0040: five-word popover state model (D-229/D-236). Lifecycle is exclusive; resizable is a stackable capability. */
import { WINDOW } from './geometry.js';

export const POPOVER_STATE = Object.freeze({
  HOVER: 'hover', UNPINNED: 'unpinned', PINNED: 'pinned', MINIMIZED: 'minimized', RESIZABLE: 'resizable',
});
export const HOVER_CLOSE_MS = 120; // Covenant: HOVER_CLOSE_MS=120
const LIFECYCLE = Object.freeze([POPOVER_STATE.HOVER, POPOVER_STATE.UNPINNED, POPOVER_STATE.PINNED]);

export function createPopoverState() {
  return {
    tool: null, color: null, rect: null,
    lifecycle: POPOVER_STATE.UNPINNED, previous: POPOVER_STATE.UNPINNED,
    minimized: false, resizable: true, verified: false, dragging: false,
    left: 8, top: 8, width: WINDOW.WIDTH, height: null,
    suppressedUntil: 0,
  };
}

/** Effective public word: minimized masks the lifecycle but never destroys it. */
export function effectiveMode(state) {
  return state?.minimized ? POPOVER_STATE.MINIMIZED : state?.lifecycle ?? POPOVER_STATE.UNPINNED;
}

/** Only pinned windows resist outside clicks / Esc (§3); minimized alone grants no protection. */
export function isCloseable(state) {
  return state?.lifecycle !== POPOVER_STATE.PINNED;
}

/** Pure reducer: every returned value is a fresh state; 'close' returns a pristine state. */
export function transition(state, action, payload = {}) {
  const current = state ?? createPopoverState();
  switch (action) {
    case 'show': {
      if (!payload.tool) return createPopoverState();
      const lifecycle = payload.transient ? POPOVER_STATE.HOVER : POPOVER_STATE.UNPINNED;
      return {
        ...createPopoverState(), tool: payload.tool, rect: payload.rect ?? null,
        lifecycle, previous: lifecycle, color: payload.color ?? null,
        resizable: current.resizable,
      };
    }
    case 'pin':
      return { ...current, lifecycle: current.lifecycle === POPOVER_STATE.PINNED ? POPOVER_STATE.UNPINNED : POPOVER_STATE.PINNED };
    case 'minimize':
      return current.minimized
        ? { ...current, minimized: false, lifecycle: current.previous }
        : { ...current, minimized: true, previous: current.lifecycle };
    case 'toggle-resizable':
      return { ...current, resizable: !current.resizable };
    case 'verify':
      return { ...current, verified: !current.verified };
    case 'close':
      return createPopoverState();
    default:
      return current;
  }
}

export function lifecycleWords() {
  return [...LIFECYCLE];
}
