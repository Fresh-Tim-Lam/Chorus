/** T-0040 / D-239/D-240: pure geometry + canonical constants for the Covenant popover. No DOM, no side effects. */

/** D-240 §14.3 — the single authoritative z-index map. Do not derive z values elsewhere. */
export const Z_INDEX = Object.freeze({
  TAB_CONTEXT_MENU: 20,
  HISTORY_MENU: 40,
  HISTORY_DETAIL: 41,
  TOOL_DETAIL: 42,
  GUIDES: 49,
  POPOVER: 50,
  DRAGGING: 60,
  FILE_TOC: 100,
  TOAST: 300,
  TOOLTIP: 301,
});

/** Covenant covenant.html:288 eight-color palette; allocation by occupancy, cycling when full. */
export const PALETTE = Object.freeze([
  '#2563eb', '#dc2626', '#059669', '#d97706',
  '#7c3aed', '#db2777', '#0891b2', '#65a30d',
]);

/** Covenant shell numbers (§2.2/§4/§5) plus the Chorus viewport-clamp choice. */
export const WINDOW = Object.freeze({
  WIDTH: 360,
  MIN_WIDTH: 280,
  MIN_HEIGHT: 200,
  MARGIN: 8,
  DRAG_THRESHOLD: 3,
  SUPPRESS_MS: 260,
  STEP: 16,
  FAST_STEP: 64,
  CASCADE: 18,
});

const n = (value) => (Number.isFinite(value) ? value : 0);
const r = (value) => Math.round(n(value) * 100) / 100;

/** Manhattan distance; the threshold is strictly `> 3` (Covenant §4). */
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

/** Resize: top-left anchored, 280x200 min, viewport-16 max, then re-clamp (§5). */
export function resizeSize(start, current, origin, anchor, viewport) {
  if (!crossedThreshold(start, current)) {
    return { width: n(origin?.width), height: n(origin?.height), left: n(anchor?.left), top: n(anchor?.top), moved: false };
  }
  const maxW = Math.max(WINDOW.MIN_WIDTH, n(viewport?.width) - 16);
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
  const maxW = Math.max(WINDOW.MIN_WIDTH, n(viewport?.width) - 16);
  const maxH = Math.max(WINDOW.MIN_HEIGHT, n(viewport?.height) - 16);
  const width = Math.max(WINDOW.MIN_WIDTH, Math.min(maxW, n(size?.width) + n(delta?.x)));
  const height = Math.max(WINDOW.MIN_HEIGHT, Math.min(maxH, n(size?.height) + n(delta?.y)));
  return clampPosition(n(anchor?.left), n(anchor?.top), width, height, viewport);
}

/** Dashed guide from the nearest window edge midpoint to the anchor center (§2.6). */
export function guideGeometry(win, anchor) {
  if (!win || !anchor) return null;
  const w = n(win.width);
  const h = n(win.height);
  const ax = n(anchor.left) + n(anchor.width) / 2;
  const ay = n(anchor.top) + n(anchor.height) / 2;
  const candidates = [
    { x: n(win.left) + w / 2, y: n(win.top) },
    { x: n(win.left) + w / 2, y: n(win.top) + h },
    { x: n(win.left), y: n(win.top) + h / 2 },
    { x: n(win.left) + w, y: n(win.top) + h / 2 },
  ];
  let best = candidates[0];
  let bestDistance = Infinity;
  for (const point of candidates) {
    const distance = (point.x - ax) ** 2 + (point.y - ay) ** 2;
    if (distance < bestDistance) { bestDistance = distance; best = point; }
  }
  return { x1: r(best.x), y1: r(best.y), x2: r(ax), y2: r(ay) };
}

export function pickColor(used) {
  const occupied = new Set(used ?? []);
  return PALETTE.find((color) => !occupied.has(color)) ?? PALETTE[occupied.size % PALETTE.length];
}

/**
 * Covenant paintWin() (covenant.html:617–627): the head tint is the window color at 0.16 alpha,
 * so border / head / inset bar / dot / guides stay one color (ADR §2.2 / §2.3 / §13.4).
 * Pure hex→rgba derivation; null for any non-#RRGGBB input so the caller can fall back to slate.
 */
export function headGradient(color) {
  const hex = typeof color === 'string' ? color.trim().replace(/^#/, '') : '';
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return null;
  const rgb = [0, 2, 4].map((index) => parseInt(hex.slice(index, index + 2), 16)).join(',');
  return `linear-gradient(90deg, rgba(${rgb},.16), #f8fafc 62%)`;
}

export function cascadeOffset(index) {
  return WINDOW.CASCADE * (((Math.max(1, n(index)) - 1) % 8));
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
