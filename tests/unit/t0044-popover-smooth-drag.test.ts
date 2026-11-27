import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPopoverController } from '../../src/desktop/renderer/shell/content/agent-tools-ui.js';
import { createFrameScheduler } from '../../src/desktop/renderer/shell/content/popover/frame.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const CONTROLLER = 'src/desktop/renderer/shell/content/popover/controller.js';
const TOOL = { id: 'primitive.read', name: 'read', verification: 'declared' };
const TRIGGER = { getBoundingClientRect: () => ({ top: 100, left: 100, right: 160, bottom: 120, width: 60, height: 20 }) };
const START = { pointerId: 1, button: 0, clientX: 100, clientY: 100 };

/** FakeNode records style writes, pointer capture and every layout read; no jsdom. */
class FakeNode {
  attrs: Record<string, string> = {};
  children: FakeNode[] = [];
  parent: FakeNode | null = null;
  listeners = new Map<string, Array<(event: any) => void>>();
  writes: Array<[string, string]> = [];
  style: Record<string, string>;
  dataset: Record<string, string> = {};
  className = '';
  markup = '';
  removed = false;
  isConnected = true;
  focusCount = 0;
  captured = new Set<number>();
  textContent = '';

  constructor() {
    this.style = new Proxy({} as Record<string, string>, {
      set: (target, prop, value) => {
        this.writes.push([String(prop), String(value)]);
        target[String(prop)] = String(value);
        return true;
      },
    });
  }
  getAttribute(name: string): string | null { return this.attrs[name] ?? null; }
  setAttribute(name: string, value: string): void { this.attrs[name] = value; }
  removeAttribute(name: string): void { delete this.attrs[name]; }
  getBoundingClientRect(): any {
    layoutReads += 1;
    return { left: 0, top: 0, right: 320, bottom: 160, width: 320, height: 160 };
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
    const base = { type, currentTarget: this, preventDefault: () => undefined, stopPropagation: () => undefined, ...event };
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn(base);
  }
  appendChild(child: FakeNode): FakeNode {
    if (child.parent) child.parent.children = child.parent.children.filter((node) => node !== child);
    child.parent = this;
    this.children.push(child);
    return child;
  }
  remove(): void {
    this.removed = true;
    this.isConnected = false;
    if (this.parent) this.parent.children = this.parent.children.filter((node) => node !== this);
  }
  focus(): void { this.focusCount += 1; (globalThis as any).document.activeElement = this; }
  setPointerCapture(id: number): void { this.captured.add(id); }
  hasPointerCapture(id: number): boolean { return this.captured.has(id); }
  releasePointerCapture(id: number): void { this.captured.delete(id); }

  set innerHTML(value: string) {
    this.markup = value;
    this.children = [];
    const stack: FakeNode[] = [this];
    const tags = /<(\/?)(\w+)([^>]*?)(\/?)>/g;
    let match: RegExpExecArray | null;
    while ((match = tags.exec(value)) !== null) {
      if (match[1] === '/') { if (stack.length > 1) stack.pop(); continue; }
      const node = new FakeNode();
      const testid = match[3].match(/data-testid="([^"]+)"/)?.[1];
      const action = match[3].match(/data-popover-action="([^"]+)"/)?.[1];
      if (testid) node.attrs['data-testid'] = testid;
      if (action) node.attrs['data-popover-action'] = action;
      stack[stack.length - 1].appendChild(node);
      if (match[4] !== '/') stack.push(node);
    }
  }
  get innerHTML(): string { return this.markup; }
  get firstElementChild(): FakeNode | null { return this.children[0] ?? null; }

  private findIn(selector: string, nodes: FakeNode[]): FakeNode | null {
    const id = selector.match(/^\[data-testid="([^"]+)"\]$/)?.[1];
    for (const node of nodes) {
      if (id && node.attrs['data-testid'] === id) return node;
      const nested = this.findIn(selector, node.children);
      if (nested) return nested;
    }
    return null;
  }
  querySelector(selector: string): FakeNode | null { return this.findIn(selector, this.children); }
  closest(selector: string): FakeNode | null {
    let node: FakeNode | null = this;
    while (node) {
      for (const part of selector.split(',').map((item) => item.trim())) {
        const id = part.match(/^\[data-testid="([^"]+)"\]$/)?.[1];
        const cls = part.startsWith('.') ? part.slice(1) : null;
        if (id && node.attrs['data-testid'] === id) return node;
        if (cls && (node.attrs['class'] ?? '').split(/\s+/).includes(cls)) return node;
      }
      node = node.parent;
    }
    return null;
  }
}

const saved: Record<string, any> = {};
let documentFake: any;
let frames: Array<{ id: number; cb: () => void }> = [];
let nextFrameId = 1;
let layoutReads = 0;

