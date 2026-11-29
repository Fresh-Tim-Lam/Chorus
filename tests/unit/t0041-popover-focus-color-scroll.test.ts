import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPopoverController } from '../../src/desktop/renderer/shell/content/agent-tools-ui.js';
import { popoverMarkup } from '../../src/desktop/renderer/shell/content/popover/markup.js';
import { createPopoverState } from '../../src/desktop/renderer/shell/content/popover/state.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const CSS = 'src/desktop/renderer/shell/shell.css';
const POPOVER = 'src/desktop/renderer/shell/content/popover/';
const CONTENT = 'src/desktop/renderer/shell/content';
const TEST = 'tests/unit/t0041-popover-focus-color-scroll.test.ts';
const OWNER = 't0041';

class FakeNode {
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
  getAttribute(name: string): string | null { return this.attrs[name] ?? null; }
  setAttribute(name: string, value: string): void { this.attrs[name] = value; }
  removeAttribute(name: string): void { delete this.attrs[name]; }
  getBoundingClientRect(): any { return { left: 100, top: 100, right: 160, bottom: 120, width: 60, height: 20 }; }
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
  appendChild(child: FakeNode): FakeNode { child.parent = this; this.children.push(child); return child; }
  remove(): void {
    this.removed = true;
    this.isConnected = false;
    if (this.parent) this.parent.children = this.parent.children.filter((child) => child !== this);
  }
  focus(): void { this.focusCount += 1; (globalThis as any).document.activeElement = this; }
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
      const cls = attrs.match(/class="([^"]+)"/)?.[1];
      const action = attrs.match(/data-popover-action="([^"]+)"/)?.[1];
      if (testid) node.attrs['data-testid'] = testid;
      if (cls) node.attrs['class'] = cls;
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
        const attr = part.match(/^\[([\w-]+)\]$/)?.[1];
        const cls = part.startsWith('.') ? part.slice(1) : null;
        if (id && node.attrs['data-testid'] === id) return node;
        if (attr && node.attrs[attr]) return node;
        if (cls && (node.attrs['class'] ?? '').split(/\s+/).includes(cls)) return node;
      }
      node = node.parent;
    }
    return null;
  }
}

const TOOL = { id: 'primitive.read', name: 'read', verification: 'declared' };
const OTHER = { id: 'primitive.write', name: 'write' };
const saved: Record<string, any> = {};
let documentFake: any;
let winListeners: Map<string, Array<(event: any) => void>>;

const fireWindow = (type: string, event: any = {}): void => {
  for (const fn of [...(winListeners.get(type) ?? [])]) fn({ type, ...event });
};
type Ctrl = ReturnType<typeof createPopoverController>;
const openClick = (ctrl: Ctrl, tool: any = TOOL, trigger: any = new FakeNode()): string => {
  const result = ctrl.open({ toolId: tool.id, tool, trigger, intent: 'click', ownerId: OWNER });
  if (!result.ok || !result.id) throw new Error(`open failed: ${result.reason}`);
  return result.id;
};
const openHover = (ctrl: Ctrl, tool: any = TOOL, trigger: any = new FakeNode()): string => {
  const result = ctrl.open({ toolId: tool.id, tool, trigger, intent: 'hover', ownerId: OWNER });
  if (!result.ok || !result.id) throw new Error(`open failed: ${result.reason}`);
  return result.id;
};
const headOf = (ctrl: Ctrl, id: string): FakeNode => {
  const head = ctrl.nodeOf(id)?.querySelector?.('[data-testid="cvn-head"]') as FakeNode | null;
  if (!head) throw new Error('header handle missing');
  return head;
};

beforeEach(() => {
  saved.document = (globalThis as any).document;
  saved.window = (globalThis as any).window;
  saved.Element = (globalThis as any).Element;
  winListeners = new Map();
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
    innerWidth: 1280,
    innerHeight: 800,
    setTimeout: () => 1,
    clearTimeout: () => undefined,
    addEventListener: (type: string, fn: (event: any) => void) => {
      const list = winListeners.get(type) ?? [];
      list.push(fn);
      winListeners.set(type, list);
    },
    removeEventListener: () => undefined,
  };
});
afterEach(() => {
  for (const key of ['document', 'window', 'Element']) (globalThis as any)[key] = saved[key];
});

