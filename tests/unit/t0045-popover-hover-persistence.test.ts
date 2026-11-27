import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPopoverController, mountAgentTools } from '../../src/desktop/renderer/shell/content/agent-tools-ui.js';
import { createPopoverState, transition } from '../../src/desktop/renderer/shell/content/popover/state.js';
import { toolDetailMarkup } from '../../src/desktop/renderer/shell/content/popover/markup.js';
import { isPersistent } from '../../src/desktop/renderer/shell/content/popover/registry.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const MODULE = 'src/desktop/renderer/shell/content/agent-tools-ui.js';
const TEST = 'tests/unit/t0045-popover-hover-persistence.test.ts';
const POPOVER = 'src/desktop/renderer/shell/content/popover/';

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
  emit(type: string, event: any = {}): void { for (const fn of [...(this.listeners.get(type) ?? [])]) fn({ type, ...event }); }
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
const OWNER = 't0045';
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

/** The portal owns one live node plus N windows; the live window is the last .cvn-win child. */
const win = (): FakeNode | null => {
  const portal = documentFake.body.children[0];
  const windows = (portal?.children ?? []).filter((node: FakeNode) => node.markup.includes('class="cvn-win"'));
  return windows.at(-1) ?? null;
};
const shownTitle = (node: FakeNode): string => node.markup;
type Ctrl = ReturnType<typeof createPopoverController>;
const clickOpen = (ctrl: Ctrl, tool: any, trigger: any = new FakeNode()) =>
  ctrl.open({ toolId: tool.id, tool, trigger, intent: 'click', ownerId: OWNER });
const hoverOpen = (ctrl: Ctrl, tool: any, trigger: any = new FakeNode()) =>
  ctrl.open({ toolId: tool.id, tool, trigger, intent: 'hover', ownerId: OWNER });
const actionClick = (ctrl: Ctrl, id: string, action: string) =>
  ctrl.nodeOf(id)!.emit('click', { target: Object.assign(new FakeNode(), { attrs: { 'data-popover-action': action } }) });

async function mounted(agentId = 'agent') {
  const host = new FakeNode();
  host.attrs['data-testid'] = 'agent-tools';
  const root = new FakeNode();
  root.children.push(host);
  const handle = mountAgentTools(root, agentId);
  await new Promise<void>((resolve) => setTimeout(resolve, 5));
  const button = (tool: typeof TOOL_A): FakeNode => { const node = new FakeNode(); node.attrs['data-tool-id'] = tool.id; return node; };
  const click = (node: FakeNode) => host.emit('click', { target: node });
  const over = (node: FakeNode) => host.emit('pointerover', { target: node });
  const out = (node: FakeNode) => host.emit('pointerout', { target: node });
  return { handle, button, click, over, out };
}

describe('T-0045 / D-244 persistent windows survive unrelated hover (now per-record)', () => {
  it('unpinned: no close timer, no content replacement, no lifecycle change', () => {
    const ctrl = createPopoverController();
    const result = clickOpen(ctrl, TOOL_A, TRIGGER_A);
    const id = result.id!;
    const record = ctrl.getRecord(id)!;
    expect(isPersistent(record)).toBe(true);
    expect(ctrl.isPersistent()).toBe(true);
    const first = ctrl.nodeOf(id) as FakeNode;
    const snapshot = shownTitle(first);
    const left = first.style.left;
    const top = first.style.top;
    const rejected = hoverOpen(ctrl, TOOL_B, TRIGGER_B);
    expect(rejected).toEqual({ ok: false, reason: 'persistent-owned' });
    expect(ctrl.size()).toBe(1);
    expect(ctrl.nodeOf(id)).toBe(first);
    expect(isPersistent(ctrl.getRecord(id)!)).toBe(true);
    expect(shownTitle(ctrl.nodeOf(id) as FakeNode)).toBe(snapshot);
    expect((ctrl.nodeOf(id) as FakeNode).style.left).toBe(left);
    expect((ctrl.nodeOf(id) as FakeNode).style.top).toBe(top);
    expect(clock.pending).toBe(0);
    clock.advance(1000);
    expect(ctrl.getRecord(id)).not.toBeNull();
  });

  it('pinned: hover of another tool cannot downgrade, replace or re-arm close', () => {
    const ctrl = createPopoverController();
    const id = clickOpen(ctrl, TOOL_A, TRIGGER_A).id!;
    actionClick(ctrl, id, 'pin');
    expect(ctrl.getRecord(id)!.state.lifecycle).toBe('pinned');
    const pinned = ctrl.nodeOf(id) as FakeNode;
    const snapshot = shownTitle(pinned);
    expect(hoverOpen(ctrl, TOOL_B, TRIGGER_B).reason).toBe('persistent-owned');
    expect(ctrl.nodeOf(id)).toBe(pinned);
    expect(shownTitle(ctrl.nodeOf(id) as FakeNode)).toBe(snapshot);
    expect(clock.pending).toBe(0);
    clock.advance(1000);
    expect(ctrl.getRecord(id)).not.toBeNull();
  });

  it('minimized: unknown hover cannot restore, replace or schedule close', () => {
    const ctrl = createPopoverController();
    const id = clickOpen(ctrl, TOOL_A, TRIGGER_A).id!;
    actionClick(ctrl, id, 'minimize');
    expect(ctrl.getRecord(id)!.state.minimized).toBe(true);
    expect(isPersistent(ctrl.getRecord(id)!)).toBe(true);
    const minimized = ctrl.nodeOf(id) as FakeNode;
    expect(hoverOpen(ctrl, TOOL_B, TRIGGER_B).reason).toBe('persistent-owned');
    ctrl.scheduleHoverClose(OWNER);
    minimized.emit('pointerleave');
    expect(ctrl.nodeOf(id)).toBe(minimized);
    expect(clock.pending).toBe(0);
  });

  it('a minimized hover-lifecycle window is still persistent and never re-armed', () => {
    const ctrl = createPopoverController();
    const id = hoverOpen(ctrl, TOOL_A, TRIGGER_A).id!;
    actionClick(ctrl, id, 'minimize');
    expect(ctrl.getRecord(id)!.state.minimized).toBe(true);
    expect(isPersistent(ctrl.getRecord(id)!)).toBe(true);
    expect(clock.pending).toBe(0);
    ctrl.scheduleHoverClose(OWNER);
    expect(clock.pending).toBe(0);
    clock.advance(1000);
    expect(ctrl.getRecord(id)).not.toBeNull();
  });

  it('an unresolved tool id cannot hide a persistent window', () => {
    const ctrl = createPopoverController();
    const id = clickOpen(ctrl, TOOL_A, TRIGGER_A).id!;
    expect(ctrl.open({ toolId: 'unknown', tool: undefined, trigger: TRIGGER_B, intent: 'hover', ownerId: OWNER }))
      .toEqual({ ok: false, reason: 'no-tool' });
    expect(ctrl.getRecord(id)).not.toBeNull();
    expect(clock.pending).toBe(0);
  });
});

