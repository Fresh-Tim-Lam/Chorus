import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createPopoverController, mountAgentTools } from '../../src/desktop/renderer/shell/content/agent-tools-ui.js';

class FakeNode {
  attrs: Record<string, string> = {};
  children: FakeNode[] = [];
  parent: FakeNode | null = null;
  listeners = new Map<string, Array<(event: any) => void>>();
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  className = '';
  markup = '';
  textContent = '';
  isConnected = true;
  removed = false;
  focusCount = 0;
  captured = new Set<number>();
  get content(): FakeNode { return this; }
  getAttribute(name: string): string | null { return this.attrs[name] ?? null; }
  setAttribute(name: string, value: string): void { this.attrs[name] = value; }
  addEventListener(type: string, fn: (event: any) => void): void {
    const list = this.listeners.get(type) ?? [];
    list.push(fn);
    this.listeners.set(type, list);
  }
  removeEventListener(type: string, fn: (event: any) => void): void {
    this.listeners.set(type, (this.listeners.get(type) ?? []).filter((entry) => entry !== fn));
  }
  emit(type: string, event: any = {}): void {
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn({ type, currentTarget: this, preventDefault() {}, stopPropagation() {}, ...event });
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
  getBoundingClientRect(): any { return { left: 100, top: 100, right: 160, bottom: 120, width: 60, height: 20 }; }
  set innerHTML(value: string) {
    this.markup = value;
    this.children = [];
    const stack: FakeNode[] = [this];
    const tags = /<(\/?)(\w+)([^>]*?)(\/?)>/g;
    let match: RegExpExecArray | null;
    while ((match = tags.exec(value)) !== null) {
      if (match[1] === '/') { if (stack.length > 1) stack.pop(); continue; }
      const node = new FakeNode();
      const attrs = match[3];
      const testid = attrs.match(/data-testid="([^"]+)"/)?.[1];
      const action = attrs.match(/data-popover-action="([^"]+)"/)?.[1];
      const id = attrs.match(/\sid="([^"]+)"/)?.[1];
      const label = attrs.match(/aria-labelledby="([^"]+)"/)?.[1];
      const windowId = attrs.match(/data-window-id="([^"]+)"/)?.[1];
      const cls = attrs.match(/class="([^"]+)"/)?.[1];
      // D-252: parse the DOM-level markers so a state-only restore is detectable.
      const state = attrs.match(/data-popover-state="([^"]+)"/)?.[1];
      if (testid) node.attrs['data-testid'] = testid;
      if (action) node.attrs['data-popover-action'] = action;
      if (id) node.attrs['id'] = id;
      if (label) node.attrs['aria-labelledby'] = label;
      if (windowId) node.attrs['data-window-id'] = windowId;
      if (cls) node.attrs['class'] = cls;
      if (state) node.attrs['data-popover-state'] = state;
      if (/\bhidden\b/.test(attrs)) node.attrs['hidden'] = '';
      stack[stack.length - 1].appendChild(node);
      if (match[4] !== '/') stack.push(node);
    }
  }
  get innerHTML(): string { return this.markup; }
  get firstElementChild(): FakeNode | null { return this.children[0] ?? null; }
  private findIn(selector: string, nodes: FakeNode[]): FakeNode | null {
    const testid = selector.match(/^\[data-testid="([^"]+)"\]$/)?.[1];
    const byId = selector.match(/^#(.+)$/)?.[1];
    for (const node of nodes) {
      if (testid && node.attrs['data-testid'] === testid) return node;
      if (byId && node.attrs['id'] === byId) return node;
      const nested = this.findIn(selector, node.children);
      if (nested) return nested;
    }
    return null;
  }
  querySelector(selector: string): FakeNode | null { return this.findIn(selector, this.children); }
  closest(selector: string): FakeNode | null {
    let node: FakeNode | null = this;
    while (node) {
      const attr = selector.match(/^\[([\w-]+)\]$/)?.[1];
      if (attr && node.attrs[attr]) return node;
      node = node.parent;
    }
    return null;
  }
}

