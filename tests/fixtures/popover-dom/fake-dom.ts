/**
 * Shared fake-DOM harness for popover unit tests (no jsdom).
 *
 * Extracted for T-0080 / D-274 so the drag-gate suite and the smooth-drag suite can share one
 * faithful-enough DOM double instead of duplicating ~100 lines in each test file (tests ≤400).
 * This is test scaffolding, NOT a runtime module: nothing under src/ may import it.
 *
 * Behavioural contract (what the popover modules actually rely on):
 *   - innerHTML parses tags into a child tree, carrying data-testid / data-popover-action;
 *   - querySelector supports only `[data-testid="x"]`; closest() supports that plus `.class`;
 *   - emit() dispatches to every listener with a normalised event object;
 *   - pointer capture is tracked per pointerId;
 *   - style/dataset are plain records (position writes are observable).
 */

export class FakeNode {
  attrs: Record<string, string> = {};
  children: FakeNode[] = [];
  parent: FakeNode | null = null;
  listeners = new Map<string, Array<(event: any) => void>>();
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  className = '';
  markup = '';
  removed = false;
  isConnected = true;
  focusCount = 0;
  captured = new Set<number>();
  textContent = '';

  getAttribute(name: string): string | null { return this.attrs[name] ?? null; }
  setAttribute(name: string, value: string): void { this.attrs[name] = value; }
  removeAttribute(name: string): void { delete this.attrs[name]; }
  getBoundingClientRect(): any { return { left: 0, top: 0, right: 320, bottom: 160, width: 320, height: 160 }; }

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

/** Deterministic frame + timer doubles with explicit firing points. */
export interface Harness {
  documentFake: any;
  frames: Array<{ id: number; cb: () => void }>;
  timers: Array<{ id: number; cb: () => void; delay: number }>;
  runFrame: () => void;
  fireTimers: () => void;
  install: () => void;
  restore: () => void;
}

/**
 * Installs global document/window/Element/rAF doubles. Call `install()` in beforeEach and
 * `restore()` in afterEach. `fireTimers()` drains the queued close timers in order.
 */
export function createHarness(): Harness {
  const saved: Record<string, any> = {};
  const state = { frames: [] as Array<{ id: number; cb: () => void }>, timers: [] as Array<{ id: number; cb: () => void; delay: number }> };
  let nextFrameId = 1;
  let nextTimerId = 1;

  const runFrame = (): void => { const due = state.frames; state.frames = []; for (const entry of due) entry.cb(); };
  const fireTimers = (): void => { const due = state.timers; state.timers = []; for (const entry of due) entry.cb(); };
  const raf = (cb: () => void): number => { const id = nextFrameId++; state.frames.push({ id, cb }); return id; };
  const caf = (id: number): void => { state.frames = state.frames.filter((entry) => entry.id !== id); };
  const setTimeoutFake = (cb: () => void, delay = 0): number => { const id = nextTimerId++; state.timers.push({ id, cb, delay }); return id; };
  const clearTimeoutFake = (id: number): void => { state.timers = state.timers.filter((entry) => entry.id !== id); };

  const documentFake = {
    body: new FakeNode(),
    createElement: () => new FakeNode(),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    activeElement: null as any,
  };

  return {
    documentFake,
    get frames() { return state.frames; },
    get timers() { return state.timers; },
    runFrame,
    fireTimers,
    install() {
      state.frames = [];
      state.timers = [];
      nextFrameId = 1;
      nextTimerId = 1;
      saved.document = (globalThis as any).document;
      saved.window = (globalThis as any).window;
      saved.Element = (globalThis as any).Element;
      saved.raf = (globalThis as any).requestAnimationFrame;
      saved.caf = (globalThis as any).cancelAnimationFrame;
      (globalThis as any).document = documentFake;
      (globalThis as any).Element = FakeNode;
      (globalThis as any).window = {
        innerWidth: 1280, innerHeight: 800,
        setTimeout: setTimeoutFake, clearTimeout: clearTimeoutFake,
        addEventListener: () => undefined, removeEventListener: () => undefined,
      };
      (globalThis as any).requestAnimationFrame = raf;
      (globalThis as any).cancelAnimationFrame = caf;
    },
    restore() {
      for (const key of ['document', 'window', 'Element', 'requestAnimationFrame', 'cancelAnimationFrame']) (globalThis as any)[key] = saved[key];
    },
  };
}