describe('T-0041 / ADR §7.2 per-record focus ownership', () => {
  it('click-open focuses the header handle of that record; hover-open does not steal focus', () => {
    const trigger = new FakeNode();
    documentFake.activeElement = trigger;
    const clicked = createPopoverController();
    const clickedId = openClick(clicked, TOOL, trigger);
    expect(documentFake.activeElement).toBe(headOf(clicked, clickedId));
    expect(headOf(clicked, clickedId).focusCount).toBe(1);
    expect(trigger.focusCount).toBe(0);

    const hoverTrigger = new FakeNode();
    documentFake.activeElement = hoverTrigger;
    const hovered = createPopoverController();
    const hoverId = openHover(hovered, TOOL, hoverTrigger);
    expect(documentFake.activeElement).toBe(hoverTrigger);
    expect(headOf(hovered, hoverId).focusCount).toBe(0);
  });

  it('close returns focus to that record\'s triggering element (action and explicit close)', () => {
    const trigger = new FakeNode();
    const ctrl = createPopoverController();
    const id = openClick(ctrl, TOOL, trigger);
    expect(documentFake.activeElement).toBe(headOf(ctrl, id));

    const close = new FakeNode();
    close.attrs['data-popover-action'] = 'close';
    ctrl.nodeOf(id)!.emit('click', { target: close });
    expect(ctrl.getRecord(id)).toBeNull();
    expect(documentFake.activeElement).toBe(trigger);
    expect(trigger.focusCount).toBe(1);

    const again = openClick(ctrl, TOOL, trigger);
    expect(documentFake.activeElement).toBe(headOf(ctrl, again));
    ctrl.close(again);
    expect(documentFake.activeElement).toBe(trigger);
    expect(trigger.focusCount).toBe(2);
  });

  it('hover close never moves focus to the trigger', () => {
    const trigger = new FakeNode();
    const elsewhere = new FakeNode();
    documentFake.activeElement = elsewhere;
    const ctrl = createPopoverController();
    const id = openHover(ctrl, TOOL, trigger);
    ctrl.close(id);
    expect(documentFake.activeElement).toBe(elsewhere);
    expect(trigger.focusCount).toBe(0);
  });

  it('pin re-render keeps focus on that record\'s header handle', () => {
    const trigger = new FakeNode();
    const ctrl = createPopoverController();
    const id = openClick(ctrl, TOOL, trigger);
    const pin = new FakeNode();
    pin.attrs['data-popover-action'] = 'pin';
    ctrl.nodeOf(id)!.emit('click', { target: pin });
    expect(ctrl.getRecord(id)!.state.lifecycle).toBe('pinned');
    expect(documentFake.activeElement).toBe(headOf(ctrl, id));
    expect(headOf(ctrl, id).focusCount).toBe(1);
  });

  it('closing record A never returns focus to record B\'s trigger', () => {
    const triggerA = new FakeNode();
    const triggerB = new FakeNode();
    const ctrl = createPopoverController();
    const idA = openClick(ctrl, TOOL, triggerA);
    const idB = openClick(ctrl, OTHER, triggerB);
    expect(documentFake.activeElement).toBe(headOf(ctrl, idB));
    ctrl.close(idA);
    expect(documentFake.activeElement).toBe(headOf(ctrl, idB));
    expect(triggerA.focusCount).toBe(0);
    expect(ctrl.ids()).toEqual([idB]);
  });

  it('a detached trigger is skipped on focus restoration', () => {
    const trigger = new FakeNode();
    const ctrl = createPopoverController();
    const id = openClick(ctrl, TOOL, trigger);
    const focused = documentFake.activeElement;
    trigger.isConnected = false;
    ctrl.close(id);
    expect(documentFake.activeElement).toBe(focused);
    expect(trigger.focusCount).toBe(0);
  });
});

describe('T-0041 / capture-phase scroll exclusion and resize re-clamp', () => {
  it('ignores scrolls inside .cvn-body; outside scroll closes only the active window; resize only re-clamps', () => {
    const ctrl = createPopoverController();
    const id = openClick(ctrl);
    const body = ctrl.nodeOf(id)!.querySelector('[data-testid="agent-tool-detail-body"]') as FakeNode;
    expect(body).toBeTruthy();

    fireWindow('scroll', { target: body });
    expect(ctrl.getRecord(id)).not.toBeNull();
    const nested = new FakeNode();
    body.appendChild(nested);
    fireWindow('scroll', { target: nested });
    expect(ctrl.getRecord(id)).not.toBeNull();

    fireWindow('scroll', { target: documentFake });
    expect(ctrl.getRecord(id)).toBeNull();

    const second = openClick(ctrl);
    fireWindow('resize', {});
    expect(ctrl.getRecord(second)).not.toBeNull(); // ADR §10.4: resize never closes
  });
});

