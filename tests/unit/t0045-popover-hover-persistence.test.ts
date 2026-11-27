import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPopoverController, mountAgentTools } from '../../src/desktop/renderer/shell/content/agent-tools-ui.js';
import { createPopoverState, transition } from '../../src/desktop/renderer/shell/content/popover/state.js';
import { toolDetailMarkup } from '../../src/desktop/renderer/shell/content/popover/markup.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const MODULE = 'src/desktop/renderer/shell/content/agent-tools-ui.js';
const TEST = 'tests/unit/t0045-popover-hover-persistence.test.ts';
const POPOVER = 'src/desktop/renderer/shell/content/popover/';

/** One fake node serves the controller portal and the mount host; render() replaces nodes by identity. */
class FakeNode {
  attrs: Record<string, string> = {};
  listeners = new Map<string, Array<(event: any) => void>>();
  children: FakeNode[] = [];
  parent: FakeNode | null = null;
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  markup = '';
  isConnected = true;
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
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn({ type, ...event });
  }
  appendChild(child: FakeNode): FakeNode { child.parent = this; this.children.push(child); return this; }
  remove(): void {
    this.isConnected = false;
    if (this.parent) this.parent.children = this.parent.children.filter((child) => child !== this);
  }
  focus(): void { /* no document focus in this harness */ }
  getBoundingClientRect(): any { return { left: 200, top: 700, right: 260, bottom: 720, width: 60, height: 20 }; }
  closest(selector: string): FakeNode | null {
    const id = selector.match(/^\[([\w-]+)\]$/)?.[1];
    return id && this.attrs[id] ? this : null;
  }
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
  set innerHTML(html: string) {
    this.markup = html;
    this.children = [];
    const node = new FakeNode();
    node.markup = html;
    const state = html.match(/data-tools-state="([^"]*)"/)?.[1];
    if (state) node.attrs['data-tools-state'] = state;
    this.children.push(node);
  }
  get innerHTML(): string { return this.markup; }
  get firstElementChild(): FakeNode | null { return this.children[0] ?? null; }
}

/** Manual clock: re-arming and cancellation are observable without real timers or sleeps. */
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

const TOOL_A = { id: 'primitive.read', name: 'first-tool' };
const TOOL_B = { id: 'primitive.write', name: 'second-tool' };
const TRIGGER_A = new FakeNode();
const TRIGGER_B = new FakeNode();
const saved: Record<string, any> = {};
let clock: ReturnType<typeof makeClock>;
let documentFake: any;

beforeEach(() => {
  saved.document = (globalThis as any).document;
  saved.window = (globalThis as any).window;
  saved.Element = (globalThis as any).Element;
  saved.fetch = (globalThis as any).fetch;
  (globalThis as any).Element = FakeNode;
  clock = makeClock();
  documentFake = {
    body: new FakeNode(),
    createElement: () => new FakeNode(),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  };
  (globalThis as any).document = documentFake;
  (globalThis as any).window = {
    innerWidth: 1000, innerHeight: 800,
    setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout,
    addEventListener: () => undefined, removeEventListener: () => undefined,
  };
  (globalThis as any).fetch = async (url: string) => ({
    ok: true,
    text: async () => JSON.stringify({
      content: url.includes('tools.json')
        ? JSON.stringify({ tools: [TOOL_A, TOOL_B] })
        : JSON.stringify({ schema: 'chorus/agent-bindings/v1', agents: {} }),
    }),
  });
});
afterEach(() => {
  for (const key of ['document', 'window', 'Element', 'fetch']) (globalThis as any)[key] = saved[key];
});

/** The portal is process-wide; the live window is its last child (render removes before append). */
const win = (): FakeNode | null => documentFake.body.children[0]?.children.at(-1) ?? null;
const shownTitle = (node: FakeNode): string => node.markup;

/** Mount the real host once and flush the read-only load so indexTools(registry) knows both tools. */
async function mounted() {
  const host = new FakeNode();
  host.attrs['data-testid'] = 'agent-tools';
  const root = new FakeNode();
  root.children.push(host);
  const handle = mountAgentTools(root, 'agent');
  await new Promise<void>((resolve) => setTimeout(resolve, 5));
  const button = (tool: typeof TOOL_A): FakeNode => { const node = new FakeNode(); node.attrs['data-tool-id'] = tool.id; return node; };
  const click = (node: FakeNode) => host.emit('click', { target: node });
  const over = (node: FakeNode) => host.emit('pointerover', { target: node });
  const out = (node: FakeNode) => host.emit('pointerout', { target: node });
  return { handle, button, click, over, out };
}

