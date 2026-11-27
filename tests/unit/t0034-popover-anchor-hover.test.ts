import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createPopoverController, HOVER_CLOSE_MS, POPOVER_STATE,
} from '../../src/desktop/renderer/shell/content/agent-tools-ui.js';
import { effectiveMode } from '../../src/desktop/renderer/shell/content/popover/state.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const MODULE = 'src/desktop/renderer/shell/content/agent-tools-ui.js';
const PANE = 'src/desktop/renderer/shell/content/agent-detail-content.js';
const CSS = 'src/desktop/renderer/shell/shell.css';
const POPOVER = 'src/desktop/renderer/shell/content/popover/';
const TEST = 'tests/unit/t0034-popover-anchor-hover.test.ts';
const OWNER = 't0034';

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

type Ctrl = ReturnType<typeof createPopoverController>;
/** The new API is open({...}) -> { ok, action, id }; no show(tool,trigger,bool) shim exists. */
const openClick = (ctrl: Ctrl, tool = TOOL, trigger: any = TRIGGER): string => {
  const result = ctrl.open({ toolId: tool.id, tool, trigger, intent: 'click', ownerId: OWNER });
  if (!result.ok || !result.id) throw new Error(`open failed: ${result.reason}`);
  return result.id;
};
const openHover = (ctrl: Ctrl, tool = TOOL, trigger: any = TRIGGER): string => {
  const result = ctrl.open({ toolId: tool.id, tool, trigger, intent: 'hover', ownerId: OWNER });
  if (!result.ok || !result.id) throw new Error(`open failed: ${result.reason}`);
  return result.id;
};
const popoverOf = (ctrl: Ctrl, id: string): FakePopover => {
  const node = ctrl.nodeOf(id) as FakePopover | null;
  if (!node) throw new Error('popover missing');
  return node;
};
const coords = (popover: FakePopover) => ({ top: popover.style.top, left: popover.style.left });

describe('T-0034 / N1 state changes keep the anchored, clamped position', () => {
  it('open(click) writes clamped top/left from the trigger rect', () => {
    const ctrl = createPopoverController();
    const id = openClick(ctrl, TOOL, EDGE_TRIGGER);
    expect(coords(popoverOf(ctrl, id))).toEqual({ top: '632px', left: '8px' });
    expect(effectiveMode(ctrl.getRecord(id)!.state)).toBe(POPOVER_STATE.UNPINNED);
  });

  it('pin → minimize → restore → unpin preserves coordinates across node replacement', () => {
    const ctrl = createPopoverController();
    const id = openClick(ctrl);
    const first = popoverOf(ctrl, id);
    const anchored = coords(first);
    expect(anchored).toEqual({ top: '632px', left: '268px' });

    first.click('pin');
    expect(effectiveMode(ctrl.getRecord(id)!.state)).toBe(POPOVER_STATE.PINNED);
    const pinned = popoverOf(ctrl, id);
    expect(pinned).not.toBe(first); // rerender() really replaced the node
    expect(pinned.markup).toContain('data-popover-state="pinned"');
    expect(coords(pinned)).toEqual(anchored);

    pinned.click('minimize');
    expect(effectiveMode(ctrl.getRecord(id)!.state)).toBe(POPOVER_STATE.MINIMIZED);
    expect(coords(popoverOf(ctrl, id))).toEqual(anchored);

    popoverOf(ctrl, id).click('minimize');
    expect(effectiveMode(ctrl.getRecord(id)!.state)).toBe(POPOVER_STATE.PINNED);
    expect(coords(popoverOf(ctrl, id))).toEqual(anchored);

    popoverOf(ctrl, id).click('pin');
    expect(effectiveMode(ctrl.getRecord(id)!.state)).toBe(POPOVER_STATE.UNPINNED);
    expect(coords(popoverOf(ctrl, id))).toEqual(anchored);
  });

  it('clamp stays valid after re-render; the stored rect is not the live trigger', () => {
    const ctrl = createPopoverController();
    const id = openClick(ctrl, TOOL, EDGE_TRIGGER);
    const anchored = coords(popoverOf(ctrl, id));
    expect(anchored).toEqual({ top: '632px', left: '8px' });
    popoverOf(ctrl, id).click('pin');
    expect(coords(popoverOf(ctrl, id))).toEqual(anchored);
    expect(Number.parseFloat(anchored.top)).toBeLessThanOrEqual(800 - 160 - 8);
    expect(Number.parseFloat(anchored.left)).toBeGreaterThanOrEqual(8);
  });
});