describe('T-0044 / Q11 same-color light solid tint superseded by §21.4 (T-0073)', () => {
  it('injects a local --popover-identity from the three semantic tokens; no hex or gradient', () => {
    const html = popoverMarkup({ ...createPopoverState(), tool: { name: 'read' }, color: 'var(--color-action)', left: 10, top: 10 });
    expect(html).toContain('--popover-identity:var(--color-action)');
    expect(html).not.toContain('--cvn-head-bg');
    expect(html).not.toContain('--cvn-accent');
    expect(html).not.toContain('gradient');
    expect(html).not.toMatch(/#[0-9a-f]{6}/i);
    expect(html).toContain('data-popover-color="var(--color-action)"');
  });

  it('CSS carries identity by rail + dot only: Q11 stays OPEN, so no head tint is painted', () => {
    const css = read(CSS);
    const start = css.indexOf('/* T-0044');
    const popoverCss = css.slice(start, css.indexOf('.detail-fields', start));
    expect(popoverCss.length).toBeGreaterThan(0);
    // ADR-0030 §21.4 C2-b: the 12% head tint was a to-be-migrated implementation state, not a ruling.
    // T-0073 implements the §20.2 default instead: opaque head substrate + rail + dot.
    expect(css).not.toMatch(/\.cvn-head\s*\{[^}]*background:\s*color-mix\(in srgb, var\(--popover-identity\)/);
    expect(css).not.toContain('color-mix(in srgb, var(--popover-identity)');
    expect(css).toMatch(/\.cvn-head\s*\{[^}]*padding:\s*0 var\(--space-4\) 0 calc\(var\(--space-4\) \+ var\(--space-2\)\)/);
    expect(popoverCss).not.toContain('gradient');
    expect(popoverCss).not.toContain('#f8fafc');
    expect(css).toMatch(/\.cvn-win\s*\{[^}]*border:\s*1px solid var\(--color-border-strong\)/);
    expect(css).toMatch(/\.cvn-rail\s*\{[^}]*width:\s*var\(--space-2\)[^}]*background:\s*var\(--popover-identity\)/);
    expect(css).toMatch(/\.cvn-dot\s*\{[^}]*background:\s*var\(--popover-identity\)/);
    // T-0056 / D-254 C5: the 24px hit box is transparent; the 10px identity border
    // now lives on its visual child. The D-241 identity-color contract is unchanged.
    expect(css).toMatch(/\.cvn-resize \.cvn-icon\s*\{[^}]*border:\s*1px solid var\(--popover-identity\)/);
    expect(css).toMatch(/focus-visible[^{]*\{[^}]*outline:\s*2px solid var\(--color-focus-ring\)[^}]*outline-offset:\s*2px/);
    expect(css).not.toMatch(/z-index:\s*49/);
    expect(css).not.toContain('cvn-guide');
    const win = css.match(/\.cvn-win\s*\{[^}]*\}/)?.[0] ?? '';
    expect(win).toMatch(/transition:\s*opacity var\(--dur-fast\)/);
    expect(win).not.toMatch(/transition:[^;]*(left|top|transform)/);
    expect(css).toMatch(/@keyframes cvn-in[^}]*\}[^}]*\}/);
    expect(css).toMatch(/animation:\s*cvn-in var\(--dur-base\)/);
  });
});

describe('T-0041 / D-240 budgets survive the multi-window split', () => {
  it('modules ≤300, controller ≤180, content/.js 10/10, shell.css ≤1989, README five sections, test ≤400', () => {
    const modules = ['geometry.js', 'state.js', 'markup.js', 'controller.js', 'frame.js',
      'ids.js', 'registry.js', 'window-node.js', 'interactions.js', 'manager.js'];
    for (const file of modules) expect(lineCount(`${POPOVER}${file}`)).toBeLessThanOrEqual(300);
    expect(lineCount(`${POPOVER}controller.js`)).toBeLessThanOrEqual(180);
    expect(readdirSync(path.join(repoRoot, CONTENT)).filter((file) => file.endsWith('.js'))).toHaveLength(10);
    expect(lineCount(CSS)).toBeLessThanOrEqual(1989);
    const readme = read(`${POPOVER}README.md`);
    for (const section of ['职责', '边界', '依赖', '设计取舍', '约束']) {
      expect(readme).toMatch(new RegExp(`^#{1,3}\\s*${section}`, 'm'));
    }
    expect(lineCount(TEST)).toBeLessThanOrEqual(400);
  });
});
