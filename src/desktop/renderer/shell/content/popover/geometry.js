/** T-0044 / D-241/D-242: pure geometry + canonical constants for the Chorus-native popover. No DOM, no side effects. */

/** D-240 §14.3 — the single authoritative z-index map. guides=49 retired (ADR §15.2); do not derive z elsewhere. */
export const Z_INDEX = Object.freeze({
  TAB_CONTEXT_MENU: 20,
  HISTORY_MENU: 40,
  HISTORY_DETAIL: 41,
  TOOL_DETAIL: 42,
  POPOVER: 50,
  DRAGGING: 60,
  FILE_TOC: 100,
  TOAST: 300,
  TOOLTIP: 301,
});

/** ADR §16.4: identity from three existing semantic tokens only; --color-danger stays reserved for severity. */
export const PALETTE = Object.freeze([
  'var(--color-highlight)', 'var(--color-success)', 'var(--color-action)',
]);

/**
 * ADR §16.3 Chorus-native values as offsets from ui/tokens.css (no new global token):
 * 320=--space-12*10, 288=*9, 448=*14, 40=--btn-height-md+--space-4, 42=40+2px border, 160=--space-12*5.
 * These are static frame-boundary constants — never read element layout in pointermove.
 */
export const WINDOW = Object.freeze({
  WIDTH: 320,
  MIN_WIDTH: 288,
  MAX_WIDTH: 448,
  HEAD: 40,
  MINIMIZED: 42,
  MIN_HEIGHT: 160,
  MARGIN: 8,
  DRAG_THRESHOLD: 3,
  SUPPRESS_MS: 260,
  STEP: 16,
  FAST_STEP: 64,
  CASCADE: 18,
});

const n = (value) => (Number.isFinite(value) ? value : 0);
const r = (value) => Math.round(n(value) * 100) / 100;

/** Manhattan distance; the threshold is strictly `> 3` (ADR §4.3). */
export function manhattan(ax, ay, bx, by) {
  return Math.abs(n(ax) - n(bx)) + Math.abs(n(ay) - n(by));
}

export function crossedThreshold(start, current) {
  return manhattan(n(start?.x), n(start?.y), n(current?.x), n(current?.y)) > WINDOW.DRAG_THRESHOLD;
}

/** Whole window stays inside the viewport with an 8px margin; lower bound wins (§4.4). */
export function clampPosition(left, top, width, height, viewport) {
  const vw = n(viewport?.width);
  const vh = n(viewport?.height);
  const m = WINDOW.MARGIN;
  const w = Math.max(1, Math.min(n(width), Math.max(1, vw - 2 * m)));
  const h = Math.max(1, Math.min(n(height), Math.max(1, vh - 2 * m)));
  return {
    left: r(Math.max(m, Math.min(n(left), Math.max(m, vw - w - m)))),
    top: r(Math.max(m, Math.min(n(top), Math.max(m, vh - h - m)))),
    width: r(w),
    height: r(h),
  };
}

/** Drag: no movement before the threshold; once crossed the full dx/dy applies, then clamps. */
export function dragPosition(start, current, origin, size, viewport) {
  if (!crossedThreshold(start, current)) return { left: n(origin?.left), top: n(origin?.top), moved: false };
  const dx = n(current?.x) - n(start?.x);
  const dy = n(current?.y) - n(start?.y);
  const placed = clampPosition(n(origin?.left) + dx, n(origin?.top) + dy, size?.width, size?.height, viewport);
  return { left: placed.left, top: placed.top, moved: true };
}

/** Resize: top-left anchored, 288x160 min (S6/S7), viewport-16 max, then re-clamp (§5). */
export function resizeSize(start, current, origin, anchor, viewport) {
  if (!crossedThreshold(start, current)) {
    return { width: n(origin?.width), height: n(origin?.height), left: n(anchor?.left), top: n(anchor?.top), moved: false };
  }
  const maxW = Math.min(WINDOW.MAX_WIDTH, Math.max(WINDOW.MIN_WIDTH, n(viewport?.width) - 16));
  const maxH = Math.max(WINDOW.MIN_HEIGHT, n(viewport?.height) - 16);
  const width = Math.max(WINDOW.MIN_WIDTH, Math.min(maxW, n(origin?.width) + n(current?.x) - n(start?.x)));
  const height = Math.max(WINDOW.MIN_HEIGHT, Math.min(maxH, n(origin?.height) + n(current?.y) - n(start?.y)));
  const placed = clampPosition(n(anchor?.left), n(anchor?.top), width, height, viewport);
  return { width: placed.width, height: placed.height, left: placed.left, top: placed.top, moved: true };
}

/** Alt+arrow = 16px; Shift+Alt+arrow = 64px; any other key never moves the window. */
export function keyboardDelta(event) {
  if (!event?.altKey) return null;
  const step = event.shiftKey ? WINDOW.FAST_STEP : WINDOW.STEP;
  switch (event.key) {
    case 'ArrowLeft': return { x: -step, y: 0 };
    case 'ArrowRight': return { x: step, y: 0 };
    case 'ArrowUp': return { x: 0, y: -step };
    case 'ArrowDown': return { x: 0, y: step };
    default: return null;
  }
}

export function moveByKeyboard(position, delta, size, viewport) {
  return clampPosition(n(position?.left) + n(delta?.x), n(position?.top) + n(delta?.y), size?.width, size?.height, viewport);
}

export function resizeByKeyboard(size, delta, anchor, viewport) {
  const maxW = Math.min(WINDOW.MAX_WIDTH, Math.max(WINDOW.MIN_WIDTH, n(viewport?.width) - 16));
  const maxH = Math.max(WINDOW.MIN_HEIGHT, n(viewport?.height) - 16);
  const width = Math.max(WINDOW.MIN_WIDTH, Math.min(maxW, n(size?.width) + n(delta?.x)));
  const height = Math.max(WINDOW.MIN_HEIGHT, Math.min(maxH, n(size?.height) + n(delta?.y)));
  return clampPosition(n(anchor?.left), n(anchor?.top), width, height, viewport);
}

/** Deterministic identity rotation over the three allowed semantic tokens. */
export function pickColor(used) {
  const occupied = new Set(used ?? []);
  return PALETTE.find((color) => !occupied.has(color)) ?? PALETTE[occupied.size % PALETTE.length];
}

export function cascadeOffset(index) {
  return WINDOW.CASCADE * (((Math.max(1, n(index)) - 1) % 10)); // T-0052: 1..10 -> 0..162, never mod 8
}

/** Opening position: to the right of the trigger, flipped to its left when there is no room, then clamped. */
export function openPosition(anchor, size, viewport, index = 1) {
  const off = cascadeOffset(index);
  const width = n(size?.width);
  const preferred = n(anchor?.right) + 8 + off;
  const flipped = Math.max(WINDOW.MARGIN, n(anchor?.left) - width - 8 - off);
  const left = preferred + width <= n(viewport?.width) ? preferred : flipped;
  return clampPosition(left, n(anchor?.top) + 12 + off, width, size?.height, viewport);
}

/** Evidence paths are displayed relative; absolute host paths never reach the DOM. */
export function redactEvidencePath(value) {
  const text = value === undefined || value === null || value === '' ? '' : String(value);
  if (!text) return text;
  return /^(?:[A-Za-z]:[\\/]|\/[^\s])/.test(text) ? text.split(/[\\/]/).filter(Boolean).slice(-3).join('/') : text;
}