const pendingFrames = () => frames.length;
const runFrame = (): void => {
  const due = frames;
  frames = [];
  for (const entry of due) entry.cb();
};
const raf = (cb: () => void): number => { const id = nextFrameId++; frames.push({ id, cb }); return id; };
const caf = (id: number): void => { frames = frames.filter((entry) => entry.id !== id); };
const headOf = (ctrl: ReturnType<typeof createPopoverController>): FakeNode => {
  const head = (ctrl as any).node?.querySelector?.('[data-testid="cvn-head"]');
  if (!head) throw new Error('header handle missing');
  return head;
};
const shown = () => {
  const ctrl = createPopoverController();
  ctrl.show(TOOL, TRIGGER, false);
  return ctrl;
};
const positionWrites = (node: FakeNode): Array<[string, string]> => node.writes.filter(([key]) => key === 'left' || key === 'top');

beforeEach(() => {
  saved.document = (globalThis as any).document;
  saved.window = (globalThis as any).window;
  saved.Element = (globalThis as any).Element;
  saved.raf = (globalThis as any).requestAnimationFrame;
  saved.caf = (globalThis as any).cancelAnimationFrame;
  frames = [];
  nextFrameId = 1;
  layoutReads = 0;
  documentFake = {
    body: new FakeNode(),
    createElement: () => new FakeNode(),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    activeElement: null,
  };
  (globalThis as any).document = documentFake;
  (globalThis as any).Element = FakeNode;
  (globalThis as any).window = {
    innerWidth: 1280, innerHeight: 800,
    setTimeout: () => 1, clearTimeout: () => undefined,
    addEventListener: () => undefined, removeEventListener: () => undefined,
  };
  (globalThis as any).requestAnimationFrame = raf;
  (globalThis as any).cancelAnimationFrame = caf;
});
afterEach(() => {
  for (const key of ['document', 'window', 'Element', 'requestAnimationFrame', 'cancelAnimationFrame']) {
    (globalThis as any)[key] = saved[key];
  }
});

describe('T-0044 / frame scheduler: one-shot slot, one commit', () => {
  it('overwrites the slot and coalesces N schedules into one frame callback', () => {
    const commits: number[] = [];
    const scheduler = createFrameScheduler((value: number) => commits.push(value), raf, caf);
    scheduler.schedule(1);
    scheduler.schedule(2);
    scheduler.schedule(3);
    expect(pendingFrames()).toBe(1);
    expect(scheduler.pending).toBe(true);
    runFrame();
    expect(commits).toEqual([3]);
    expect(pendingFrames()).toBe(0);
    expect(scheduler.pending).toBe(false);
  });

  it('flush commits the pending slot synchronously and cancels that frame', () => {
    const commits: number[] = [];
    const scheduler = createFrameScheduler((value: number) => commits.push(value), raf, caf);
    scheduler.schedule(7);
    expect(pendingFrames()).toBe(1);
    scheduler.flush();
    expect(commits).toEqual([7]);
    expect(pendingFrames()).toBe(0);
    scheduler.flush();
    expect(commits).toEqual([7]); // no duplicate commit
  });
});