describe('T-0045 / hover preview and explicit click still work', () => {
  it('hover opens a preview only when no persistent window exists', () => {
    const ctrl = createPopoverController();
    expect(ctrl.size()).toBe(0);
    expect(ctrl.isPersistent()).toBe(false);
    const id = hoverOpen(ctrl, TOOL_A, TRIGGER_A).id!;
    expect(isPersistent(ctrl.getRecord(id)!)).toBe(false);
    expect(ctrl.size()).toBe(1);
    expect(clock.pending).toBe(1);
  });

  it('hovering another tool while a preview is live recycles that preview', () => {
    const ctrl = createPopoverController();
    const first = hoverOpen(ctrl, TOOL_A, TRIGGER_A).id!;
    const nodeFirst = ctrl.nodeOf(first);
    const next = hoverOpen(ctrl, TOOL_B, TRIGGER_B);
    expect(next.ok).toBe(true);
    expect(next.id).not.toBe(first);
    expect(ctrl.getRecord(first)).toBeNull();
    expect(ctrl.nodeOf(first)).toBeNull();
    expect(ctrl.nodeOf(next.id!)).not.toBe(nodeFirst);
    expect(clock.pending).toBe(1);
  });

  it('click on a different tool creates a persistent window (N1: 10 clicks = 10 persistent)', () => {
    const ctrl = createPopoverController();
    const first = clickOpen(ctrl, TOOL_A, TRIGGER_A).id!;
    const second = clickOpen(ctrl, TOOL_B, TRIGGER_B).id!;
    expect(second).not.toBe(first);
    expect(ctrl.size()).toBe(2);
    expect(ctrl.records().every(isPersistent)).toBe(true);
    expect(shownTitle(ctrl.nodeOf(second) as FakeNode)).toContain('second-tool');
    expect(clock.pending).toBe(0);
  });

  it('forceNew creates a second instance of the same tool with a new ordinal', () => {
    const ctrl = createPopoverController();
    const first = clickOpen(ctrl, TOOL_A, TRIGGER_A).id!;
    const forced = ctrl.open({ toolId: TOOL_A.id, tool: TOOL_A, trigger: TRIGGER_A, intent: 'click', ownerId: OWNER, forceNew: true });
    expect(forced.ok).toBe(true);
    expect(forced.id).toBe(`${TOOL_A.id}#2`);
    expect(ctrl.size()).toBe(2);
    expect(ctrl.getRecord(first)!.ordinal).toBe(1);
  });
});

