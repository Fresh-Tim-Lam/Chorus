import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Z_INDEX, PALETTE, WINDOW, manhattan, crossedThreshold, clampPosition,
  dragPosition, resizeSize, keyboardDelta, moveByKeyboard, resizeByKeyboard,
  guideGeometry, pickColor, cascadeOffset, openPosition, redactEvidencePath,
} from '../../src/desktop/renderer/shell/content/popover/geometry.js';
import {
  POPOVER_STATE, HOVER_CLOSE_MS, createPopoverState, effectiveMode, isCloseable, transition, lifecycleWords,
} from '../../src/desktop/renderer/shell/content/popover/state.js';
import { popoverMarkup, toolDetailMarkup, guidesMarkup } from '../../src/desktop/renderer/shell/content/popover/markup.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const POPOVER = 'src/desktop/renderer/shell/content/popover/';
const CSS = 'src/desktop/renderer/shell/shell.css';
const CONTENT = 'src/desktop/renderer/shell/content';
const TEST = 'tests/unit/t0040-popover.test.ts';
const viewport = { width: 1280, height: 800 };

describe('T-0040 / D-240 canonical z-index map', () => {
  it('is exactly the ten authoritative values, nothing derived', () => {
    expect(Z_INDEX).toEqual({
      TAB_CONTEXT_MENU: 20, HISTORY_MENU: 40, HISTORY_DETAIL: 41, TOOL_DETAIL: 42,
      GUIDES: 49, POPOVER: 50, DRAGGING: 60, FILE_TOC: 100, TOAST: 300, TOOLTIP: 301,
    });
    expect(Object.isFrozen(Z_INDEX)).toBe(true);
  });

  it('CSS uses the popover band and no Covenant band formula', () => {
    const css = read(CSS);
    expect(css).toMatch(/\.cvn-win\s*\{[^}]*z-index:\s*50/);
    expect(css).toMatch(/\.cvn-win\[data-dragging="true"\]\s*\{[^}]*z-index:\s*60/);
    expect(css).toMatch(/\.cvn-guides\s*\{[^}]*z-index:\s*49/);
    expect(css).not.toContain('20+(++zSeq%1000)');
    expect(css).not.toMatch(/\.agent-tool-detail\s*\{/);
    expect(css).not.toContain('resize: both');
  });
});

describe('T-0040 / drag threshold and viewport clamp (§4)', () => {
  it('3px Manhattan threshold is strict: sub-threshold press never moves', () => {
    expect(manhattan(100, 100, 103, 101)).toBe(4);
    expect(crossedThreshold({ x: 100, y: 100 }, { x: 102, y: 101 })).toBe(false);
    expect(crossedThreshold({ x: 100, y: 100 }, { x: 103, y: 100 })).toBe(false);
    expect(crossedThreshold({ x: 100, y: 100 }, { x: 103, y: 101 })).toBe(true);
    const origin = { left: 200, top: 150 };
    expect(dragPosition({ x: 100, y: 100 }, { x: 102, y: 100 }, origin, { width: 360, height: 200 }, viewport))
      .toEqual({ left: 200, top: 150, moved: false });
    expect(dragPosition({ x: 100, y: 100 }, { x: 104, y: 100 }, origin, { width: 360, height: 200 }, viewport))
      .toEqual({ left: 204, top: 150, moved: true });
  });

  it('clamps all four directions with an 8px margin; lower bound wins', () => {
    expect(clampPosition(1200, 700, 360, 200, viewport)).toEqual({ left: 912, top: 592, width: 360, height: 200 });
    expect(clampPosition(-80, -40, 360, 200, viewport)).toEqual({ left: 8, top: 8, width: 360, height: 200 });
    expect(dragPosition({ x: 500, y: 300 }, { x: 9000, y: -9000 }, { left: 100, top: 100 }, { width: 360, height: 200 }, viewport))
      .toEqual({ left: 912, top: 8, moved: true });
  });

  it('oversized windows are compressed to viewport-16 before clamping', () => {
    expect(clampPosition(-50, -50, 1000, 1000, { width: 400, height: 300 }))
      .toEqual({ left: 8, top: 8, width: 384, height: 284 });
  });

  it('cascade and opening position keep the window reachable', () => {
    expect(cascadeOffset(1)).toBe(0);
    expect(cascadeOffset(2)).toBe(18);
    expect(cascadeOffset(9)).toBe(0);
    const placed = openPosition({ right: 500, top: 200 }, { width: 360, height: 200 }, viewport, 2);
    expect(placed).toEqual({ left: 526, top: 230, width: 360, height: 200 });
    expect(openPosition({ left: 4900, right: 5000, top: 5000 }, { width: 360, height: 200 }, viewport, 1).left).toBe(912);
  });
});

describe('T-0040 / keyboard equivalents (§13.1 mandatory)', () => {
  it('Alt+arrow is 16px, Shift+Alt+arrow is 64px, plain arrow never moves', () => {
    expect(keyboardDelta({ key: 'ArrowLeft', altKey: true })).toEqual({ x: -16, y: 0 });
    expect(keyboardDelta({ key: 'ArrowDown', altKey: true, shiftKey: true })).toEqual({ x: 0, y: 64 });
    expect(keyboardDelta({ key: 'ArrowUp', altKey: true })).toEqual({ x: 0, y: -16 });
    expect(keyboardDelta({ key: 'ArrowRight', altKey: false })).toBeNull();
    expect(keyboardDelta({ key: 'Escape', altKey: true })).toBeNull();
  });

  it('moving at an edge is a no-op, not a wrap', () => {
    expect(moveByKeyboard({ left: 8, top: 8 }, { x: -16, y: -16 }, { width: 360, height: 200 }, viewport))
      .toEqual({ left: 8, top: 8, width: 360, height: 200 });
    expect(moveByKeyboard({ left: 912, top: 592 }, { x: 16, y: 16 }, { width: 360, height: 200 }, viewport))
      .toEqual({ left: 912, top: 592, width: 360, height: 200 });
  });

  it('resize keyboard path is 16/64 with a 280x200 floor and viewport-16 ceiling', () => {
    expect(resizeByKeyboard({ width: 360, height: 200 }, { x: -16, y: 16 }, { left: 100, top: 100 }, viewport))
      .toEqual({ left: 100, top: 100, width: 344, height: 216 });
    expect(resizeByKeyboard({ width: 360, height: 200 }, { x: -1000, y: -1000 }, { left: 100, top: 100 }, viewport).width).toBe(280);
    expect(resizeByKeyboard({ width: 360, height: 200 }, { x: 1000, y: 1000 }, { left: 100, top: 100 }, viewport).width).toBe(1264);
  });
});

describe('T-0040 / resize semantics (§5, Chorus extension)', () => {
  const anchor = { left: 100, top: 100 };

  it('does not resize under the 3px threshold', () => {
    expect(resizeSize({ x: 0, y: 0 }, { x: 1, y: 2 }, { width: 360, height: 200 }, anchor, viewport))
      .toEqual({ width: 360, height: 200, left: 100, top: 100, moved: false });
  });

  it('anchors top-left, enforces 280x200 min and viewport-16 max', () => {
    const grown = resizeSize({ x: 0, y: 0 }, { x: 40, y: 25 }, { width: 360, height: 200 }, anchor, viewport);
    expect(grown).toEqual({ width: 400, height: 225, left: 100, top: 100, moved: true });
    const shrunk = resizeSize({ x: 0, y: 0 }, { x: -200, y: -100 }, { width: 360, height: 200 }, anchor, viewport);
    expect(shrunk).toEqual({ width: 280, height: 200, left: 100, top: 100, moved: true });
    const capped = resizeSize({ x: 0, y: 0 }, { x: 5000, y: 5000 }, { width: 360, height: 200 }, anchor, viewport);
    expect(capped.width).toBe(1264);
    expect(capped.height).toBe(784);
    // A maxed window cannot stay at (100,100): §4.4 re-clamp keeps it reachable with an 8px margin.
    expect(capped.left).toBe(8);
    expect(capped.top).toBe(8);
  });
});

describe('T-0040 / guides, palette and path discipline (§2)', () => {
  it('draws from the nearest window edge midpoint to the anchor center', () => {
    const win = { left: 100, top: 100, width: 360, height: 200 };
    expect(guideGeometry(win, { left: 980, top: 180, width: 40, height: 40 }))
      .toEqual({ x1: 460, y1: 200, x2: 1000, y2: 200 });
    expect(guideGeometry(win, { left: 260, top: -20, width: 40, height: 40 }))
      .toEqual({ x1: 280, y1: 100, x2: 280, y2: 0 });
    expect(guideGeometry(null, null)).toBeNull();
    expect(guidesMarkup()).toContain('aria-hidden="true"');
  });

  it('allocates the eight Covenant colors by occupancy and cycles when full', () => {
    expect(PALETTE).toHaveLength(8);
    expect(pickColor([])).toBe('#2563eb');
    expect(pickColor(['#2563eb'])).toBe('#dc2626');
    expect(pickColor([...PALETTE])).toBe('#2563eb');
  });

  it('never leaks an absolute host path into the detail body', () => {
    expect(redactEvidencePath('docs/design/0029-tool-registry.md')).toBe('docs/design/0029-tool-registry.md');
    expect(redactEvidencePath('C:\\Users\\me\\repo\\docs\\x.md')).toBe('repo/docs/x.md');
    expect(redactEvidencePath('/home/me/repo/docs/x.md')).toBe('repo/docs/x.md');
    expect(redactEvidencePath(undefined)).toBe('');
    const body = toolDetailMarkup({ id: 'a', evidenceRef: 'C:\\Users\\me\\repo\\docs\\x.md' });
    expect(body).not.toContain('C:\\Users');
    expect(body).toContain('未记录');
  });
});

describe('T-0040 / five-state model (§3)', () => {
  it('keeps exactly three lifecycle words plus two honest extensions', () => {
    expect(lifecycleWords()).toEqual(['hover', 'unpinned', 'pinned']);
    expect(Object.values(POPOVER_STATE)).toEqual(['hover', 'unpinned', 'pinned', 'minimized', 'resizable']);
    expect(HOVER_CLOSE_MS).toBe(120);
    expect(WINDOW.SUPPRESS_MS).toBe(260);
    expect(WINDOW.DRAG_THRESHOLD).toBe(3);
  });

  it('hover, pin, minimize and restore preserve the underlying lifecycle', () => {
    const base = createPopoverState();
    expect(effectiveMode(base)).toBe('unpinned');
    expect(isCloseable(base)).toBe(true);
    const hover = transition(base, 'show', { tool: { id: 'x' }, transient: true });
    expect(effectiveMode(hover)).toBe('hover');
    const pinned = transition(hover, 'pin');
    expect(effectiveMode(pinned)).toBe('pinned');
    expect(isCloseable(pinned)).toBe(false);
    const minimized = transition(pinned, 'minimize');
    expect(effectiveMode(minimized)).toBe('minimized');
    expect(minimized.previous).toBe('pinned');
    expect(isCloseable(minimized)).toBe(false); // minimized never cancels pin protection
    expect(effectiveMode(transition(minimized, 'minimize'))).toBe('pinned');
    expect(effectiveMode(transition(pinned, 'pin'))).toBe('unpinned');
    expect(transition(pinned, 'close').tool).toBeNull();
  });

  it('resizable is an independent capability that survives a re-show', () => {
    const noResize = transition(createPopoverState(), 'toggle-resizable');
    expect(noResize.resizable).toBe(false);
    const shown = transition(noResize, 'show', { tool: { id: 'x' } });
    expect(shown.resizable).toBe(false);
    expect(shown.lifecycle).toBe('unpinned');
    expect(effectiveMode(transition(shown, 'minimize'))).toBe('minimized');
  });

  it('window markup carries dialog semantics, focus handles and the live region', () => {
    const base = { ...createPopoverState(), tool: { name: 'decision.create' }, color: '#2563eb', left: 50, top: 60 };
    const html = popoverMarkup(base);
    expect(html).toContain('class="cvn-win"');
    expect(html).toContain('data-popover-state="unpinned"');
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="false"');
    expect(html).toContain('aria-labelledby="cvn-title"');
    expect(html).toContain('z-index:50');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('data-testid="cvn-resize"');
    const minimized = popoverMarkup({ ...base, minimized: true });
    expect(minimized).toContain('data-popover-state="minimized"');
    expect(minimized).toMatch(/data-testid="cvn-resize"[^>]*hidden/);
    const pinned = popoverMarkup({ ...base, lifecycle: 'pinned' });
    expect(pinned).toContain('aria-pressed="true"');
    expect(pinned).toContain('cvn-pin is-on');
  });
});

describe('T-0040 / L12 budgets and file plan (D-240)', () => {
  it('every popover module is ≤300 lines and the README has five sections', () => {
    for (const file of ['geometry.js', 'state.js', 'markup.js', 'controller.js']) {
      expect(lineCount(`${POPOVER}${file}`)).toBeLessThanOrEqual(300);
    }
    const readme = read(`${POPOVER}README.md`);
    for (const section of ['职责', '边界', '依赖', '设计取舍', '约束']) {
      expect(readme).toMatch(new RegExp(`^#{1,3}\\s*${section}`, 'm'));
    }
  });

  it('content/ stays at the 10/10 G3 hard limit and shell.css does not grow', () => {
    const directJs = readdirSync(path.join(repoRoot, CONTENT)).filter((file) => file.endsWith('.js'));
    expect(directJs).toHaveLength(10);
    expect(lineCount(CSS)).toBeLessThanOrEqual(1995);
    expect(lineCount(TEST)).toBeLessThanOrEqual(400);
  });
});
