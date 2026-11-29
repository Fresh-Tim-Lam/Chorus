import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Z_INDEX, PALETTE, WINDOW, manhattan, crossedThreshold, clampPosition,
  dragPosition, resizeSize, keyboardDelta, moveByKeyboard, resizeByKeyboard,
  pickColor, cascadeOffset, openPosition, redactEvidencePath,
} from '../../src/desktop/renderer/shell/content/popover/geometry.js';
import {
  POPOVER_STATE, HOVER_CLOSE_MS, createPopoverState, effectiveMode, isCloseable, transition, lifecycleWords,
} from '../../src/desktop/renderer/shell/content/popover/state.js';
import { popoverMarkup, toolDetailMarkup } from '../../src/desktop/renderer/shell/content/popover/markup.js';
import { titleIdFor, windowIdFor } from '../../src/desktop/renderer/shell/content/popover/ids.js';
import * as geometry from '../../src/desktop/renderer/shell/content/popover/geometry.js';
import * as markup from '../../src/desktop/renderer/shell/content/popover/markup.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const POPOVER = 'src/desktop/renderer/shell/content/popover/';
const CSS = 'src/desktop/renderer/shell/shell.css';
const CONTENT = 'src/desktop/renderer/shell/content';
const TEST = 'tests/unit/t0040-popover.test.ts';
const viewport = { width: 1280, height: 800 };
const size = { width: 320, height: 160 };

describe('T-0044 / D-240 canonical z-index map (guide=49 retired)', () => {
  it('is exactly the nine authoritative values, nothing derived', () => {
    expect(Z_INDEX).toEqual({
      TAB_CONTEXT_MENU: 20, HISTORY_MENU: 40, HISTORY_DETAIL: 41, TOOL_DETAIL: 42,
      POPOVER: 50, DRAGGING: 60, FILE_TOC: 100, TOAST: 300, TOOLTIP: 301,
    });
    expect(Object.isFrozen(Z_INDEX)).toBe(true);
    expect(Object.values(Z_INDEX)).not.toContain(49);
  });

  it('CSS uses the popover band and no retired guide band', () => {
    const css = read(CSS);
    expect(css).toMatch(/\.cvn-win\s*\{[^}]*z-index:\s*50/);
    expect(css).toMatch(/\.cvn-win\[data-dragging="true"\]\s*\{[^}]*z-index:\s*60/);
    expect(css).not.toMatch(/z-index:\s*49/);
    expect(css).not.toContain('20+(++zSeq%1000)');
    expect(css).not.toMatch(/\.agent-tool-detail\s*\{/);
    expect(css).not.toContain('resize: both');
  });

  it('no guide connector artifact survives in source or CSS (D-237/L13)', () => {
    for (const file of ['geometry.js', 'state.js', 'markup.js', 'controller.js', 'frame.js',
      'ids.js', 'registry.js', 'window-node.js', 'interactions.js', 'manager.js']) {
      const src = read(`${POPOVER}${file}`);
      expect(src).not.toContain('guideGeometry');
      expect(src).not.toContain('guidesMarkup');
      expect(src).not.toContain('updateGuides');
      expect(src).not.toContain('cvn-guides');
      expect(src).not.toMatch(/GUIDES:\s*49/);
    }
    expect((geometry as any).guideGeometry).toBeUndefined();
    expect((markup as any).guidesMarkup).toBeUndefined();
    expect(read(CSS)).not.toContain('cvn-guide');
  });
});

describe('T-0044 / Chorus-native geometry (ADR §16.3)', () => {
  it('uses token-derived 320/288/448/40/42/160 values, not Covenant literals', () => {
    expect(WINDOW).toMatchObject({
      WIDTH: 320, MIN_WIDTH: 288, MAX_WIDTH: 448, HEAD: 40, MINIMIZED: 42,
      MIN_HEIGHT: 160, MARGIN: 8, DRAG_THRESHOLD: 3, SUPPRESS_MS: 260,
    });
    expect(Object.values(WINDOW)).not.toContain(360);
    expect(Object.values(WINDOW)).not.toContain(200);
    expect(read(CSS)).toMatch(/\.cvn-win\s*\{[^}]*width:\s*calc\(var\(--space-12\)\s*\*\s*10\)/);
    expect(read(CSS)).toMatch(/\.cvn-win\s*\{[^}]*border:\s*1px solid var\(--color-border-strong\)/);
    expect(read(CSS)).toMatch(/\.cvn-win\s*\{[^}]*border-radius:\s*var\(--panel-radius\)/);
    expect(read(CSS)).toMatch(/\.cvn-win\s*\{[^}]*background:\s*var\(--color-bg-raised\)/);
    expect(read(CSS)).toMatch(/\.cvn-win\s*\{[^}]*box-shadow:\s*var\(--shadow-2\)/);
  });
});

describe('T-0040 / drag threshold and viewport clamp (§4)', () => {
  it('3px Manhattan threshold is strict: sub-threshold press never moves', () => {
    expect(manhattan(100, 100, 103, 101)).toBe(4);
    expect(crossedThreshold({ x: 100, y: 100 }, { x: 102, y: 101 })).toBe(false);
    expect(crossedThreshold({ x: 100, y: 100 }, { x: 103, y: 100 })).toBe(false);
    expect(crossedThreshold({ x: 100, y: 100 }, { x: 103, y: 101 })).toBe(true);
    const origin = { left: 200, top: 150 };
    expect(dragPosition({ x: 100, y: 100 }, { x: 102, y: 100 }, origin, size, viewport))
      .toEqual({ left: 200, top: 150, moved: false });
    expect(dragPosition({ x: 100, y: 100 }, { x: 104, y: 100 }, origin, size, viewport))
      .toEqual({ left: 204, top: 150, moved: true });
  });

  it('clamps all four directions with an 8px margin; lower bound wins', () => {
    expect(clampPosition(1200, 700, 320, 160, viewport)).toEqual({ left: 952, top: 632, width: 320, height: 160 });
    expect(clampPosition(-80, -40, 320, 160, viewport)).toEqual({ left: 8, top: 8, width: 320, height: 160 });
    expect(dragPosition({ x: 500, y: 300 }, { x: 9000, y: -9000 }, { left: 100, top: 100 }, size, viewport))
      .toEqual({ left: 952, top: 8, moved: true });
  });

  it('oversized windows are compressed to viewport-16 before clamping', () => {
    expect(clampPosition(-50, -50, 1000, 1000, { width: 400, height: 300 }))
      .toEqual({ left: 8, top: 8, width: 384, height: 284 });
  });

  it('cascade 1..10 is ten distinct values (no mod-8 overlap) and opening stays reachable', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(cascadeOffset))
      .toEqual([0, 18, 36, 54, 72, 90, 108, 126, 144, 162]);
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(cascadeOffset)).size).toBe(10);
    expect(openPosition({ right: 500, top: 200 }, size, viewport, 2))
      .toEqual({ left: 526, top: 230, width: 320, height: 160 });
    expect(openPosition({ left: 4900, right: 5000, top: 5000 }, size, viewport, 1).left).toBe(952);
  });

  it('openPosition gives ten distinct coordinates for slots 1..10 in a large viewport', () => {
    const big = { width: 3000, height: 2000 };
    const coords = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((slot) => openPosition({ right: 100, top: 100 }, size, big, slot));
    expect(new Set(coords.map((point) => `${point.left},${point.top}`)).size).toBe(10);
    expect(coords[9]).toEqual({ left: 270, top: 274, width: 320, height: 160 });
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
    expect(moveByKeyboard({ left: 8, top: 8 }, { x: -16, y: -16 }, size, viewport))
      .toEqual({ left: 8, top: 8, width: 320, height: 160 });
    expect(moveByKeyboard({ left: 952, top: 632 }, { x: 16, y: 16 }, size, viewport))
      .toEqual({ left: 952, top: 632, width: 320, height: 160 });
  });

  it('resize keyboard path is 16/64 with a 288x160 floor and 448px width cap', () => {
    expect(resizeByKeyboard(size, { x: -16, y: 16 }, { left: 100, top: 100 }, viewport))
      .toEqual({ left: 100, top: 100, width: 304, height: 176 });
    expect(resizeByKeyboard(size, { x: -1000, y: -1000 }, { left: 100, top: 100 }, viewport).width).toBe(288);
    expect(resizeByKeyboard(size, { x: 1000, y: 1000 }, { left: 100, top: 100 }, viewport).width).toBe(448);
  });
});

