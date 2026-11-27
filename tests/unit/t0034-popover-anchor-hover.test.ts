import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createPopoverController, HOVER_CLOSE_MS, POPOVER_STATE,
} from '../../src/desktop/renderer/shell/content/agent-tools-ui.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const MODULE = 'src/desktop/renderer/shell/content/agent-tools-ui.js';
const PANE = 'src/desktop/renderer/shell/content/agent-detail-content.js';
const CSS = 'src/desktop/renderer/shell/shell.css';
const TEST = 'tests/unit/t0034-popover-anchor-hover.test.ts';

/** Minimal DOM stand-ins: render() really replaces the popover node, so inline styles are dropped unless re-applied. */
class FakeElement {
  attrs: Record<string, string> = {};
  listeners = new Map<string, Array<(event: any) => void>>();
  getAttribute(name: string): string | null { return this.attrs[name] ?? null; }
  closest(selector: string): FakeElement | null {
    return selector.includes('data-popover-action') && this.attrs['data-popover-action'] ? this : null;
  }
  addEventListener(type: string, fn: (event: any) => void): void {
    const list = this.listeners.get(type) ?? [];
    list.push(fn);
    this.listeners.set(type, list);
  }
  removeEventListener(type: string, fn: (event: any) => void): void {
    this.listeners.set(type, (this.listeners.get(type) ?? []).filter((entry) => entry !== fn));
  }
  emit(type: string, event: any = {}): void {
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn({ type, ...event });
  }
}
class FakeAction extends FakeElement {
  constructor(action: string) { super(); this.attrs = { 'data-popover-action': action }; }
}
class FakePopover extends FakeElement {
  style: Record<string, string> = {};
  offsetWidth = 0;
  offsetHeight = 0;
  markup: string;
  constructor(markup: string) { super(); this.markup = markup; }
  click(action: string): void { this.emit('click', { target: new FakeAction(action) }); }
}
class FakePortal extends FakeElement {
  dataset: Record<string, string> = {};
  className = '';
  markup = '';
  child: FakePopover | null = null;
  appendChild(): FakePortal { return this; }
  set innerHTML(value: string) { this.markup = value; this.child = new FakePopover(value); }
  get innerHTML(): string { return this.markup; }
  get firstElementChild(): FakePopover | null { return this.child; }
  replaceChildren(): void { this.child = null; this.markup = ''; }
}

/** Manual clock: cancellation and re-arming are observable without real timers or sleeps. */
function makeClock() {
  let now = 0;
  let seq = 1;
  const timers = new Map<number, { at: number; fn: () => void }>();
  return {
    setTimeout: (fn: () => void, ms: number): number => { const id = seq++; timers.set(id, { at: now + ms, fn }); return id; },
    clearTimeout: (id: number): void => { timers.delete(id); },
    advance(ms: number): void {
      const end = now + ms;
      for (;;) {
        const due = [...timers.entries()].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        now = due[1].at;
        timers.delete(due[0]);
        due[1].fn();
      }
      now = end;
    },
    get pending(): number { return timers.size; },
  };
}

const TOOL = { id: 'primitive.read', name: 'read', verification: 'declared' };
/** Rect near the bottom-right: top must clamp to 592 and left must flip to 8 in an 800x1000 viewport. */
const EDGE_TRIGGER = { getBoundingClientRect: () => ({ top: 790, left: 200, right: 990, bottom: 810, width: 60, height: 20 }) };
const TRIGGER = { getBoundingClientRect: () => ({ top: 700, left: 200, right: 260, bottom: 720, width: 60, height: 20 }) };
const saved: Record<string, any> = {};
let clock: ReturnType<typeof makeClock>;