describe('T-0045 / D-244 persistent windows survive unrelated hover', () => {
  it('unpinned: no close timer, no content replacement, no lifecycle change', async () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL_A, TRIGGER_A, false);
    const first = ctrl.node as FakeNode;
    const snapshot = shownTitle(first);
    const left = first.style.left;
    const top = first.style.top;
    ctrl.show(TOOL_B, TRIGGER_B, true);
    expect(ctrl.state.tool).toBe(TOOL_A);
    expect(ctrl.state.mode).toBe('unpinned');
    expect(ctrl.node).toBe(first);
    expect(shownTitle(ctrl.node!)).toBe(snapshot);
    expect((ctrl.node as FakeNode).style.left).toBe(left);
    expect((ctrl.node as FakeNode).style.top).toBe(top);
    expect(clock.pending).toBe(0);
    clock.advance(1000);
    expect(ctrl.state.tool).toBe(TOOL_A);
  });

  it('pinned: hover of another tool cannot downgrade, replace or re-arm close', async () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL_A, TRIGGER_A, false);
    (ctrl.node as FakeNode).emit('click', { target: Object.assign(new FakeNode(), { attrs: { 'data-popover-action': 'pin' } }) });
    expect(ctrl.state.mode).toBe('pinned');
    const pinned = ctrl.node as FakeNode;
    const snapshot = shownTitle(pinned);
    ctrl.show(TOOL_B, TRIGGER_B, true);
    expect(ctrl.state.mode).toBe('pinned');
    expect(ctrl.state.tool).toBe(TOOL_A);
    expect(ctrl.node).toBe(pinned);
    expect(shownTitle(ctrl.node!)).toBe(snapshot);
    expect(clock.pending).toBe(0);
    clock.advance(1000);
    expect(ctrl.state.tool).toBe(TOOL_A);
  });

  it('minimized: unknown hover cannot restore, replace or schedule close', async () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL_A, TRIGGER_A, false);
    (ctrl.node as FakeNode).emit('click', { target: Object.assign(new FakeNode(), { attrs: { 'data-popover-action': 'minimize' } }) });
    expect(ctrl.state.mode).toBe('minimized');
    const minimized = ctrl.node as FakeNode;
    ctrl.show(TOOL_B, TRIGGER_B, true);
    ctrl.scheduleHoverClose();
    minimized.emit('pointerleave');
    expect(ctrl.state.mode).toBe('minimized');
    expect(ctrl.state.tool).toBe(TOOL_A);
    expect(ctrl.node).toBe(minimized);
    expect(clock.pending).toBe(0);
  });

  it('a minimized hover-lifecycle window is not re-armed by pointerleave', async () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL_A, TRIGGER_A, true);
    (ctrl.node as FakeNode).emit('click', { target: Object.assign(new FakeNode(), { attrs: { 'data-popover-action': 'minimize' } }) });
    expect(ctrl.state.mode).toBe('minimized');
    expect(clock.pending).toBe(0);
    ctrl.scheduleHoverClose();
    expect(clock.pending).toBe(0);
    clock.advance(1000);
    expect(ctrl.state.tool).toBe(TOOL_A);
  });

  it('even an unresolved tool id cannot hide a persistent window', async () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL_A, TRIGGER_A, false);
    ctrl.show(undefined, TRIGGER_B, true);
    expect(ctrl.state.tool).toBe(TOOL_A);
    expect(clock.pending).toBe(0);
  });
});

describe('T-0045 / hover preview and explicit click replacement still work', () => {
  it('hover opens a preview only when no persistent window exists', async () => {
    const ctrl = createPopoverController();
    expect(ctrl.state.tool).toBeNull();
    expect((ctrl as any).isPersistent()).toBe(false);
    ctrl.show(TOOL_A, TRIGGER_A, true);
    expect(ctrl.state.tool).toBe(TOOL_A);
    expect(ctrl.state.mode).toBe('hover');
    expect(clock.pending).toBe(1); // preview still arms the 120ms close
  });

  it('hovering another tool while a preview is live replaces the preview', async () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL_A, TRIGGER_A, true);
    const first = ctrl.node;
    ctrl.show(TOOL_B, TRIGGER_B, true);
    expect(ctrl.state.tool).toBe(TOOL_B);
    expect(ctrl.node).not.toBe(first);
    expect(clock.pending).toBe(1);
  });

  it('click explicitly replaces content even while pinned', async () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL_A, TRIGGER_A, false);
    (ctrl.node as FakeNode).emit('click', { target: Object.assign(new FakeNode(), { attrs: { 'data-popover-action': 'pin' } }) });
    ctrl.show(TOOL_B, TRIGGER_B, false);
    expect(ctrl.state.tool).toBe(TOOL_B);
    expect(ctrl.state.mode).toBe('unpinned');
    expect(shownTitle(ctrl.node!)).toContain('second-tool');
    expect(clock.pending).toBe(0);
  });
});