describe('T-0040 / resize semantics (§5, Chorus extension)', () => {
  const anchor = { left: 100, top: 100 };

  it('does not resize under the 3px threshold', () => {
    expect(resizeSize({ x: 0, y: 0 }, { x: 1, y: 2 }, size, anchor, viewport))
      .toEqual({ width: 320, height: 160, left: 100, top: 100, moved: false });
  });

  it('anchors top-left, enforces 288x160 min, 448px cap and viewport-16 height max', () => {
    expect(resizeSize({ x: 0, y: 0 }, { x: 40, y: 25 }, size, anchor, viewport))
      .toEqual({ width: 360, height: 185, left: 100, top: 100, moved: true });
    expect(resizeSize({ x: 0, y: 0 }, { x: -200, y: -100 }, size, anchor, viewport))
      .toEqual({ width: 288, height: 160, left: 100, top: 100, moved: true });
    const capped = resizeSize({ x: 0, y: 0 }, { x: 5000, y: 5000 }, size, anchor, viewport);
    expect(capped.width).toBe(448);
    expect(capped.height).toBe(784);
    // A tall window cannot stay at top=100: §4.4 re-clamp keeps it reachable with an 8px margin.
    expect(capped.left).toBe(100);
    expect(capped.top).toBe(8);
  });
});