const saved: Record<string, any> = {};
let documentFake: any;
let documentListeners = new Map<string, Array<(event: any) => void>>();
let frames: Array<() => void> = [];
const runFrames = () => { const due = frames; frames = []; for (const cb of due) cb(); };
const emitDocument = (type: string, event: any = {}) => {
  for (const fn of [...(documentListeners.get(type) ?? [])]) fn({ type, preventDefault() {}, stopPropagation() {}, ...event });
};
const OWNER = 't0052';
const TOOLS = Array.from({ length: 10 }, (_, index) => ({ id: `tool${index}`, name: `tool-${index}` }));
const TRIGGER = { getBoundingClientRect: () => ({ left: 100, top: 100, right: 160, bottom: 120, width: 60, height: 20 }) };

type Ctrl = ReturnType<typeof createPopoverController>;
const openClick = (ctrl: Ctrl, tool: any, extra: Record<string, any> = {}) =>
  ctrl.open({ toolId: tool.id, tool, trigger: TRIGGER, intent: 'click', ownerId: OWNER, ...extra });
const headOf = (ctrl: Ctrl, id: string) => ctrl.nodeOf(id)!.querySelector('[data-testid="cvn-head"]') as FakeNode;
/** A control click target: closest('[data-popover-action]') resolves to itself. */
const control = (action: string) => Object.assign(new FakeNode(), { attrs: { 'data-popover-action': action } });
/** Portal children that are actual windows, in DOM order (excludes the one aria-live node). */
const domWindows = (ctrl: Ctrl) => ctrl.portal.children.filter((node: FakeNode) => node.attrs['data-testid'] === 'agent-tool-detail');
const domIds = (ctrl: Ctrl) => domWindows(ctrl).map((node: FakeNode) => node.attrs['data-window-id']);

beforeEach(() => {
  saved.document = (globalThis as any).document;
  saved.window = (globalThis as any).window;
  saved.Element = (globalThis as any).Element;
  saved.raf = (globalThis as any).requestAnimationFrame;
  saved.caf = (globalThis as any).cancelAnimationFrame;
  saved.fetch = (globalThis as any).fetch;
  (globalThis as any).fetch = async (url: string) => ({
    ok: true,
    text: async () => JSON.stringify({
      content: url.includes('tools.json')
        ? JSON.stringify({ tools: TOOLS })
        : JSON.stringify({ schema: 'chorus/agent-bindings/v1', agents: {} }),
    }),
  });
  frames = [];
  documentListeners = new Map();
  documentFake = {
    body: new FakeNode(),
    createElement: () => new FakeNode(),
    addEventListener: (type: string, fn: (event: any) => void) => {
      const list = documentListeners.get(type) ?? [];
      list.push(fn);
      documentListeners.set(type, list);
    },
    removeEventListener: (type: string, fn: (event: any) => void) => {
      documentListeners.set(type, (documentListeners.get(type) ?? []).filter((entry) => entry !== fn));
    },
    activeElement: null,
  };
  (globalThis as any).document = documentFake;
  (globalThis as any).Element = FakeNode;
  (globalThis as any).window = {
    innerWidth: 1600, innerHeight: 1200,
    location: { search: '' },
    setTimeout: () => 1, clearTimeout: () => undefined,
    addEventListener: () => undefined, removeEventListener: () => undefined,
  };
  (globalThis as any).requestAnimationFrame = (cb: () => void) => { frames.push(cb); return frames.length; };
  (globalThis as any).cancelAnimationFrame = (id: number) => { frames[id - 1] = () => undefined; };
});
afterEach(() => {
  for (const key of ['document', 'window', 'Element', 'requestAnimationFrame', 'cancelAnimationFrame', 'fetch']) (globalThis as any)[key] = saved[key];
});

