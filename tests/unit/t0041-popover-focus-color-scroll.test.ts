import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPopoverController } from '../../src/desktop/renderer/shell/content/agent-tools-ui.js';
import { headGradient } from '../../src/desktop/renderer/shell/content/popover/geometry.js';
import { popoverMarkup } from '../../src/desktop/renderer/shell/content/popover/markup.js';
import { createPopoverState } from '../../src/desktop/renderer/shell/content/popover/state.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const CSS = 'src/desktop/renderer/shell/shell.css';
const POPOVER = 'src/desktop/renderer/shell/content/popover/';
const CONTENT = 'src/desktop/renderer/shell/content';
const TEST = 'tests/unit/t0041-popover-focus-color-scroll.test.ts';

/** Minimal DOM with querySelector/closest/remove and activeElement recording — no jsdom. */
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
  querySelector(selector: string): FakeNode | null {
    return this.findIn(selector, this.children);
  }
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
const saved: Record<string, any> = {};
let documentFake: any;
let winListeners: Map<string, Array<(event: any) => void>>;

const fireWindow = (type: string, event: any = {}): void => {
  for (const fn of [...(winListeners.get(type) ?? [])]) fn({ type, ...event });
};
const headOf = (ctrl: ReturnType<typeof createPopoverController>): FakeNode => {
  const head = (ctrl as any).node?.querySelector?.('[data-testid="cvn-head"]');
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

describe('T-0041 / ADR §7.2 focus ownership', () => {
  it('click-open focuses the header handle; hover-open does not steal focus', () => {
    const trigger = new FakeNode();
    documentFake.activeElement = trigger;
    const clicked = createPopoverController();
    clicked.show(TOOL, trigger, false);
    expect(documentFake.activeElement).toBe(headOf(clicked));
    expect(headOf(clicked).focusCount).toBe(1);
    expect(trigger.focusCount).toBe(0);

    const hoverTrigger = new FakeNode();
    documentFake.activeElement = hoverTrigger;
    const hovered = createPopoverController();
    hovered.show(TOOL, hoverTrigger, true);
    expect(documentFake.activeElement).toBe(hoverTrigger);
    expect(headOf(hovered).focusCount).toBe(0);
  });

  it('close returns focus to the triggering element (button and explicit hide)', () => {
    const trigger = new FakeNode();
    const ctrl = createPopoverController();
    ctrl.show(TOOL, trigger, false);
    expect(documentFake.activeElement).toBe(headOf(ctrl));

    const close = new FakeNode();
    close.attrs['data-popover-action'] = 'close';
    (ctrl as any).node.emit('click', { target: close });
    expect(ctrl.state.tool).toBeNull();
    expect(documentFake.activeElement).toBe(trigger);
    expect(trigger.focusCount).toBe(1);

    ctrl.show(TOOL, trigger, false);
    expect(documentFake.activeElement).toBe(headOf(ctrl));
    ctrl.hide();
    expect(documentFake.activeElement).toBe(trigger);
    expect(trigger.focusCount).toBe(2);
  });

  it('hover close never moves focus to the trigger', () => {
    const trigger = new FakeNode();
    const elsewhere = new FakeNode();
    documentFake.activeElement = elsewhere;
    const ctrl = createPopoverController();
    ctrl.show(TOOL, trigger, true);
    ctrl.hide();
    expect(documentFake.activeElement).toBe(elsewhere);
    expect(trigger.focusCount).toBe(0);
  });

  it('pin re-render keeps focus on the header handle', () => {
    const trigger = new FakeNode();
    const ctrl = createPopoverController();
    ctrl.show(TOOL, trigger, false);
    const pin = new FakeNode();
    pin.attrs['data-popover-action'] = 'pin';
    (ctrl as any).node.emit('click', { target: pin });
    expect(ctrl.state.mode).toBe('pinned');
    expect(documentFake.activeElement).toBe(headOf(ctrl));
    expect(headOf(ctrl).focusCount).toBe(1);
  });
});

describe('T-0041 / capture-phase scroll exclusion', () => {
  it('ignores scrolls whose target is inside .cvn-body, but still closes on viewport events', () => {
    const ctrl = createPopoverController();
    ctrl.show(TOOL, new FakeNode(), false);
    const body = (ctrl as any).node.querySelector('[data-testid="agent-tool-detail-body"]') as FakeNode;
    expect(body).toBeTruthy();

    fireWindow('scroll', { target: body });
    expect(ctrl.state.tool).not.toBeNull();
    const nested = new FakeNode();
    body.appendChild(nested);
    fireWindow('scroll', { target: nested });
    expect(ctrl.state.tool).not.toBeNull();

    fireWindow('scroll', { target: documentFake });
    expect(ctrl.state.tool).toBeNull();

    ctrl.show(TOOL, new FakeNode(), false);
    fireWindow('resize', {});
    expect(ctrl.state.tool).toBeNull();
  });
});

describe('T-0041 / same-color head gradient (ADR §2.2 / §13.4, paintWin)', () => {
  it('derives the rgba tint from the window hex, with a neutral fallback', () => {
    expect(headGradient('#2563eb')).toBe('linear-gradient(90deg, rgba(37,99,235,.16), #f8fafc 62%)');
    expect(headGradient('#dc2626')).toBe('linear-gradient(90deg, rgba(220,38,38,.16), #f8fafc 62%)');
    expect(headGradient('#059669')).toContain('rgba(5,150,105,.16)');
    expect(headGradient(null)).toBeNull();
    expect(headGradient('not-a-color')).toBeNull();
  });

  it('injects the derived gradient as --cvn-head-bg and CSS consumes it', () => {
    const html = popoverMarkup({ ...createPopoverState(), tool: { name: 'read' }, color: '#dc2626', left: 10, top: 10 });
    expect(html).toContain('--cvn-accent:#dc2626');
    expect(html).toContain('--cvn-head-bg:linear-gradient(90deg, rgba(220,38,38,.16), #f8fafc 62%)');
    const css = read(CSS);
    expect(css).toMatch(/\.cvn-head\s*\{[^}]*background:\s*var\(--cvn-head-bg/);
    expect(css).not.toContain('rgba(37,99,235,.16)');
    expect(css).toMatch(/\.cvn-win\s*\{[^}]*border:\s*2px solid var\(--cvn-accent/);
    expect(css).toMatch(/\.cvn-dot\s*\{[^}]*background:\s*var\(--cvn-accent/);
    expect(css).toMatch(/\.cvn-guides\s*\{[^}]*z-index:\s*49/);
  });
});

describe('T-0041 / D-240 budgets survive the fixes', () => {
  it('modules ≤300, content/.js 10/10, shell.css ≤1995, README five sections, this test ≤400', () => {
    for (const file of ['geometry.js', 'state.js', 'markup.js', 'controller.js']) {
      expect(lineCount(`${POPOVER}${file}`)).toBeLessThanOrEqual(300);
    }
    expect(readdirSync(path.join(repoRoot, CONTENT)).filter((file) => file.endsWith('.js'))).toHaveLength(10);
    expect(lineCount(CSS)).toBeLessThanOrEqual(1995);
    const readme = read(`${POPOVER}README.md`);
    for (const section of ['职责', '边界', '依赖', '设计取舍', '约束']) {
      expect(readme).toMatch(new RegExp(`^#{1,3}\\s*${section}`, 'm'));
    }
    expect(lineCount(TEST)).toBeLessThanOrEqual(400);
  });
});