beforeEach(() => {
  saved.document = (globalThis as any).document;
  saved.window = (globalThis as any).window;
  saved.Element = (globalThis as any).Element;
  (globalThis as any).Element = FakeElement;
  (globalThis as any).document = {
    body: { appendChild: () => undefined },
    createElement: () => new FakePortal(),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  };
  clock = makeClock();
  (globalThis as any).window = {
    innerWidth: 1000, innerHeight: 800,
    setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout,
    addEventListener: () => undefined, removeEventListener: () => undefined,
  };
});
afterEach(() => {
  for (const key of ['document', 'window', 'Element']) (globalThis as any)[key] = saved[key];
});

/** T-0040: the controller publishes the live window node; the portal also holds the guide overlay. */
const popoverOf = (ctrl: ReturnType<typeof createPopoverController>): FakePopover => {
  const popover = (ctrl as any).node as FakePopover | null;
  if (!popover) throw new Error('popover missing');
  return popover;
};
const coords = (popover: FakePopover) => ({ top: popover.style.top, left: popover.style.left });

describe('T-0034 / N1 state changes keep the anchored, clamped position', () => {
  it('show() writes clamped top/left from the trigger rect', () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL, EDGE_TRIGGER, false);
    expect(coords(popoverOf(ctrl))).toEqual({ top: '592px', left: '8px' });
    expect(ctrl.state.mode).toBe(POPOVER_STATE.UNPINNED);
  });

  it('pin → minimize → restore → unpin preserves coordinates across node replacement', () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL, TRIGGER, false);
    const first = popoverOf(ctrl);
    const anchored = coords(first);
    expect(anchored).toEqual({ top: '592px', left: '268px' });

    first.click('pin');
    expect(ctrl.state.mode).toBe(POPOVER_STATE.PINNED);
    const pinned = popoverOf(ctrl);
    expect(pinned).not.toBe(first); // render() really replaced the node
    expect(pinned.markup).toContain('data-popover-state="pinned"');
    expect(coords(pinned)).toEqual(anchored);

    pinned.click('minimize');
    expect(ctrl.state.mode).toBe(POPOVER_STATE.MINIMIZED);
    const minimized = popoverOf(ctrl);
    expect(coords(minimized)).toEqual(anchored);

    minimized.click('minimize');
    expect(ctrl.state.mode).toBe(POPOVER_STATE.PINNED); // restore goes back to pinned
    expect(coords(popoverOf(ctrl))).toEqual(anchored);

    popoverOf(ctrl).click('pin');
    expect(ctrl.state.mode).toBe(POPOVER_STATE.UNPINNED);
    expect(coords(popoverOf(ctrl))).toEqual(anchored);
  });

  it('clamp stays valid after re-render; the stored rect is not the live trigger', () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL, EDGE_TRIGGER, false);
    const anchored = coords(popoverOf(ctrl));
    expect(anchored).toEqual({ top: '592px', left: '8px' });
    popoverOf(ctrl).click('pin');
    expect(coords(popoverOf(ctrl))).toEqual(anchored);
    expect(Number.parseFloat(anchored.top)).toBeLessThanOrEqual(800 - 200 - 8);
    expect(Number.parseFloat(anchored.left)).toBeGreaterThanOrEqual(8);
  });
});