describe('T-0052 / ten concurrent windows', () => {
  it('ten explicit clicks yield ten persistent windows with distinct ids, slots and titles', () => {
    const ctrl = createPopoverController();
    const results = TOOLS.map((tool) => openClick(ctrl, tool));
    expect(results.every((result) => result.ok)).toBe(true);
    expect(ctrl.size()).toBe(10);
    const records = ctrl.records();
    expect(new Set(records.map((record) => record.id)).size).toBe(10);
    expect(new Set(records.map((record) => record.windowOrdinal)).size).toBe(10);
    expect(records.map((record) => record.windowOrdinal).sort((left, right) => left - right)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(new Set(records.map((record) => record.titleId)).size).toBe(10);
    expect(records.every((record) => !record.state.minimized)).toBe(true);
    for (const record of records) {
      const node = ctrl.nodeOf(record.id) as FakeNode;
      expect(node.attrs['data-window-id']).toBe(record.id);
      expect(node.attrs['aria-labelledby']).toBe(record.titleId);
      expect(node.querySelector(`#${record.titleId}`)).toBeTruthy();
      expect(node.querySelector('[data-testid="cvn-live"]')).toBeNull();
      expect(ctrl.snapshot().titles).toContain(`${record.state.tool.name} #${record.ordinal}`);
    }
    const liveNodes = ctrl.portal.children.filter((node: FakeNode) => node.dataset?.testid === 'cvn-live');
    expect(liveNodes).toHaveLength(1);
    expect(ctrl.snapshot().size).toBe(10);
    expect(ctrl.snapshot().ids).toHaveLength(10);
  });

  it('the 11th open is refused with reason cap and creates no node or state', () => {
    const ctrl = createPopoverController();
    TOOLS.forEach((tool) => openClick(ctrl, tool));
    const before = ctrl.portal.children.length;
    const refused = openClick(ctrl, { id: 'tool10', name: 'tool-10' });
    expect(refused).toEqual({ ok: false, reason: 'cap', cap: 10 });
    expect(ctrl.size()).toBe(10);
    expect(ctrl.portal.children).toHaveLength(before);
    expect(ctrl.liveText()).toBe('已达 10 个小窗上限，请先关闭一个');
  });

  it('forceNew adds a second instance; replaceId swaps one window and announces', () => {
    const ctrl = createPopoverController();
    TOOLS.slice(0, 3).forEach((tool) => openClick(ctrl, tool));
    const forced = openClick(ctrl, TOOLS[0], { forceNew: true });
    expect(forced.ok).toBe(true);
    expect(forced.id).toBe('tool0#2');
    expect(ctrl.size()).toBe(4);
    expect(ctrl.records().filter((record) => record.toolId === 'tool0').map((record) => record.ordinal)).toEqual([1, 2]);

    const replaced = openClick(ctrl, TOOLS[4], { replaceId: 'tool1#1' });
    expect(replaced.ok).toBe(true);
    expect(ctrl.size()).toBe(4);
    expect(ctrl.getRecord('tool1#1')).toBeNull();
    expect(ctrl.liveText()).toContain('已替换');
    const unknown = openClick(ctrl, TOOLS[5], { replaceId: 'no-such-id' });
    expect(unknown).toEqual({ ok: false, reason: 'no-such-id' });
    expect(ctrl.size()).toBe(4);
  });

  it('dedup activation restores a minimized window in state AND in the DOM', () => {
    const ctrl = createPopoverController();
    const id = openClick(ctrl, TOOLS[0]).id!;
    ctrl.nodeOf(id)!.emit('click', { target: control('minimize') });
    expect(ctrl.getRecord(id)!.state.minimized).toBe(true);
    const shrunk = ctrl.nodeOf(id) as FakeNode;
    expect(shrunk.attrs['data-popover-state']).toBe('minimized');
    expect((shrunk.querySelector('[data-testid="cvn-resize"]') as FakeNode).attrs['hidden']).toBe('');

    const again = openClick(ctrl, TOOLS[0]);
    expect(again.action).toBe('activated');
    expect(again.id).toBe(id);
    expect(ctrl.size()).toBe(1);
    expect(ctrl.getRecord(id)!.state.minimized).toBe(false);
    expect(ctrl.getRecord(id)!.state.lifecycle).toBe('unpinned');

    // D-252 DOM-level assertions: a state-only restore must fail these.
    const restored = ctrl.nodeOf(id) as FakeNode;
    expect(restored).not.toBe(shrunk); // rerender() rebuilt the node from current state
    expect(restored.attrs['data-popover-state']).not.toBe('minimized');
    expect(restored.attrs['data-popover-state']).toBe('unpinned');
    // shell.css:969 hides .cvn-body only while data-popover-state="minimized".
    const body = restored.querySelector('[data-testid="agent-tool-detail-body"]') as FakeNode;
    expect(body).toBeTruthy();
    expect(body.attrs['hidden']).toBeUndefined();
    const handle = restored.querySelector('[data-testid="cvn-resize"]') as FakeNode;
    expect(handle).toBeTruthy();
    expect(handle.attrs['hidden']).toBeUndefined(); // resize handle restored
    // click intent keeps focusHead on the rebuilt head, not the stale one.
    const head = headOf(ctrl, id);
    expect(head.focusCount).toBe(1);
    expect(documentFake.activeElement).toBe(head);
  });
});

describe('T-0052 / isolation, focus, cleanup and the read-only bridge', () => {
  it('close/minimize/drag of one record never mutates another record', () => {
    const ctrl = createPopoverController();
    const a = openClick(ctrl, TOOLS[0]).id!;
    const b = openClick(ctrl, TOOLS[1]).id!;
    const beforeB = { ...ctrl.getRecord(b)!.state };
    const markupB = (ctrl.nodeOf(b) as FakeNode).markup;

    ctrl.nodeOf(a)!.emit('click', { target: Object.assign(new FakeNode(), { attrs: { 'data-popover-action': 'minimize' } }) });
    expect(ctrl.getRecord(b)!.state).toEqual(beforeB);
    expect((ctrl.nodeOf(b) as FakeNode).markup).toBe(markupB);

    const headA = headOf(ctrl, a);
    headA.emit('pointerdown', { pointerId: 1, button: 0, clientX: 100, clientY: 100, target: headA });
    headA.emit('pointermove', { pointerId: 1, clientX: 140, clientY: 140, target: headA });
    runFrames();
    expect(ctrl.getRecord(b)!.state.left).toBe(beforeB.left);
    expect(ctrl.getRecord(b)!.state.top).toBe(beforeB.top);
    expect(ctrl.getRecord(a)!.state.left).not.toBe(beforeB.left);

    ctrl.close(b);
    expect(ctrl.getRecord(a)).not.toBeNull();
    expect(ctrl.ids()).toEqual([a]);
  });

  it('close is idempotent and teardown releases everything', () => {
    const ctrl = createPopoverController();
    const id = openClick(ctrl, TOOLS[0]).id!;
    expect(ctrl.close(id)).toBe(true);
    expect(ctrl.close(id)).toBe(false);
    expect(ctrl.nodeOf(id)).toBeNull();
    expect(ctrl.size()).toBe(0);
    ctrl.teardown();
    expect(ctrl.portal.removed).toBe(true);
  });

  it('the chorusTest=1 seam exposes a read-only snapshot of the one manager', () => {
    (globalThis as any).window.location = { search: '?chorusTest=1' };
    const host = new FakeNode();
    host.attrs['data-testid'] = 'agent-tools';
    const root = new FakeNode();
    root.children.push(host);
    const handle = mountAgentTools(root, 'bridge');
    expect(typeof (globalThis as any).window.__CHORUS_POPOVER__).toBe('function');
    const app = (globalThis as any).window.__CHORUS_POPOVER__();
    expect(typeof app.snapshot).toBe('function');
    expect(app.snapshot()).toMatchObject({ cap: 10, size: 0, ids: [], liveText: '' });
    const result = app.open({ toolId: 'chorus.task', tool: { id: 'chorus.task', name: 'task' }, trigger: TRIGGER, intent: 'click', ownerId: 'l5-bridge', forceNew: true });
    expect(result.ok).toBe(true);
    expect(app.snapshot().size).toBe(1);
    expect(app.snapshot().ids).toEqual([result.id]);
    app.close(result.id); // the L5 bridge owner is independent of any pane mount
    expect(app.size()).toBe(0);
    handle.stop();
  });

  it('closeByOwner is the only mount teardown primitive (no global hide shim)', async () => {
    (globalThis as any).window.location = { search: '?chorusTest=1' };
    const host = new FakeNode();
    host.attrs['data-testid'] = 'agent-tools';
    const root = new FakeNode();
    root.children.push(host);
    const handle = mountAgentTools(root, 'owner');
    await new Promise<void>((resolve) => setTimeout(resolve, 5));
    const app = (globalThis as any).window.__CHORUS_POPOVER__();
    host.emit('click', { target: Object.assign(new FakeNode(), { attrs: { 'data-tool-id': TOOLS[0].id } }) });
    expect(app.size()).toBe(1);
    handle.stop();
    expect(app.size()).toBe(0);
    expect(app.liveText()).toContain('已关闭 1 个小窗');
  });
});

describe('T-0054 / D-253 — DOM order == registry.order and activeId == visually topmost', () => {
  it('the last DOM window is always activeId, including after a background head pointerdown', () => {
    const ctrl = createPopoverController();
    const a = openClick(ctrl, TOOLS[0]).id!;
    const b = openClick(ctrl, TOOLS[1]).id!;
    const c = openClick(ctrl, TOOLS[2]).id!;
    expect(ctrl.ids()).toEqual([a, b, c]);
    expect(domIds(ctrl)).toEqual([a, b, c]);
    expect(domIds(ctrl).at(-1)).toBe(ctrl.snapshot().activeId);

    // beginPointer() activation of a background window must raise DOM and registry together.
    const headA = headOf(ctrl, a);
    headA.emit('pointerdown', { pointerId: 1, button: 0, clientX: 10, clientY: 10, target: headA });
    expect(ctrl.snapshot().activeId).toBe(a);
    expect(ctrl.ids()).toEqual([b, c, a]);
    expect(domIds(ctrl)).toEqual([b, c, a]);
    expect(domIds(ctrl).at(-1)).toBe(a);
  });

  it('a pin/minimize control click on a background window activates it (registry + DOM)', () => {
    const ctrl = createPopoverController();
    const a = openClick(ctrl, TOOLS[0]).id!;
    const b = openClick(ctrl, TOOLS[1]).id!;
    expect(ctrl.snapshot().activeId).toBe(b);

    ctrl.nodeOf(a)!.emit('click', { target: control('pin') });
    expect(ctrl.getRecord(a)!.state.lifecycle).toBe('pinned');
    expect(ctrl.getRecord(b)!.state.lifecycle).toBe('unpinned');
    expect(ctrl.snapshot().activeId).toBe(a);
    expect(ctrl.ids().at(-1)).toBe(a);
    expect(domIds(ctrl)).toEqual(ctrl.ids());
    expect(domIds(ctrl).at(-1)).toBe(a);

    ctrl.nodeOf(b)!.emit('click', { target: control('minimize') });
    expect(ctrl.getRecord(b)!.state.minimized).toBe(true);
    expect(ctrl.snapshot().activeId).toBe(b);
    expect(domIds(ctrl)).toEqual(ctrl.ids());
    expect(domIds(ctrl).at(-1)).toBe(b);
  });

  it('Esc and outside-click target the active window after a background control click', () => {
    const ctrl = createPopoverController();
    const a = openClick(ctrl, TOOLS[0]).id!;
    const b = openClick(ctrl, TOOLS[1]).id!;
    ctrl.nodeOf(a)!.emit('click', { target: control('minimize') });
    expect(ctrl.snapshot().activeId).toBe(a);

    // Outside click closes active (a), not the previously active (b).
    emitDocument('click', { target: new FakeNode() });
    expect(ctrl.getRecord(a)).toBeNull();
    expect(ctrl.getRecord(b)).not.toBeNull();
    expect(ctrl.snapshot().activeId).toBe(b);

    const c = openClick(ctrl, TOOLS[2]).id!;
    ctrl.nodeOf(b)!.emit('click', { target: control('minimize') });
    expect(ctrl.snapshot().activeId).toBe(b);
    emitDocument('keydown', { key: 'Escape' });
    expect(ctrl.getRecord(b)).toBeNull();
    expect(ctrl.getRecord(c)).not.toBeNull();
    expect(ctrl.snapshot().activeId).toBe(c);
    expect(domIds(ctrl)).toEqual(ctrl.ids());
  });
});