describe('T-0034 / N2 hover delay, cancel and re-enter use one timer per record', () => {
  it('pointer-out schedules a 120ms close; it does not hide immediately', () => {
    const ctrl = createPopoverController();
    const id = openHover(ctrl);
    expect(effectiveMode(ctrl.getRecord(id)!.state)).toBe(POPOVER_STATE.HOVER);
    expect(clock.pending).toBe(1);
    ctrl.scheduleHoverClose(OWNER);
    expect(clock.pending).toBe(1); // replaced, not stacked
    expect(ctrl.getRecord(id)).not.toBeNull();
    clock.advance(HOVER_CLOSE_MS - 1);
    expect(ctrl.getRecord(id)).not.toBeNull();
    clock.advance(1);
    expect(ctrl.getRecord(id)).toBeNull();
    expect(ctrl.nodeOf(id)).toBeNull();
  });

  it('popover pointerenter cancels; pointerleave re-arms the close', () => {
    const ctrl = createPopoverController();
    const id = openHover(ctrl);
    const popover = popoverOf(ctrl, id);
    popover.emit('pointerenter');
    expect(clock.pending).toBe(0);
    clock.advance(1000);
    expect(ctrl.getRecord(id)).not.toBeNull();
    popover.emit('pointerleave');
    expect(clock.pending).toBe(1);
    clock.advance(HOVER_CLOSE_MS);
    expect(ctrl.getRecord(id)).toBeNull();
  });

  it('re-hover cancels a pending close instead of stacking a second lifecycle', () => {
    const ctrl = createPopoverController();
    openHover(ctrl);
    ctrl.scheduleHoverClose(OWNER);
    expect(clock.pending).toBe(1);
    const again = ctrl.open({ toolId: TOOL.id, tool: TOOL, trigger: TRIGGER, intent: 'hover', ownerId: OWNER });
    expect(again.action).toBe('activated'); // dedup, no second record / ordinal
    expect(clock.pending).toBe(1);
    clock.advance(HOVER_CLOSE_MS - 1);
    expect(ctrl.size()).toBe(1);
    popoverOf(ctrl, again.id!).emit('pointerenter');
    expect(clock.pending).toBe(0);
    clock.advance(1000);
    expect(ctrl.size()).toBe(1);
  });

  it('hover → pin is reachable and pinned ignores hover-out / pointerleave', () => {
    const ctrl = createPopoverController();
    const id = openHover(ctrl);
    const anchored = coords(popoverOf(ctrl, id));
    ctrl.scheduleHoverClose(OWNER);
    popoverOf(ctrl, id).click('pin');
    expect(effectiveMode(ctrl.getRecord(id)!.state)).toBe(POPOVER_STATE.PINNED);
    expect(clock.pending).toBe(0);
    const pinned = popoverOf(ctrl, id);
    expect(coords(pinned)).toEqual(anchored);
    ctrl.scheduleHoverClose(OWNER);
    pinned.emit('pointerleave');
    expect(clock.pending).toBe(0);
    clock.advance(1000);
    expect(ctrl.getRecord(id)).not.toBeNull();
  });
});

describe('T-0034 / wiring, single lifecycle and budgets (T-0040 relocated)', () => {
  const src = read(MODULE);
  const windowNode = read(`${POPOVER}window-node.js`);
  const allModules = [
    ...readdirSync(path.join(repoRoot, POPOVER)).filter((file) => file.endsWith('.js')),
    ...readdirSync(path.join(repoRoot, POPOVER, 'tools')).filter((file) => file.endsWith('.js')).map((file) => `tools/${file}`),
  ];

  it('host pointerout calls scheduleHoverClose(ownerId); per-record pointer wiring lives in window-node.js', () => {
    const handler = src.match(/const onPointerOut = \(event\) => \{[\s\S]*?\n  \};/)?.[0] ?? '';
    expect(handler).toContain('popover.scheduleHoverClose(ownerId)');
    expect(handler).not.toContain('popover.hide()');
    expect(windowNode).toContain("addEventListener('pointerleave'");
    expect(windowNode).toContain("addEventListener('pointerenter'");
    expect(read(`${POPOVER}manager.js`)).toContain('cancelClose(');
  });

  it('window-node.js re-applies the anchor after every node replacement', () => {
    expect(windowNode).toContain('popoverMarkup(record)');
    expect(windowNode).toContain('function place(target = record)');
    expect(read(`${POPOVER}interactions.js`)).toContain('ctx.place(record)');
    expect(read(`${POPOVER}manager.js`)).toContain('trigger?.getBoundingClientRect?.() ?? null');
  });

  it('keeps exactly one popover lifecycle and one timer (no shim, no second controller)', () => {
    const manager = read(`${POPOVER}manager.js`);
    expect((manager.match(/document\.body\.appendChild\(portal\)/g) ?? []).length).toBe(1);
    expect((src.match(/if \(app\) return app;/g) ?? []).length).toBe(1);
    expect((src.match(/app = createPopoverController\(\);/g) ?? []).length).toBe(1);
    const timers = allModules.reduce((total, file) => total + (read(`${POPOVER}${file}`).match(/window\.setTimeout/g) ?? []).length, 0);
    expect(timers).toBe(1); // the single hover-close timer lives in manager.js
    expect((manager.match(/live\.dataset\.testid = 'cvn-live'/g) ?? []).length).toBe(1); // one portal-level live node
  });

  it('module ≤300, tools module ≤182, pane ≤267, CSS ≤1989, this test ≤400', () => {
    for (const file of allModules) expect(lineCount(`${POPOVER}${file}`)).toBeLessThanOrEqual(300);
    expect(lineCount(MODULE)).toBeLessThanOrEqual(182);
    expect(lineCount(PANE)).toBeLessThanOrEqual(267);
    expect(lineCount(CSS)).toBeLessThanOrEqual(1989);
    expect(lineCount(TEST)).toBeLessThanOrEqual(400);
  });
});
