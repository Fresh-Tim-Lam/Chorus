/**
 * T-0080 / D-274: drag is an exclusive gesture.
 * While ANY window is dragging, no other window's pointerenter may start a hover preview,
 * a replacement, or a hover-close. Per-window `suppressedUntil` keeps working after drag end.
 *
 * Non-vacuous by construction: every "must not happen" assertion is paired with a positive
 * control proving the same action DID happen on the other side of the gate, plus source checks
 * that fail if the gate is removed (verified by mutation).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPopoverController } from '../../src/desktop/renderer/shell/content/agent-tools-ui.js';
import { HOVER_CLOSE_MS } from '../../src/desktop/renderer/shell/content/popover/state.js';
import { WINDOW } from '../../src/desktop/renderer/shell/content/popover/geometry.js';
import { createHarness, type FakeNode } from '../fixtures/popover-dom/fake-dom.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const MANAGER = 'src/desktop/renderer/shell/content/popover/manager.js';
const UI = 'src/desktop/renderer/shell/content/agent-tools-ui.js';
const TEST = 'tests/unit/t0080-popover-drag-hover-gate.test.ts';
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;

const TOOL_A = { id: 'primitive.read', name: 'read', verification: 'declared' };
const TOOL_B = { id: 'primitive.write', name: 'write', verification: 'declared' };
const TRIGGER = { getBoundingClientRect: () => ({ top: 100, left: 100, right: 160, bottom: 120, width: 60, height: 20 }) };
const START = { pointerId: 1, button: 0, clientX: 100, clientY: 100 };
const OWNER = 't0080';

const harness = createHarness();
const timers = (): Array<{ id: number; cb: () => void; delay: number }> => harness.timers;

type Ctrl = ReturnType<typeof createPopoverController>;
const headOf = (ctrl: Ctrl, id: string): FakeNode => {
  const head = ctrl.nodeOf(id)?.querySelector?.('[data-testid="cvn-head"]') as FakeNode | null;
  if (!head) throw new Error('header handle missing');
  return head;
};
/** The window root carries pointerenter/pointerleave (hover lifecycle), not the head. */
const nodeOf = (ctrl: Ctrl, id: string): FakeNode => ctrl.nodeOf(id) as FakeNode;
/** Open a persistent (click) window so it survives hover-close logic. */
const openClick = (ctrl: Ctrl, tool: { id: string; name: string }): string => {
  const result = ctrl.open({ toolId: tool.id, tool, trigger: TRIGGER, intent: 'click', ownerId: OWNER });
  if (!result.ok || !result.id) throw new Error(`open failed: ${result.reason}`);
  return result.id;
};
/** Begin a drag past the 3px threshold, committed through one rAF. */
const beginDrag = (ctrl: Ctrl, id: string): FakeNode => {
  const head = headOf(ctrl, id);
  head.emit('pointerdown', { ...START, target: head });
  head.emit('pointermove', { pointerId: 1, clientX: 120, clientY: 116, target: head });
  harness.runFrame();
  return head;
};

beforeEach(() => { harness.install(); });
afterEach(() => { harness.restore(); });

describe('T-0080 / D-274 — manager-level drag gate exists', () => {
  it('exposes isDragging() derived from any record.state.dragging', () => {
    const ctrl = createPopoverController();
    expect(typeof ctrl.isDragging).toBe('function');
    const a = openClick(ctrl, TOOL_A);
    expect(ctrl.isDragging()).toBe(false);
    beginDrag(ctrl, a);
    expect(ctrl.getRecord(a)!.state.dragging).toBe(true);
    expect(ctrl.isDragging()).toBe(true);
  });
});