describe('T-0044 / pointermove only fills the slot; frame boundary writes once', () => {
  it('does not touch position or state until the rAF callback runs', () => {
    const ctrl = shown();
    const head = headOf(ctrl);
    const node = (ctrl as any).node as FakeNode;
    node.writes.length = 0; // discard the static placement done by show()
    expect(positionWrites(node)).toEqual([]);
    const before = ctrl.state.left;

    head.emit('pointerdown', { ...START, target: head });
    head.emit('pointermove', { pointerId: 1, clientX: 120, clientY: 116, target: head });
    expect(pendingFrames()).toBe(1);
    expect(positionWrites(node)).toEqual([]);
    expect(ctrl.state.left).toBe(before);

    runFrame();
    expect(positionWrites(node)).toEqual([['left', '188px'], ['top', '128px']]);
    expect(ctrl.state.left).toBe(188);
    expect(ctrl.state.top).toBe(128);
    expect(head.captured.has(1)).toBe(true);
  });

  it('coalesces three moves into a single last-coordinate commit', () => {
    const ctrl = shown();
    const head = headOf(ctrl);
    const node = (ctrl as any).node as FakeNode;
    node.writes.length = 0; // discard the static placement done by show()
    head.emit('pointerdown', { ...START, target: head });
    head.emit('pointermove', { pointerId: 1, clientX: 120, clientY: 116, target: head });
    head.emit('pointermove', { pointerId: 1, clientX: 140, clientY: 132, target: head });
    head.emit('pointermove', { pointerId: 1, clientX: 160, clientY: 148, target: head });
    expect(pendingFrames()).toBe(1);

    const writesBefore = positionWrites(node).length;
    runFrame();
    const added = positionWrites(node).slice(writesBefore);
    expect(added).toEqual([['left', '228px'], ['top', '160px']]);
    expect(ctrl.state.left).toBe(228);
    expect(ctrl.state.top).toBe(160);
  });

  it('never writes width/height/zIndex or reads layout in the frame path', () => {
    const ctrl = shown();
    const head = headOf(ctrl);
    const node = (ctrl as any).node as FakeNode;
    node.writes.length = 0; // discard the static placement done by show()
    head.emit('pointerdown', { ...START, target: head });
    head.emit('pointermove', { pointerId: 1, clientX: 140, clientY: 132, target: head });
    const before = node.writes.length;
    layoutReads = 0;
    runFrame();
    const added = node.writes.slice(before).map(([key]) => key);
    expect(added).toEqual(['left', 'top']);
    expect(added).not.toContain('width');
    expect(added).not.toContain('height');
    expect(added).not.toContain('zIndex');
    expect(layoutReads).toBe(0);

    const commit = read(CONTROLLER).match(/function commitDrag\([\s\S]*?\n  \}/)?.[0] ?? '';
    expect(commit).not.toMatch(/getBoundingClientRect|offsetWidth|offsetHeight|scrollTop|scrollLeft/);
    expect(commit).not.toMatch(/render\(|innerHTML|appendChild|place\(/);
    expect(commit).not.toMatch(/width|height|zIndex/);
  });
});

describe('T-0044 / final flush and retained behaviors', () => {
  it('flushes the last frame on pointerup before releasing capture', () => {
    const ctrl = shown();
    const head = headOf(ctrl);
    const node = (ctrl as any).node as FakeNode;
    node.writes.length = 0; // discard the static placement done by show()
    head.emit('pointerdown', { ...START, target: head });
    head.emit('pointermove', { pointerId: 1, clientX: 160, clientY: 148, target: head });
    expect(pendingFrames()).toBe(1);
    expect(node.style.left).toBe('168px');

    head.emit('pointerup', { pointerId: 1 });
    expect(pendingFrames()).toBe(0);
    expect(node.style.left).toBe('228px');
    expect(node.style.top).toBe('160px');
    expect(head.captured.has(1)).toBe(false);
    expect(ctrl.state.dragging).toBe(false);
    expect(ctrl.state.suppressedUntil).toBeGreaterThan(Date.now());
    const live = node.querySelector('[data-testid="cvn-live"]') as FakeNode;
    expect(live.textContent).toBe('窗口已移动');
    runFrame(); // cancelled frame must not commit twice
    expect(node.style.left).toBe('228px');
  });

  it('keeps the 3px threshold: sub-threshold move neither moves nor announces', () => {
    const ctrl = shown();
    const head = headOf(ctrl);
    const node = (ctrl as any).node as FakeNode;
    node.writes.length = 0; // discard the static placement done by show()
    head.emit('pointerdown', { ...START, target: head });
    expect(head.captured.has(1)).toBe(true);
    head.emit('pointermove', { pointerId: 1, clientX: 102, clientY: 101, target: head });
    runFrame();
    expect(node.style.left).toBe('168px');
    head.emit('pointerup', { pointerId: 1 });
    expect(head.captured.has(1)).toBe(false);
    expect(ctrl.state.dragging).toBe(false);
    const live = node.querySelector('[data-testid="cvn-live"]') as FakeNode;
    expect(live.textContent).toBe('');
  });

  it('keyboard fallback stays synchronous (16px / 64px) and announces', () => {
    const ctrl = shown();
    const head = headOf(ctrl);
    const node = (ctrl as any).node as FakeNode;
    node.writes.length = 0; // discard the static placement done by show()
    head.emit('keydown', { key: 'ArrowRight', altKey: true, preventDefault: () => undefined, stopPropagation: () => undefined });
    expect(node.style.left).toBe('184px');
    head.emit('keydown', { key: 'ArrowDown', altKey: true, shiftKey: true, preventDefault: () => undefined, stopPropagation: () => undefined });
    expect(node.style.top).toBe('176px');
    expect(pendingFrames()).toBe(0);
    const live = node.querySelector('[data-testid="cvn-live"]') as FakeNode;
    expect(live.textContent).toBe('窗口已移动');
  });

  it('resize also coalesces but writes width/height at its own frame boundary', () => {
    const ctrl = shown();
    const handle = (ctrl as any).node.querySelector('[data-testid="cvn-resize"]') as FakeNode;
    const node = (ctrl as any).node as FakeNode;
    node.writes.length = 0; // discard the static placement done by show()
    handle.emit('pointerdown', { ...START, target: handle });
    handle.emit('pointermove', { pointerId: 1, clientX: 140, clientY: 132, target: handle });
    expect(pendingFrames()).toBe(1);
    runFrame();
    expect(node.style.width).toBe('360px');
    expect(node.style.height).toBe('192px');
    expect(ctrl.state.width).toBe(360);
    expect(ctrl.state.height).toBe(192);
  });
});
