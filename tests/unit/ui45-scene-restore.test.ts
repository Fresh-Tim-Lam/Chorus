import { describe, expect, it } from 'vitest';
import { actions, createShellStore } from '../../src/desktop/renderer/shell/state/index.js';
import { createSceneArchive, peekScene, putScene } from '../../src/desktop/renderer/shell/main-state/index.js';

const agent = (agentId) => ({ kind: 'agent', agentId, workspaceId: 'chorus', title: agentId });

function enabledStore() {
  const store = createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus' });
  store.dispatch(actions.pageEnable());
  return store;
}

describe('UI-45 full page tab restore', () => {
  it('restores all tabs/order/active and per-tab scroll after closing every tab', () => {
    const store = enabledStore();
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('worker') }));
    store.dispatch(actions.pageUpdateScene('left', {
      scrollByTab: {
        'agent:lead': { main: 40, details: 12 },
        'agent:worker': { main: 30, 'agent-session': 7 },
      },
    }));
    store.dispatch(actions.pageCloseTab('A', 'agent:worker'));
    store.dispatch(actions.pageCloseTab('A', 'agent:lead'));
    expect(store.getState().mainState.kind).toBe('empty');

    const restored = store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    expect(restored.status).toBe('opened');
    const page = store.getState().mainState.page;
    expect(page.type).toBe('agent');
    expect(page.tabs.map((tab) => tab.id)).toEqual(['agent:lead', 'agent:worker']);
    expect(page.activeTabId).toBe('agent:worker');
    expect(page.scene.scrollByTab['agent:lead']).toEqual({ main: 40, details: 12 });
    expect(page.scene.scrollByTab['agent:worker']).toEqual({ main: 30, 'agent-session': 7 });
    expect(page.status).toBe('restoring');
  });

  it('can be reopened from a non-active restored tab without losing the page tabs', () => {
    const store = enabledStore();
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('worker') }));
    store.dispatch(actions.pageUpdateScene('left', { scrollByTab: { 'agent:lead': { main: 5 }, 'agent:worker': { main: 9 } } }));
    store.dispatch(actions.pageCloseTab('A', 'agent:lead'));
    store.dispatch(actions.pageCloseTab('A', 'agent:worker'));
    const reopened = store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    expect(reopened.status).toBe('opened');
    const page = store.getState().mainState.page;
    expect(page.tabs.map((tab) => tab.id)).toEqual(['agent:lead', 'agent:worker']);
    expect(page.scene.scrollByTab['agent:lead']).toEqual({ main: 5 });
  });

  it('sanitizes nested per-tab scroll records and keeps only stable numeric keys', () => {
    let archive = createSceneArchive();
    archive = putScene(archive, {
      pageType: 'file',
      identity: 'chorus:README.md',
      tabIds: ['file:chorus:README.md', 'file:chorus:AGENT.md'],
      activeTabId: 'file:chorus:README.md',
      scrollByTab: {
        'file:chorus:README.md': { main: 12, 'file-code': 9, content: 3, 'file-content': 4, html: '<p>', 'bad key': 4, nested: { content: 'secret' } },
        'file:chorus:AGENT.md': 7,
        unknown: { main: 99 },
      },
    }).archive;
    const scene = peekScene(archive, 'file', 'chorus:README.md');
    expect(scene.scrollByTab['file:chorus:README.md']).toEqual({ main: 12, 'file-code': 9, content: 3, 'file-content': 4 });
    expect(scene.scrollByTab['file:chorus:AGENT.md']).toEqual({ main: 7 });
    expect(scene.scrollByTab.unknown).toBeUndefined();
  });

  it('merges a restored page into an existing same-type page without losing existing tabs', () => {
    const store = enabledStore();
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('worker') }));
    store.dispatch(actions.pageCloseTab('A', 'agent:worker'));
    store.dispatch(actions.pageCloseTab('A', 'agent:lead'));
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('other') }));
    const reopened = store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    expect(reopened.status).toBe('opened');
    const page = store.getState().mainState.page;
    expect(page.tabs.map((tab) => tab.id)).toEqual(['agent:other', 'agent:lead', 'agent:worker']);
  });
});