describe('T-0034 / N2 hover delay, cancel and re-enter use one timer', () => {
  it('pointer-out schedules a 120ms close; it does not hide immediately', () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL, TRIGGER, true);
    expect(ctrl.state.mode).toBe(POPOVER_STATE.HOVER);
    expect(clock.pending).toBe(1);
    ctrl.scheduleHoverClose(); // host pointerout / popover pointerleave
    expect(clock.pending).toBe(1); // replaced, not stacked
    expect(ctrl.state.tool).not.toBeNull();
    clock.advance(HOVER_CLOSE_MS - 1);
    expect(ctrl.state.tool).not.toBeNull();
    clock.advance(1);
    expect(ctrl.state.tool).toBeNull();
    expect((ctrl as any).node).toBeNull();
  });

  it('popover pointerenter cancels; pointerleave re-arms the close', () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL, TRIGGER, true);
    const popover = popoverOf(ctrl);
    popover.emit('pointerenter');
    expect(clock.pending).toBe(0);
    clock.advance(1000);
    expect(ctrl.state.tool).not.toBeNull();
    popover.emit('pointerleave');
    expect(clock.pending).toBe(1);
    clock.advance(HOVER_CLOSE_MS);
    expect(ctrl.state.tool).toBeNull();
  });

  it('re-hover cancels a pending close instead of stacking a second lifecycle', () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL, TRIGGER, true);
    ctrl.scheduleHoverClose();
    expect(clock.pending).toBe(1);
    ctrl.show(TOOL, TRIGGER, true); // pointerover on the same/another tool item
    expect(clock.pending).toBe(1);
    clock.advance(HOVER_CLOSE_MS - 1);
    expect(ctrl.state.tool).not.toBeNull();
    popoverOf(ctrl).emit('pointerenter');
    expect(clock.pending).toBe(0);
    clock.advance(1000);
    expect(ctrl.state.tool).not.toBeNull();
  });

  it('hover → pin is reachable and pinned ignores hover-out / pointerleave', () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL, TRIGGER, true);
    const anchored = coords(popoverOf(ctrl));
    ctrl.scheduleHoverClose(); // pointer crosses the 8px dead space
    popoverOf(ctrl).click('pin'); // reaches the popover before the timer fires
    expect(ctrl.state.mode).toBe(POPOVER_STATE.PINNED);
    expect(clock.pending).toBe(0);
    const pinned = popoverOf(ctrl);
    expect(coords(pinned)).toEqual(anchored);
    ctrl.scheduleHoverClose();
    pinned.emit('pointerleave');
    expect(clock.pending).toBe(0);
    clock.advance(1000);
    expect(ctrl.state.tool).not.toBeNull();
  });
});

describe('T-0034 / wiring, single lifecycle and budgets (T-0040 relocated)', () => {
  const src = read(MODULE);
  const controller = read('src/desktop/renderer/shell/content/popover/controller.js');

  it('host pointerout schedules hover close and no longer hides immediately', () => {
    const handler = src.match(/const onPointerOut = \(event\) => \{[\s\S]*?\n  \};/)?.[0] ?? '';
    expect(handler).toContain('popover.scheduleHoverClose()');
    expect(handler).not.toContain('popover.hide()');
    expect(controller).toContain("windowNode.addEventListener('pointerleave', scheduleHoverClose)");
    expect(controller).toContain("windowNode.addEventListener('pointerenter'");
    expect(controller).toContain('cancelClose()');
  });

  it('render() re-applies the anchor after every node replacement', () => {
    const render = controller.match(/function render\(\) \{[\s\S]*?\n  \}/)?.[0] ?? '';
    expect(render).toContain('windowNode = fromMarkup(popoverMarkup(state))');
    expect(render).toContain('place();');
    expect(controller).toContain('trigger?.getBoundingClientRect?.() ?? null');
  });

  it('keeps exactly one popover lifecycle (no shim, no second controller)', () => {
    expect((controller.match(/document\.body\.appendChild\(portal\)/g) ?? []).length).toBe(1);
    expect((src.match(/if \(app\) return app;/g) ?? []).length).toBe(1);
    expect((src.match(/app = createPopoverController\(\);/g) ?? []).length).toBe(1);
    expect((controller.match(/window\.setTimeout/g) ?? []).length).toBe(1); // one close timer, no second lifecycle
  });

  it('module ≤300, pane ≤267, CSS ≤1995, this test ≤400', () => {
    expect(lineCount(MODULE)).toBeLessThanOrEqual(300);
    expect(lineCount(PANE)).toBeLessThanOrEqual(267);
    expect(lineCount(CSS)).toBeLessThanOrEqual(1995);
    expect(lineCount(TEST)).toBeLessThanOrEqual(400);
  });
});