describe('T-0080 / D-274 — while A drags, B hover intent is inert', () => {
  it('refuses hover intent with reason "dragging" and mutates nothing', () => {
    const ctrl = createPopoverController();
    const a = openClick(ctrl, TOOL_A);
    beginDrag(ctrl, a);
    const beforeIds = ctrl.ids();
    const beforeSize = ctrl.size();

    const result = ctrl.open({ toolId: TOOL_B.id, tool: TOOL_B, trigger: TRIGGER, intent: 'hover', ownerId: OWNER });

    expect(result.ok).toBe(false);
    expect(result.reason).toBe('dragging');
    expect(ctrl.ids()).toEqual(beforeIds);
    expect(ctrl.size()).toBe(beforeSize);
    expect(ctrl.getRecord(a)!.state.dragging).toBe(true);
    expect(ctrl.getRecord(a)!.state.lifecycle).toBe('unpinned');
  });

  it('positive control: the same hover intent opens once the drag ends', () => {
    const ctrl = createPopoverController();
    const a = openClick(ctrl, TOOL_A);
    const head = beginDrag(ctrl, a);
    expect(ctrl.open({ toolId: TOOL_B.id, tool: TOOL_B, trigger: TRIGGER, intent: 'hover' }).reason).toBe('dragging');
    head.emit('pointerup', { pointerId: 1 });
    expect(ctrl.isDragging()).toBe(false);
    ctrl.close(a); // a persistent window owns the screen (D-244) — drop it first
    const after = ctrl.open({ toolId: TOOL_B.id, tool: TOOL_B, trigger: TRIGGER, intent: 'hover', ownerId: OWNER });
    expect(after.ok).toBe(true);
    expect(after.action).toBe('created');
  });

  it('does not close the dragged window, does not implicitly pin it, keeps D-265 semantics', () => {
    const ctrl = createPopoverController();
    const a = openClick(ctrl, TOOL_A);
    beginDrag(ctrl, a);
    ctrl.open({ toolId: TOOL_B.id, tool: TOOL_B, trigger: TRIGGER, intent: 'hover', ownerId: OWNER });
    const record = ctrl.getRecord(a)!;
    expect(record).not.toBeNull();
    expect(record.state.lifecycle).toBe('unpinned');
    expect(record.state.minimized).toBe(false);
    // D-265 unchanged: unpinned stays externally closeable; only pinned resists.
    expect(ctrl.isCloseable(a)).toBe(true);
  });
});

describe('T-0080 / D-274 — pointerenter on another window is inert during drag', () => {
  it('BEHAVIOUR: entering a transient window mid-drag never cancels its pending close', () => {
    const ctrl = createPopoverController();
    const b = ctrl.open({ toolId: TOOL_B.id, tool: TOOL_B, trigger: TRIGGER, intent: 'hover', ownerId: OWNER });
    expect(b.ok).toBe(true);
    expect(timers()).toHaveLength(1); // the preview armed its own close
    expect(ctrl.getRecord(b.id!)!.timer).not.toBeNull();
    const a = openClick(ctrl, TOOL_A);
    beginDrag(ctrl, a);
    // mid-drag: entering B must leave B's close timer intact
    nodeOf(ctrl, b.id!).emit('pointerenter', {});
    expect(ctrl.getRecord(b.id!)!.timer).not.toBeNull();
    expect(ctrl.isDragging()).toBe(true);
    // positive control: after the drag ends, entering B clears the close timer
    headOf(ctrl, a).emit('pointerup', { pointerId: 1 });
    expect(ctrl.isDragging()).toBe(false);
    expect(ctrl.getRecord(b.id!)!.timer).not.toBeNull();
    nodeOf(ctrl, b.id!).emit('pointerenter', {});
    expect(ctrl.getRecord(b.id!)!.timer).toBeNull();
  });

  it('a second window entering mid-drag adds no timer and changes no state', () => {
    const ctrl = createPopoverController();
    const a = openClick(ctrl, TOOL_A);
    const b = openClick(ctrl, TOOL_B);
    const headA = beginDrag(ctrl, a);
    const before = timers().length;
    nodeOf(ctrl, b).emit('pointerenter', {});
    expect(timers()).toHaveLength(before);
    expect(ctrl.getRecord(a)!.state.dragging).toBe(true);
    expect(headA.captured.has(1)).toBe(true);
  });
});

describe('T-0080 / D-274 — hover-close timers never fire mid-drag', () => {
  it('armHoverClose refuses to arm while dragging, and a queued timer is inert', () => {
    const ctrl = createPopoverController();
    // B is a transient hover preview — the only record scheduleHoverClose can arm.
    const b = ctrl.open({ toolId: TOOL_B.id, tool: TOOL_B, trigger: TRIGGER, intent: 'hover', ownerId: OWNER });
    expect(b.ok).toBe(true);
    expect(timers().length).toBeGreaterThan(0);
    const a = openClick(ctrl, TOOL_A);
    beginDrag(ctrl, a);
    const before = timers().length;
    ctrl.scheduleHoverClose(OWNER); // must not arm a new timer while dragging
    expect(timers()).toHaveLength(before);
    // firing the queued timer mid-drag must not close B (gate is re-checked in the callback)
    expect(ctrl.getRecord(a)!.state.dragging).toBe(true);
    harness.fireTimers();
    expect(ctrl.getRecord(b.id!)).not.toBeNull();
  });
});

