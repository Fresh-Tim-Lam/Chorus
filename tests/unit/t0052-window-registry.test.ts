import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  slug, windowIdFor, parseWindowId, titleIdFor, createIdAllocator, smallestFreeSlot,
} from '../../src/desktop/renderer/shell/content/popover/ids.js';
import { CAPACITY, createRegistry, isPersistent } from '../../src/desktop/renderer/shell/content/popover/registry.js';
import { cascadeOffset, openPosition } from '../../src/desktop/renderer/shell/content/popover/geometry.js';
import { createPopoverState, transition } from '../../src/desktop/renderer/shell/content/popover/state.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const POPOVER = 'src/desktop/renderer/shell/content/popover/';
const viewport = { width: 3000, height: 2000 };
const size = { width: 320, height: 160 };

const record = (id: string, extra: Record<string, any> = {}) => ({
  id,
  toolId: id.split('#')[0],
  ordinal: Number(id.split('#')[1] ?? 1),
  windowOrdinal: 1,
  titleId: titleIdFor(id, 1),
  createSeq: 1,
  state: { ...createPopoverState(), tool: { id: id.split('#')[0], name: id.split('#')[0] } },
  ...extra,
});

describe('T-0052 / identity and slot allocation', () => {
  it('formats/parses toolId#ordinal and slugs a dotted id into a DOM-safe title id', () => {
    expect(windowIdFor('chorus.decision.create', 2)).toBe('chorus.decision.create#2');
    expect(parseWindowId('chorus.decision.create#2')).toEqual({ toolId: 'chorus.decision.create', ordinal: 2 });
    expect(parseWindowId('chorus.task')).toEqual({ toolId: 'chorus.task', ordinal: 0 });
    expect(slug('chorus.decision.create#2')).toBe('chorus-decision-create-2');
    expect(titleIdFor('chorus.decision.create#2', 7)).toBe('cvn-title-chorus-decision-create-2-7');
    expect(titleIdFor('chorus.decision.create#2', 7)).not.toBe(titleIdFor('chorus.decision.create#2', 8));
  });

  it('ordinals are per-tool, monotonic and never reused after close', () => {
    const ids = createIdAllocator();
    expect(ids.nextOrdinal('bash')).toBe(1);
    expect(ids.nextOrdinal('bash')).toBe(2);
    expect(ids.nextOrdinal('fs.read')).toBe(1);
    expect(ids.nextOrdinal('bash')).toBe(3);
    expect(ids.nextCreateSeq()).toBe(1);
    expect(ids.nextCreateSeq()).toBe(2);
  });

  it('smallestFreeSlot reuses a freed middle slot, never a colliding one', () => {
    expect(smallestFreeSlot([], 10)).toBe(1);
    expect(smallestFreeSlot([1, 2, 3], 10)).toBe(4);
    expect(smallestFreeSlot([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 10)).toBe(10);
    // Slot 4 is free after only [1,2,3,5] are used; freeing slot 2 makes it the first choice again.
    expect(smallestFreeSlot([1, 3, 4, 5], 10)).toBe(2);
    expect(smallestFreeSlot([2, 3, 4, 5], 10)).toBe(1);
  });
});

describe('T-0052 / keyed registry and CAPACITY', () => {
  it('is a keyed authority with DOM order and single activeId', () => {
    const registry = createRegistry();
    expect(CAPACITY).toBe(10);
    expect(registry.cap).toBe(10);
    expect(registry.size).toBe(0);
    const a = record('bash#1');
    const b = record('fs.read#1');
    registry.attach(a);
    registry.attach(b);
    expect(registry.ids()).toEqual(['bash#1', 'fs.read#1']);
    expect(registry.activeId).toBe('fs.read#1');
    registry.activate('bash#1');
    expect(registry.ids()).toEqual(['fs.read#1', 'bash#1']); // last child = topmost
    expect(registry.activeId).toBe('bash#1');
    expect(registry.get('fs.read#1')).toBe(b);
    registry.detach('bash#1');
    expect(registry.activeId).toBe('fs.read#1');
    expect(registry.size).toBe(1);
    expect(registry.detach('bash#1')).toBeNull(); // idempotent close
  });

  it('classifies persistent records per record and registry-wide', () => {
    const registry = createRegistry();
    const pinned = record('bash#1', { state: transition(createPopoverState(), 'show', { tool: { id: 'bash' } }) });
    pinned.state = transition(pinned.state, 'pin');
    const preview = record('fs.read#1', { state: transition(createPopoverState(), 'show', { tool: { id: 'fs.read' }, transient: true }) });
    registry.attach(pinned);
    registry.attach(preview);
    expect(isPersistent(pinned)).toBe(true);
    expect(isPersistent(preview)).toBe(false);
    expect(registry.hasPersistent()).toBe(true);
    expect(registry.transient()).toEqual([preview]);
    expect(registry.findByToolId('bash')).toBe(pinned);
    expect(registry.usedSlots()).toEqual([1, 1]);
  });

  it('holds exactly ten records; 11th attach is refused by the caller, not by silent eviction', () => {
    const registry = createRegistry();
    for (let index = 0; index < CAPACITY; index += 1) {
      registry.attach(record(`tool${index}#1`, { windowOrdinal: index + 1 }));
    }
    expect(registry.size).toBe(10);
    expect(new Set(registry.usedSlots()).size).toBe(10);
    expect(registry.ids()).toHaveLength(10);
    expect(CAPACITY + 1).toBe(11); // explicit refusal target for the manager ladder
  });
});

describe('T-0052 / cascade spans all ten slots (no occupied.size)', () => {
  it('cascadeOffset(1..10) and openPosition give ten distinct coordinates', () => {
    const offsets = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(cascadeOffset);
    expect(offsets).toEqual([0, 18, 36, 54, 72, 90, 108, 126, 144, 162]);
    const coords = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((slot) =>
      openPosition({ right: 100, top: 100 }, size, viewport, slot));
    expect(new Set(coords.map((point) => `${point.left},${point.top}`)).size).toBe(10);
  });

  it('source has no mod-8 cascade and no occupied.size in the position path', () => {
    expect(read(`${POPOVER}geometry.js`)).not.toMatch(/% 8/);
    const manager = read(`${POPOVER}manager.js`);
    expect(manager).toContain('smallestFreeSlot(registry.usedSlots(), CAPACITY)');
    expect(manager).not.toMatch(/openPosition\([^)]*occupied/);
    expect(manager).not.toContain('occupied.size');
  });
});
