import { describe, expect, it } from 'vitest';
import { actions, activeRegion, createShellStore } from '../../src/desktop/renderer/shell/state/index.js';

const agent = (agentId = 'workspace-agent') => ({ kind: 'agent', agentId, workspaceId: 'chorus', title: agentId });
const architecture = () => ({ kind: 'architecture', workspaceId: 'chorus', title: 'Agent Architecture' });
const file = (path = 'README.md') => ({ kind: 'file', workspaceId: 'chorus', path, title: path });

function authoritativeStore() {
  const store = createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus' });
  store.dispatch(actions.pageEnable());
  return store;
}

describe('UI-43 ShellState authoritative bridge', () => {
  it('opens sidebar Agent into MainState Single and keeps regions derived', () => {
    const store = authoritativeStore();
    store.dispatch(actions.openView(agent()));
    const state = store.getState();
    expect(state.mainState.kind).toBe('single');
    expect(state.mainState.page.type).toBe('agent');
    expect(state.regions.A.type).toBe('agent');
    expect(state.regions.A.tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent']);
    expect(state.regions.B).toBeNull();
  });

  it('Activity only changes sidebar activity; AgentPage is untouched', () => {
    const store = authoritativeStore();
    store.dispatch(actions.openView(agent()));
    const before = store.getState().mainState;
    store.dispatch(actions.activitySelect('architecture'));
    const state = store.getState();
    expect(state.activity).toBe('architecture');
    expect(state.mainState).toBe(before);
    expect(state.mainState.page.type).toBe('agent');
    expect(state.regions.A.type).toBe('agent');
  });

  it('creates Dual when AgentPage then workspace Architecture can fit; source stays Agent', () => {
    const store = authoritativeStore();
    store.dispatch(actions.openView(agent()));
    store.dispatch(actions.activitySelect('architecture'));
    const result = store.dispatch(actions.openView(architecture(), { canFitDual: true }));
    expect(result.status).toBe('created-other');
    const state = store.getState();
    expect(state.mainState.kind).toBe('dual');
    expect(state.mainState.left.type).toBe('agent');
    expect(state.mainState.left.tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent']);
    expect(state.mainState.right.type).toBe('architecture');
    expect(state.regions.A.type).toBe('agent');
    expect(state.regions.B.type).toBe('architecture');
    expect(activeRegion(state)).toBe('B');
    expect('activeRegion' in state).toBe(false);
  });

  it('does not replace AgentPage under narrow workspace Architecture; result narrow', () => {
    const store = authoritativeStore();
    store.dispatch(actions.openView(agent()));
    const before = store.getState().mainState;
    const result = store.dispatch(actions.openView(architecture(), { canFitDual: false }));
    expect(result.status).toBe('narrow');
    const state = store.getState();
    expect(state.mainState).toBe(before);
    expect(state.mainState.page.type).toBe('agent');
    expect(state.regions.A.type).toBe('agent');
  });

  it('routes Agent file reference to other page and preserves AgentPage', () => {
    const store = authoritativeStore();
    store.dispatch(actions.openView(agent()));
    const result = store.dispatch(actions.navigateView('A', file('README.md')));
    expect(result.status).toBe('created-other');
    const state = store.getState();
    expect(state.mainState.kind).toBe('dual');
    expect(state.mainState.left.type).toBe('agent');
    expect(state.mainState.right.type).toBe('file');
    expect(state.regions.A.type).toBe('agent');
    expect(state.regions.B.type).toBe('file');
  });

  it('closes Dual pages back to Single and Empty', () => {
    const store = authoritativeStore();
    store.dispatch(actions.openView(agent()));
    store.dispatch(actions.openView(architecture(), { canFitDual: true }));
    store.dispatch(actions.closeTab('B', 'architecture:chorus'));
    expect(store.getState().mainState.kind).toBe('single');
    expect(store.getState().mainState.page.type).toBe('agent');
    store.dispatch(actions.closeTab('A', 'agent:workspace-agent'));
    expect(store.getState().mainState.kind).toBe('empty');
    expect(store.getState().regions.B).toBeNull();
  });

  it('supports close-others/close-right and focus side through MainState', () => {
    const store = authoritativeStore();
    store.dispatch(actions.openView(agent('a')));
    store.dispatch(actions.openView(agent('b')));
    store.dispatch(actions.openView(agent('c')));
    store.dispatch(actions.closeOtherTabs('A', 'agent:b'));
    expect(store.getState().mainState.page.tabs.map((tab) => tab.id)).toEqual(['agent:b']);
    store.dispatch(actions.openView(agent('c')));
    store.dispatch(actions.openView(agent('d')));
    store.dispatch(actions.closeTabsToRight('A', 'agent:b'));
    expect(store.getState().mainState.page.tabs.map((tab) => tab.id)).toEqual(['agent:b']);
    store.dispatch(actions.openView(architecture(), { canFitDual: true }));
    expect(store.dispatch(actions.focusRegion('A')).status).toBe('focused');
    expect(store.getState().mainState.activeSide).toBe('left');
  });

  it('advances replacement through the bridge deterministically', () => {
    const store = authoritativeStore();
    store.dispatch(actions.openView(agent()));
    store.dispatch(actions.openView(architecture(), { canFitDual: true }));
    store.dispatch(actions.focusRegion('A'));
    const replaced = store.dispatch(actions.navigateView('A', file('README.md')));
    expect(replaced.status).toBe('replaced');
    expect(store.getState().mainState.transition.phase).toBe('cooling');
    expect(store.getState().mainState.left.type).toBe('agent');
    store.dispatch(actions.pageAdvance('saved'));
    store.dispatch(actions.pageAdvance('exiting'));
    store.dispatch(actions.pageAdvance('replaced'));
    const state = store.getState();
    expect(state.mainState.kind).toBe('dual');
    expect(state.mainState.transition).toBeNull();
    expect(state.mainState.left.type).toBe('agent');
    expect(state.mainState.right.type).toBe('file');
    expect(activeRegion(state)).toBe('B');
    expect('activeRegion' in state).toBe(false);
  });

  it('updates and saves scene state through bridge actions', () => {
    const store = authoritativeStore();
    store.dispatch(actions.openView(agent()));
    store.dispatch(actions.pageUpdateScene('left', { draft: 'draft', scrollByTab: { 'agent:workspace-agent': 12 } }));
    const page = store.getState().mainState.page;
    expect(page.scene.draft).toBe('draft');
    expect(page.scene.scrollByTab['agent:workspace-agent']).toEqual({ main: 12 });
  });
});
