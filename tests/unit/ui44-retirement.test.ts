import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { actions, activeRegion, createShellStore } from '../../src/desktop/renderer/shell/state/index.js';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const agent = (agentId = 'lead') => ({ kind: 'agent', agentId, workspaceId: 'chorus', title: agentId });
const architecture = () => ({ kind: 'architecture', workspaceId: 'chorus', title: 'Agent Architecture' });

function enabledStore() {
  const store = createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus' });
  store.dispatch(actions.pageEnable());
  return store;
}

describe('UI-44 retirement audit', () => {
  it('real UI dispatches only page/* trigger actions, not writable activeRegion actions', () => {
    const tabs = read('src/desktop/renderer/shell/tabs-view.js');
    for (const legacy of ['actions.openView', 'actions.navigateView', 'actions.activateTab', 'actions.closeTab', 'actions.closeOtherTabs', 'actions.closeTabsToRight', 'actions.focusRegion', 'actions.mergeRegions']) {
      expect(tabs).not.toContain(legacy);
    }
    for (const pageAction of ['actions.pageTrigger', 'actions.pageActivateTab', 'actions.pageCloseTab', 'actions.pageFocusSide', 'actions.pageCloseOtherTabs', 'actions.pageCloseRightTabs']) {
      expect(tabs).toContain(pageAction);
    }
    const shell = read('src/desktop/renderer/shell/shell.js');
    expect(shell).toContain('actions.pageEnable()');
    expect(shell).not.toContain('tabs.openArchitecture');
    expect(tabs).not.toContain('openArchitecture');
  });

  it('authoritative state has no top-level activeRegion; activeRegion selector is derived from activeSide', () => {
    const store = enabledStore();
    expect('activeRegion' in store.getState()).toBe(false);
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent() }));
    expect('activeRegion' in store.getState()).toBe(false);
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: architecture() }, { canFitDual: true }));
    expect('activeRegion' in store.getState()).toBe(false);
    expect(activeRegion(store.getState())).toBe('B');
    expect(store.getState().mainState.activeSide).toBe('right');
  });

  it('legacy actions cannot bypass Trigger to replace source in authoritative mode', () => {
    const store = enabledStore();
    store.dispatch(actions.openView(agent()));
    const source = store.getState().mainState;
    store.dispatch(actions.activitySelect('architecture'));
    const shallow = store.dispatch(actions.openView(architecture(), { canFitDual: false }));
    expect(shallow.status).toBe('narrow');
    expect(store.getState().mainState).toBe(source);
    expect(store.getState().mainState.page.type).toBe('agent');
    const dual = store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: architecture() }, { canFitDual: true }));
    expect(dual.status).toBe('created-other');
    expect(store.getState().mainState.left.type).toBe('agent');
    expect(store.getState().mainState.right.type).toBe('architecture');
  });

  it('keeps MainState pages single-type and scene render-data free after UI actions', () => {
    const store = enabledStore();
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('worker') }));
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: architecture() }, { canFitDual: true }));
    const state = store.getState();
    expect(state.mainState.left.tabs.every((tab) => tab.type === state.mainState.left.type)).toBe(true);
    expect(state.mainState.right.tabs.every((tab) => tab.type === state.mainState.right.type)).toBe(true);
    const scene = state.mainState.left.scene;
    expect(Object.keys(scene).sort()).toEqual(['activeTabId', 'draft', 'identity', 'pageType', 'popover', 'scrollByTab', 'selectedNodeId', 'selection', 'tabIds', 'detailTab', 'version'].sort());
    expect(JSON.stringify(scene)).not.toMatch(/<html|apiResponse|commandResult|content:/i);
  });
});