describe('T-0044 / per-window identity and path discipline (§16.4)', () => {
  it('rotates the three existing Chorus semantic tokens, not the Covenant hex palette', () => {
    expect(PALETTE).toEqual(['var(--color-highlight)', 'var(--color-success)', 'var(--color-action)']);
    expect(pickColor([])).toBe('var(--color-highlight)');
    expect(pickColor(['var(--color-highlight)'])).toBe('var(--color-success)');
    expect(pickColor([...PALETTE])).toBe('var(--color-highlight)');
    expect(PALETTE.join(' ')).not.toMatch(/#[0-9a-f]{6}/i);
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
    expect(isCloseable(minimized)).toBe(false);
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

  it('window markup carries dialog semantics, a visible ordinal and a unique titleId', () => {
    const state = { ...createPopoverState(), tool: { name: 'decision.create' }, color: 'var(--color-highlight)', left: 50, top: 60 };
    const base = { state, id: 'decision.create#2', ordinal: 2, titleId: 'cvn-title-decision-create-2-7', createSeq: 7, windowOrdinal: 2 };
    const html = popoverMarkup(base);
    expect(html).toContain('class="cvn-win"');
    expect(html).toContain('data-window-id="decision.create#2"');
    expect(html).toContain('data-popover-state="unpinned"');
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="false"');
    expect(html).toContain('aria-labelledby="cvn-title-decision-create-2-7"');
    expect(html).toContain('id="cvn-title-decision-create-2-7"');
    // T-0073 / §20.1 S25: the title splits into a primary label and a secondary ordinal leaf.
    // D-273: the ordinal is NOT aria-hidden, so the dialog accessible name includes "#2".
    expect(html).toContain('<span class="cvn-title-label">decision.create</span>');
    expect(html).toContain('<span class="cvn-title-ordinal">#2</span>');
    expect(html).not.toMatch(/cvn-title-ordinal[^>]*aria-hidden/);
    expect(html).toContain('--popover-identity:var(--color-highlight)');
    expect(html).not.toContain('z-index:');
    expect(html).not.toContain('gradient');
    expect(html).not.toContain('cvn-guide');
    expect(html).toContain('tabindex="0"');
    expect(html).not.toContain('aria-live'); // M6: no per-window live region
    expect(html).not.toContain('cvn-live');
    expect(html).toContain('data-testid="cvn-resize"');
    const minimized = popoverMarkup({ ...base, state: { ...state, minimized: true } });
    expect(minimized).toContain('data-popover-state="minimized"');
    expect(minimized).toMatch(/data-testid="cvn-resize"[^>]*hidden/);
    const pinned = popoverMarkup({ ...base, state: { ...state, lifecycle: 'pinned' } });
    expect(pinned).toContain('aria-pressed="true"');
    expect(pinned).toContain('cvn-pin is-on');
  });

  it('ten windows get ten distinct titleIds, each matching its own title node', () => {
    const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((ordinal) =>
      titleIdFor(windowIdFor('chorus.task', ordinal), ordinal + 100));
    expect(new Set(ids).size).toBe(10);
    for (let index = 0; index < ids.length; index += 1) {
      const ordinal = index + 1;
      const html = popoverMarkup({
        state: { ...createPopoverState(), tool: { name: 'task' } },
        id: windowIdFor('chorus.task', ordinal),
        ordinal,
        titleId: ids[index],
        createSeq: ordinal + 100,
        windowOrdinal: ordinal,
      });
      expect(html).toContain(`aria-labelledby="${ids[index]}"`);
      expect(html).toContain(`id="${ids[index]}"`);
      expect(html).toContain(`<span class="cvn-title-ordinal">#${ordinal}</span>`);
      expect(html).not.toMatch(/cvn-title-ordinal[^>]*aria-hidden/);
      expect(html).not.toContain('id="cvn-title"');
      expect(html).not.toContain('aria-labelledby="cvn-title"');
    }
    expect(read(`${POPOVER}markup.js`)).not.toContain('id="cvn-title"');
    expect(read(`${POPOVER}markup.js`)).not.toContain('aria-labelledby="cvn-title"');
  });
});

describe('T-0040 / L12 budgets and file plan (D-240)', () => {
  it('every popover module is ≤300 lines, controller net-shrank and the README has five sections', () => {
    for (const file of ['geometry.js', 'state.js', 'markup.js', 'controller.js', 'frame.js',
      'ids.js', 'registry.js', 'window-node.js', 'interactions.js', 'manager.js']) {
      expect(lineCount(`${POPOVER}${file}`)).toBeLessThanOrEqual(300);
    }
    expect(lineCount(`${POPOVER}controller.js`)).toBeLessThan(295);
    expect(lineCount(`${POPOVER}controller.js`)).toBeLessThanOrEqual(180);
    const readme = read(`${POPOVER}README.md`);
    for (const section of ['职责', '边界', '依赖', '设计取舍', '约束']) {
      expect(readme).toMatch(new RegExp(`^#{1,3}\\s*${section}`, 'm'));
    }
  });

  it('content/ stays at the 10/10 G3 hard limit and shell.css does not grow', () => {
    const directJs = readdirSync(path.join(repoRoot, CONTENT)).filter((file) => file.endsWith('.js'));
    expect(directJs).toHaveLength(10);
    expect(lineCount(CSS)).toBeLessThanOrEqual(1989);
    expect(lineCount(TEST)).toBeLessThanOrEqual(400);
  });
});