describe('T-0045 / mount wiring and verify removal', () => {
  it('idle hover previews; persistent windows ignore other buttons; click still replaces', async () => {
    const { handle, button, click, over, out } = await mounted();
    try {
      // No persistent window: hover creates a 120ms preview.
      expect(win()).toBeNull();
      const first = button(TOOL_A);
      over(first);
      expect(shownTitle(win()!)).toContain('first-tool');
      expect(clock.pending).toBe(1);

      // Pin makes it persistent; unrelated hover/leave must not close, replace or re-arm.
      (win()!).emit('click', { target: Object.assign(new FakeNode(), { attrs: { 'data-popover-action': 'pin' } }) });
      expect(clock.pending).toBe(0);
      const before = shownTitle(win()!);
      const other = button(TOOL_B);
      over(other);
      out(other);
      expect(shownTitle(win()!)).toBe(before);
      expect(win()!.markup).toContain('first-tool');
      expect(clock.pending).toBe(0);

      // Explicit click is the only way to replace the pinned content.
      click(other);
      expect(shownTitle(win()!)).toContain('second-tool');
    } finally {
      handle.stop();
    }
  });

  it('no verify markup, action, state flag or CSS rule survives', () => {
    const src = read(MODULE);
    const over = src.match(/const onPointerOver = \(event\) => \{[\s\S]*?\n  \};/)?.[0] ?? '';
    const out = src.match(/const onPointerOut = \(event\) => \{[\s\S]*?\n  \};/)?.[0] ?? '';
    expect(over).toContain('popover.isPersistent()');
    expect(out).toContain('!popover.isPersistent()');
    // D-251 / D-245: the guard is corrected to the real intent, not weakened. The retired
    // claim token is permitted ONLY as one named sanitization constant in markup.js (used
    // solely for stripping); every other occurrence in the three guarded files still fails.
    const CLAIM = 'runtime-verified';
    const DECLARATION = `const FORBIDDEN_CLAIM = '${CLAIM}';`;
    const markup = read(`${POPOVER}markup.js`);
    expect(markup.split(DECLARATION)).toHaveLength(2); // exactly one declaration, exactly one literal
    expect(markup.match(/runtime-verified/g) ?? []).toHaveLength(1); // no second token source / concatenation
    for (const line of markup.split(/\r?\n/)) {
      if (!line.includes('FORBIDDEN_CLAIM')) continue;
      expect(line).not.toMatch(/cvn-|<div|data-testid|return\s*`/); // never interpolated into DOM markup
    }
    for (const file of ['markup.js', 'controller.js', 'state.js']) {
      const source = read(`${POPOVER}${file}`);
      const guarded = file === 'markup.js' ? source.replace(DECLARATION, '') : source;
      expect(guarded).not.toMatch(/verify|核验|verified/);
      expect(guarded).not.toMatch(/verify-top-btn|data-popover-action=["'][^"']*verify|state\.verified|\.verified\b/);
    }
    // A bare positive claim is dropped, never rewritten into a positive 声称.
    for (const tool of [{ description: `${CLAIM}` }, { description: `未 ${CLAIM}` }, { name: `${CLAIM}` }]) {
      const html = toolDetailMarkup(tool);
      expect(html).not.toContain(CLAIM);
      if (tool.description === CLAIM) expect(html).not.toContain('运行验证');
    }
    expect(transition(createPopoverState(), 'verify' as any)).toEqual(createPopoverState());
    expect(read('src/desktop/renderer/shell/shell.css')).not.toContain('.cvn-btn.is-on');
  });

  it('budgets: controller ≤295, modules ≤300, content/.js 10/10, shell.css ≤1992, this test ≤400', () => {
    expect(lineCount(`${POPOVER}controller.js`)).toBeLessThanOrEqual(295);
    for (const file of ['frame.js', 'geometry.js', 'state.js', 'markup.js', 'controller.js']) {
      expect(lineCount(`${POPOVER}${file}`)).toBeLessThanOrEqual(300);
    }
    expect(readdirSync(path.join(repoRoot, 'src/desktop/renderer/shell/content')).filter((file) => file.endsWith('.js'))).toHaveLength(10);
    expect(lineCount('src/desktop/renderer/shell/shell.css')).toBeLessThanOrEqual(1992);
    expect(lineCount(TEST)).toBeLessThanOrEqual(400);
  });
});
