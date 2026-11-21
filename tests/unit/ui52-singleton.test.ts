import { describe, expect, it } from 'vitest';
import { actions, createShellStore } from '../../src/desktop/renderer/shell/state/index.js';
import { normalizeMainState } from '../../src/desktop/renderer/shell/main-state/index.js';

const agent = (agentId, workspaceId = 'chorus') => ({ kind: 'agent', id: `agent:${agentId}`, agentId, workspaceId, title: agentId });
const file = (path, workspaceId = 'chorus') => ({ kind: 'file', workspaceId, path, title: path });
const architecture = (workspaceId = 'chorus') => ({ kind: 'architecture', workspaceId, title: 'Agent Architecture' });

function store() {
  const shell = createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus', uiV07: true, singletonPages: true });
  shell.dispatch(actions.pageEnable());
  return shell;
}

function pages(shell) {
  const state = shell.getState().mainState;
  if (state.kind === 'empty') return [];
  return state.kind === 'single' ? [state.page] : [state.left, state.right];
}

function ids(page) {
  return page?.tabs.map((tab) => tab.id) ?? [];
}

describe('UI-52 singleton Page types', () => {
  it('replaces the unique AgentPage identity even when it is the active source', () => {
    const shell = store();
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    const first = shell.getState().mainState;
    expect(first.kind).toBe('single');
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: file('README.md') }, { canFitDual: true }));
    expect(shell.getState().mainState.kind).toBe('dual');
    const replaced = shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('workspace-agent') }));
    expect(replaced.status).toBe('replaced');
    const state = shell.getState().mainState;
    expect(state.kind).toBe('dual');
    expect(state.left.type).toBe('agent');
    expect(state.left.tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent']);
    expect(state.right.type).toBe('file');
    expect(state.right.tabs.map((tab) => tab.id)).toEqual(['file:chorus:README.md']);
    expect(state.activeSide).toBe('left');
  });

  it('replaces a single AgentPage identity in narrow mode without creating a second page', () => {
    const shell = store();
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    const before = shell.getState().mainState;
    const result = shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('worker-1') }, { canFitDual: false }));
    expect(['replaced', 'opened']).toContain(result.status);
    const after = shell.getState().mainState;
    expect(before.kind).toBe('single');
    expect(after.kind).toBe('single');
    expect(ids(after.page)).toEqual(['agent:worker-1']);
  });

  it('keeps one FilePage and appends files from different workspaces to its tabs', () => {
    const shell = store();
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: file('README.md') }));
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: file('AGENT.md') }));
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: file('README.md', 'atlas') }));
    const state = shell.getState().mainState;
    expect(state.kind).toBe('single');
    expect(state.page.type).toBe('file');
    expect(ids(state.page)).toEqual(['file:chorus:README.md', 'file:chorus:AGENT.md', 'file:atlas:README.md']);
    shell.dispatch(actions.pageCloseTab('A', 'file:chorus:README.md'));
    expect(shell.getState().mainState.kind).toBe('single');
    shell.dispatch(actions.pageCloseTab('A', 'file:chorus:AGENT.md'));
    shell.dispatch(actions.pageCloseTab('A', 'file:atlas:README.md'));
    expect(shell.getState().mainState.kind).toBe('empty');
  });

  it('focuses/adds to a background FilePage instead of creating a second FilePage', () => {
    const shell = store();
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: file('README.md') }));
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }, { canFitDual: true }));
    expect(pages(shell).map((page) => page.type)).toEqual(['file', 'agent']);
    const result = shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: file('AGENT.md') }));
    const state = shell.getState().mainState;
    expect(['opened', 'focused']).toContain(result.status);
    expect(state.kind).toBe('dual');
    expect(state.activeSide).toBe('left');
    expect(state.left.type).toBe('file');
    expect(state.left.tabs.map((tab) => tab.id)).toEqual(['file:chorus:README.md', 'file:chorus:AGENT.md']);
    expect(state.right.type).toBe('agent');
  });

  it('never creates a second page of any type across interleaved triggers', () => {
    const shell = store();
    const sequence = [agent('lead'), file('README.md'), agent('workspace-agent'), file('AGENT.md'), architecture('chorus'), agent('worker-1'), file('CONFIG.json'), architecture('atlas')];
    for (const targetView of sequence) {
      shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView }, { canFitDual: true }));
      const current = pages(shell);
      expect(new Set(current.map((page) => page.type)).size).toBe(current.length);
    }
    const state = shell.getState().mainState;
    expect(state.kind === 'empty' || state.kind === 'single' || state.kind === 'dual').toBe(true);
  });

  it('uses unique ArchitecturePage workspace switching instead of a second architecture page', () => {
    const shell = store();
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: architecture('chorus') }));
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: file('README.md') }, { canFitDual: true }));
    const switched = shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: architecture('atlas') }));
    expect(switched.status).toBe('replaced');
    const state = shell.getState().mainState;
    expect(state.kind).toBe('dual');
    expect(state.left.type).toBe('architecture');
    expect(state.left.tabs.map((tab) => tab.id)).toEqual(['architecture:atlas']);
    expect(state.right.type).toBe('file');
  });

  it('replaces the target page for a third type and never creates a third page', () => {
    const shell = store();
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: file('README.md') }, { canFitDual: true }));
    const cooling = shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: architecture('chorus') }));
    expect(cooling.status).toBe('replaced');
    let state = shell.getState().mainState;
    expect(state.kind).toBe('dual');
    expect(state.transition?.targetType).toBe('architecture');
    expect(pages(shell)).toHaveLength(2);
    for (const phase of ['saved', 'exiting', 'replaced']) shell.dispatch(actions.pageAdvance(phase));
    state = shell.getState().mainState;
    expect(state.kind).toBe('dual');
    expect(new Set(pages(shell).map((page) => page.type))).toEqual(new Set(['file', 'architecture']));
    expect(state.transition).toBeNull();
  });

  it('closes a file tab without deleting the other page and deletes FilePage only after the last tab', () => {
    const shell = store();
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: file('README.md') }));
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }, { canFitDual: true }));
    const fileSide = shell.getState().mainState.left.type === 'file' ? 'left' : 'right';
    shell.dispatch(actions.pageCloseTab(fileSide === 'left' ? 'A' : 'B', 'file:chorus:README.md'));
    const state = shell.getState().mainState;
    expect(state.kind).toBe('single');
    expect(state.page.type).toBe('agent');
  });

  it('keeps Agent detail scene when the unique AgentPage identity is replaced and reopened', () => {
    const shell = store();
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    shell.dispatch(actions.pageUpdateScene(null, { detailTab: 'session' }));
    expect(shell.getState().mainState.page.scene.detailTab).toBe('session');
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('workspace-agent') }));
    expect(shell.getState().mainState.page.tabs[0].id).toBe('agent:workspace-agent');
    shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    const restored = shell.getState().mainState.page;
    expect(restored.tabs.map((tab) => tab.id)).toEqual(['agent:lead']);
    expect(restored.scene.detailTab).toBe('session');
  });

  it('repairs a legacy dual with two FilePages into one merged FilePage', () => {
    const left = { type: 'file', tabs: [{ kind: 'file', id: 'file:chorus:README.md', workspaceId: 'chorus', path: 'README.md' }], activeTabId: 'file:chorus:README.md', status: 'active', scene: {} };
    const right = { type: 'file', tabs: [{ kind: 'file', id: 'file:chorus:AGENT.md', workspaceId: 'chorus', path: 'AGENT.md' }], activeTabId: 'file:chorus:AGENT.md', status: 'background', scene: {} };
    const normalized = normalizeMainState({ kind: 'dual', left, right, activeSide: 'right' }, { singletonPages: true });
    expect(normalized.kind).toBe('single');
    expect(normalized.page.tabs.map((tab) => tab.id)).toEqual(['file:chorus:AGENT.md', 'file:chorus:README.md']);
  });
});
