import { describe, expect, it } from 'vitest';
import { createPageRuntime } from '../../src/desktop/renderer/shell/runtime/page-runtime.js';

const page = (tabs, scrollByTab = {}) => ({
  type: 'file',
  tabs: tabs.map((id) => ({ id, type: 'file', workspaceId: 'chorus', path: id.slice('file:chorus:'.length), title: id })),
  activeTabId: tabs[0],
  status: 'active',
  scene: { scrollByTab, tabIds: tabs, activeTabId: tabs[0] },
});
const element = (scrollTop, scrollHeight = 200, clientHeight = 100) => ({ scrollTop, scrollHeight, clientHeight, matches: () => false });
const host = (map) => ({ matches: () => false, querySelector: (selector) => map[selector] ?? null });

describe('UI-45 scroll runtime', () => {
  it('captures every tab, including cached background tabs, with independent scroll keys', () => {
    const tabs = ['file:chorus:a.txt', 'file:chorus:b.txt'];
    const hosts = {
      [tabs[0]]: host({
        '[data-testid="file-code"]': element(30),
        '[data-testid="architecture-viewport"]': element(77),
        '[data-testid="agent-session"]': element(7),
        '.content-pane': element(11),
      }),
      [tabs[1]]: host({ '[data-testid="file-code"]': element(45), '.content-pane': element(22) }),
    };
    const state = { mainState: { kind: 'single', page: page(tabs, { [tabs[0]]: { main: 100 } }) } };
    const dispatched = [];
    const store = { dispatch: (action) => { dispatched.push(action); return { status: 'scene-updated' }; } };
    const runtime = createPageRuntime({
      store,
      contentElements: { A: host({}), B: null },
      getTabElement: (region, tabId) => hosts[tabId] ?? null,
      getState: () => state,
      render: () => undefined,
    });
    runtime.captureScene('A');
    const patch = dispatched.at(-1).patch;
    expect(patch.scrollByTab[tabs[0]]).toEqual({
      content: 11,
      'file-code': 30,
      'architecture-viewport': 77,
      'agent-session': 7,
      main: 100,
    });
    expect(patch.scrollByTab[tabs[1]]).toEqual({ content: 22, 'file-code': 45 });
  });

  it('applies stored nested scroll keys to the requested tab only', () => {
    const tabs = ['file:chorus:a.txt', 'file:chorus:b.txt'];
    const code = element(0);
    const session = element(0);
    const hosts = { [tabs[0]]: host({ '[data-testid="file-code"]': code, '[data-testid="agent-session"]': session }) };
    const state = {
      mainState: {
        kind: 'single',
        page: page(tabs, { [tabs[0]]: { 'file-code': 33, 'agent-session': 7 }, [tabs[1]]: { main: 99 } }),
      },
    };
    const runtime = createPageRuntime({
      store: { dispatch: () => ({}) },
      contentElements: { A: host({}), B: null },
      getTabElement: (region, tabId) => hosts[tabId] ?? null,
      getState: () => state,
      render: () => undefined,
    });
    runtime.applyScene('A', { id: tabs[0] });
    expect(code.scrollTop).toBe(33);
    expect(session.scrollTop).toBe(7);
  });

  it('exposes pending tab state only after a successful restore seed', () => {
    const runtime = createPageRuntime({
      store: { dispatch: () => ({}) },
      contentElements: { A: host({}), B: null },
      getTabElement: () => null,
      getState: () => ({ mainState: { kind: 'empty' } }),
      render: () => undefined,
    });
    expect(runtime.shouldRestoreTab('A', 'file:chorus:a.txt')).toBe(false);
  });
});