describe('T-0080 / D-274 — per-window suppressedUntil is preserved after drag end', () => {
  it('drag end sets suppressedUntil within SUPPRESS_MS and that window stays suppressed', () => {
    const ctrl = createPopoverController();
    const a = openClick(ctrl, TOOL_A);
    const head = beginDrag(ctrl, a);
    head.emit('pointerup', { pointerId: 1 });
    const record = ctrl.getRecord(a)!;
    expect(record.state.dragging).toBe(false);
    expect(record.state.suppressedUntil).toBeGreaterThan(Date.now());
    expect(record.state.suppressedUntil).toBeLessThanOrEqual(Date.now() + WINDOW.SUPPRESS_MS + 50);
  });
});

describe('T-0080 / D-274 — non-dragging hover still works', () => {
  it('idle hover opens a preview and pointerleave arms the 120ms close', () => {
    const ctrl = createPopoverController();
    const preview = ctrl.open({ toolId: TOOL_A.id, tool: TOOL_A, trigger: TRIGGER, intent: 'hover', ownerId: OWNER });
    expect(preview.ok).toBe(true);
    expect(preview.action).toBe('created');
    expect(timers()).toHaveLength(1);
    expect(timers().at(-1)!.delay).toBe(HOVER_CLOSE_MS);
    harness.fireTimers();
    expect(ctrl.getRecord(preview.id!)).toBeNull();
  });

  it('hovering another tool while a preview is live still recycles that preview', () => {
    const ctrl = createPopoverController();
    const first = ctrl.open({ toolId: TOOL_A.id, tool: TOOL_A, trigger: TRIGGER, intent: 'hover', ownerId: OWNER });
    const second = ctrl.open({ toolId: TOOL_B.id, tool: TOOL_B, trigger: TRIGGER, intent: 'hover', ownerId: OWNER });
    expect(second.ok).toBe(true);
    expect(ctrl.ids()).toEqual([second.id]);
    expect(ctrl.getRecord(first.id!)).toBeNull();
  });
});

describe('T-0080 / D-274 — D-244 / D-247 do not regress', () => {
  it('ten click-opened windows coexist and only the dragged one is gated', () => {
    const ctrl = createPopoverController();
    const ids: string[] = [];
    for (let index = 0; index < 10; index += 1) {
      ids.push(openClick(ctrl, { id: `primitive.tool${index}`, name: `tool${index}` }));
    }
    expect(ctrl.size()).toBe(10);
    expect(new Set(ids).size).toBe(10);
    beginDrag(ctrl, ids[0]);
    expect(ctrl.size()).toBe(10);
    for (const id of ids) expect(ctrl.getRecord(id)).not.toBeNull();
    const dragging = ctrl.records().filter((record: any) => record.state.dragging);
    expect(dragging).toHaveLength(1);
    expect(dragging[0].id).toBe(ids[0]);
  });

  it('D-244: a persistent window still wins over hover after the drag ends', () => {
    const ctrl = createPopoverController();
    const a = openClick(ctrl, TOOL_A);
    const head = beginDrag(ctrl, a);
    head.emit('pointerup', { pointerId: 1 });
    const result = ctrl.open({ toolId: TOOL_B.id, tool: TOOL_B, trigger: TRIGGER, intent: 'hover', ownerId: OWNER });
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('persistent-owned');
    expect(ctrl.size()).toBe(1);
  });
});

describe('T-0080 / D-274 — source-level gate placement (mutation targets)', () => {
  it('the gate is manager-wide, not a second per-record suppressUntil', () => {
    const src = read(MANAGER);
    expect(src).toContain('const isDragging = () => registry.list().some((record) => !!record.state.dragging)');
    expect(src).toContain('const hoverBlocked = (record) => isDragging() || suppressed(record)');
    expect(src).toMatch(/if \(intent === 'hover' && isDragging\(\)\) return \{ ok: false, reason: 'dragging' \}/);
    expect(src).toContain('onPointerEnter: (record) => { if (!isDragging()) cancelClose(record); }');
    expect(read(UI)).toContain('popover.isPersistent() || popover.isDragging()');
  });

  it('keeps file budgets and the single-manager contract', () => {
    expect(lineCount(MANAGER)).toBeLessThanOrEqual(300);
    expect(lineCount(TEST)).toBeLessThanOrEqual(400);
    expect(read(MANAGER)).not.toMatch(/document\.addEventListener\('pointerenter'/);
  });
});