describe('T-0045 / mount wiring, ownerId isolation and verify removal', () => {
  it('idle hover previews; persistent windows ignore other buttons; click opens a second window', async () => {
    const { handle, button, click, over, out } = await mounted();
    try {
      expect(win()).toBeNull();
      const first = button(TOOL_A);
      over(first);
      expect(shownTitle(win()!)).toContain('first-tool');
      expect(clock.pending).toBe(1);

      win()!.emit('click', { target: Object.assign(new FakeNode(), { attrs: { 'data-popover-action': 'pin' } }) });
      expect(clock.pending).toBe(0);
      const before = shownTitle(win()!);
      const other = button(TOOL_B);
      over(other);
      out(other);
      expect(shownTitle(win()!)).toBe(before);
      expect(win()!.markup).toContain('first-tool');
      expect(clock.pending).toBe(0);

      click(other);
      expect(win()!.markup).toContain('second-tool');
    } finally {
      handle.stop();
    }
  });

  it('stop() closes only windows owned by that pane (dual-mount isolation)', async () => {
    (globalThis as any).window.location = { search: '?chorusTest=1' };
    const paneA = await mounted('agent-a');
    const paneB = await mounted('agent-b');
    const manager = (globalThis as any).window.__CHORUS_POPOVER__();
    try {
      paneA.click(paneA.button(TOOL_A));
      paneB.click(paneB.button(TOOL_B));
      const owners = manager.records().map((record: any) => record.ownerId);
      const ownerA = owners.find((owner: string) => owner.startsWith('tools:agent-a:'));
      const ownerB = owners.find((owner: string) => owner.startsWith('tools:agent-b:'));
      expect(ownerA).toBeTruthy();
      expect(ownerB).toBeTruthy();
      expect(ownerA).not.toBe(ownerB);
      const before = manager.size();
      expect(before).toBeGreaterThanOrEqual(2);
      paneA.handle.stop();
      expect(manager.size()).toBe(before - 1);
      expect(manager.records().some((record: any) => record.ownerId === ownerB)).toBe(true);
      expect(manager.liveText()).toContain('已关闭 1 个小窗');
      paneB.handle.stop();
    } finally {
      paneB.handle.stop();
    }
  });

  it('no verify markup, action, state flag or CSS rule survives', () => {
    const src = read(MODULE);
    const over = src.match(/const onPointerOver = \(event\) => \{[\s\S]*?\n  \};/)?.[0] ?? '';
    const out = src.match(/const onPointerOut = \(event\) => \{[\s\S]*?\n  \};/)?.[0] ?? '';
    expect(over).toContain('popover.isPersistent()');
    expect(out).toContain('popover.scheduleHoverClose(ownerId)');
    expect(src).not.toMatch(/popover\.hide\(\)/);
    const CLAIM = 'runtime-verified';
    const DECLARATION = `const FORBIDDEN_CLAIM = '${CLAIM}';`;
    const markup = read(`${POPOVER}markup.js`);
    expect(markup.split(DECLARATION)).toHaveLength(2);
    expect(markup.match(/runtime-verified/g) ?? []).toHaveLength(1);
    for (const line of markup.split(/\r?\n/)) {
      if (!line.includes('FORBIDDEN_CLAIM')) continue;
      expect(line).not.toMatch(/cvn-|<div|data-testid|return\s*`/);
    }
    for (const file of ['markup.js', 'controller.js', 'state.js', 'manager.js']) {
      const source = read(`${POPOVER}${file}`);
      const guarded = file === 'markup.js' ? source.replace(DECLARATION, '') : source;
      expect(guarded).not.toMatch(/verify|核验|verified/);
      expect(guarded).not.toMatch(/verify-top-btn|data-popover-action=["'][^"']*verify|state\.verified|\.verified\b/);
    }
    for (const tool of [{ description: `${CLAIM}` }, { description: `未 ${CLAIM}` }, { name: `${CLAIM}` }]) {
      const html = toolDetailMarkup(tool);
      expect(html).not.toContain(CLAIM);
    }
    expect(transition(createPopoverState(), 'verify' as any)).toEqual(createPopoverState());
    expect(read('src/desktop/renderer/shell/shell.css')).not.toContain('.cvn-btn.is-on');
  });

  it('budgets: controller ≤180 net decrease, modules ≤300, content/.js 10/10, shell.css ≤1991, test ≤400', () => {
    expect(lineCount(`${POPOVER}controller.js`)).toBeLessThanOrEqual(180);
    expect(lineCount(`${POPOVER}controller.js`)).toBeLessThan(295);
    for (const file of ['frame.js', 'geometry.js', 'state.js', 'markup.js', 'controller.js',
      'ids.js', 'registry.js', 'window-node.js', 'interactions.js', 'manager.js']) {
      expect(lineCount(`${POPOVER}${file}`)).toBeLessThanOrEqual(300);
    }
    expect(readdirSync(path.join(repoRoot, 'src/desktop/renderer/shell/content')).filter((file) => file.endsWith('.js'))).toHaveLength(10);
    expect(lineCount('src/desktop/renderer/shell/shell.css')).toBeLessThanOrEqual(1991);
    expect(lineCount(TEST)).toBeLessThanOrEqual(400);
  });
});
