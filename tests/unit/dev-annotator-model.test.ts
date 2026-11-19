import { describe, expect, it } from 'vitest';
import {
  OUTBOX_KEY,
  applyPatch,
  buildSelector,
  collectTarget,
  createLocalId,
  enqueueOutbox,
  formatSyncState,
  mergeAnnotations,
  readOutbox,
  removeOutbox,
  toCreateBody,
  writeOutbox,
} from '../../src/desktop/renderer/ui/dev-annotator-model';

function fakeElement(tagName: string, options: { id?: string; classes?: string[]; attrs?: Record<string, string>; text?: string; parent?: any; rect?: { left: number; top: number; width: number; height: number } } = {}): any {
  const element: any = {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    id: options.id ?? '',
    classList: options.classes ?? [],
    parentElement: options.parent ?? null,
    children: [],
    innerText: options.text ?? '',
    getAttribute: (name: string) => options.attrs?.[name] ?? null,
    getBoundingClientRect: () => options.rect ?? { left: 10, top: 20, width: 100, height: 30 },
  };
  if (options.parent) options.parent.children.push(element);
  return element;
}

function fakeStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key: string) => values.get(key) ?? null,
    key: (index: number) => [...values.keys()][index] ?? null,
    removeItem: (key: string) => { values.delete(key); },
    setItem: (key: string, value: string) => { values.set(key, value); },
  } as Storage;
}

describe('dev annotator model', () => {
  it('builds stable selectors and captures target metadata', () => {
    const parent = fakeElement('div');
    const first = fakeElement('button', { classes: ['primary', 'wide'], parent, text: 'Save', attrs: { 'data-testid': 'save-btn', 'data-path': 'src/app.js', 'data-nav': 'workspace' }, rect: { left: 1, top: 2, width: 3, height: 4 } });
    fakeElement('button', { parent });
    expect(buildSelector(first)).toContain('button.primary.wide');
    expect(buildSelector(first)).toContain(':nth-of-type(1)');
    expect(buildSelector(fakeElement('div', { id: 'root' }))).toBe('#root');
    const target = collectTarget(first, { viewportWidth: 1280, viewportHeight: 800, route: '#/workspace/files', url: 'http://localhost/' });
    expect(target).toMatchObject({ selector: expect.stringContaining('button.primary.wide'), tag: 'button', testid: 'save-btn', dataPath: 'src/app.js', dataNav: 'workspace', text: 'Save', route: '#/workspace/files', url: 'http://localhost/' });
    expect(target.rect).toEqual({ left: 1, top: 2, width: 3, height: 4 });
    expect(target.viewport).toEqual({ width: 1280, height: 800 });
  });

  it('queues failed mutations in a bounded localStorage outbox', () => {
    const storage = fakeStorage();
    let outbox = readOutbox(storage);
    expect(outbox).toEqual([]);
    outbox = enqueueOutbox(outbox, { method: 'POST', localId: 'local-1', body: { selector: 'a' } });
    outbox = enqueueOutbox(outbox, { method: 'PATCH', id: 'ann-1', body: { note: 'x' } });
    writeOutbox(storage, outbox);
    expect(readOutbox(storage)).toHaveLength(2);
    expect(readOutbox(storage)[0]?.key).toBeTruthy();
    expect(removeOutbox(readOutbox(storage), readOutbox(storage)[0]!.key)).toHaveLength(1);
    expect(storage.getItem(OUTBOX_KEY)).toContain('PATCH');
    expect(createLocalId(1000, () => 0.5)).toMatch(/^local-/);
  });

  it('merges server truth with pending patches and local creates', () => {
    const server = [
      { id: 'ann-1', revision: 1, createdAt: '2026-01-01T00:00:00.000Z', selector: 'a', note: 'old', status: 'open' },
      { id: 'ann-2', revision: 1, createdAt: '2026-01-01T00:00:01.000Z', selector: 'b', note: 'keep', status: 'open' },
    ];
    const cached = [{ id: 'local-1', revision: 0, createdAt: '2026-01-01T00:00:02.000Z', selector: 'c', note: 'local', status: 'open' }];
    const outbox = [
      { key: 'op-1', method: 'PATCH', id: 'ann-1', body: { note: 'patched', status: 'resolved' } },
      { key: 'op-2', method: 'POST', localId: 'local-1', body: { selector: 'c' } },
    ];
    const merged = mergeAnnotations(server, cached, outbox);
    expect(merged).toHaveLength(3);
    expect(merged.find((item) => item.id === 'ann-1')).toMatchObject({ note: 'patched', status: 'resolved' });
    expect(merged.find((item) => item.id === 'local-1')).toBeTruthy();
    expect(applyPatch(server[0], { selector: 'x', text: 't', ignored: 'n' })).toMatchObject({ selector: 'x', text: 't', note: 'old' });
    expect(toCreateBody({ selector: 'a', tag: 'a', text: 'T' }, { note: 'N', selector: 'a' })).toMatchObject({ selector: 'a', note: 'N', text: 'T' });
    expect(formatSyncState(0)).toContain('已保存');
    expect(formatSyncState(2)).toContain('未同步');
    expect(mergeAnnotations(server, [], [{ key: 'op-3', method: 'PATCH', id: 'ann-1', body: { status: 'deleted' } }]).map((item) => item.id)).toEqual(['ann-2']);
  });
});
