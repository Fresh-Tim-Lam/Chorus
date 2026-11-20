import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { actions, createShellStore } from '../../src/desktop/renderer/shell/state/index.js';

const agent = (agentId, workspaceId = 'chorus') => ({ kind: 'agent', id: `agent:${agentId}`, agentId, workspaceId, title: agentId });
const file = (path, workspaceId = 'chorus') => ({ kind: 'file', workspaceId, path, title: path });
const architecture = (workspaceId = 'chorus') => ({ kind: 'architecture', workspaceId, title: 'Agent Architecture' });

function storeV07() {
  const store = createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus', uiV07: true });
  store.dispatch(actions.pageEnable());
  return store;
}

describe('UI-47 v0.7 Surface', () => {
  it('opens Contract full main surface without changing MainState and restores on close', () => {
    const store = storeV07();
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: architecture() }, { canFitDual: true }));
    const before = store.getState().mainState;
    expect(store.dispatch(actions.openContract()).status).toBe('opened');
    expect(store.getState().surface.kind).toBe('contract');
    expect(store.getState().mainState).toBe(before);
    expect(store.dispatch(actions.activitySelect('architecture')).status).toBe('applied');
    expect(store.getState().surface.kind).toBe('contract');
    expect(store.dispatch(actions.closeContract()).status).toBe('closed');
    expect(store.getState().surface.kind).toBe('pages');
    expect(store.getState().mainState).toEqual(before);
  });

  it('A6 returns to pages before a page navigation action', () => {
    const store = storeV07();
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    store.dispatch(actions.openContract());
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: file('README.md') }));
    const state = store.getState();
    expect(state.surface.kind).toBe('pages');
    expect(state.mainState.kind).toBe('dual');
    expect(state.mainState.left.type).toBe('agent');
    expect(state.mainState.right.type).toBe('file');
  });

  it('Contract source exposes only business-unimplemented placeholder copy', () => {
    const source = readFileSync(new URL('../../src/desktop/renderer/shell/surface/contract-view.js', import.meta.url), 'utf8');
    expect(source).toContain('业务未实现');
    expect(source).toContain('contract-unimplemented');
    expect(source).not.toMatch(/已确认|已实现|comment\s*:|confirmed\s*:/i);
  });

  it('Agent detail content exposes overview/session/files tabs without multi-agent tab collection', () => {
    const source = readFileSync(new URL('../../src/desktop/renderer/shell/content/agent-detail-content.js', import.meta.url), 'utf8');
    expect(source).toContain("['overview', '概览']");
    expect(source).toContain("['session', '会话']");
    expect(source).toContain("['files', '文件引用']");
    expect(source).toContain('data-testid="agent-detail-tabs"');
    expect(source).toContain('data-agent-detail-panel');
  });
});

describe('UI-47 v0.7 single AgentPage', () => {
  it('never adds a second agent tab; different agent becomes Dual or target replacement', () => {
    const store = storeV07();
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    const dual = store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('workspace-agent') }, { canFitDual: true }));
    expect(dual.status).toBe('created-other');
    let state = store.getState().mainState;
    expect(state.left.tabs.map((tab) => tab.id)).toEqual(['agent:lead']);
    expect(state.right.tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent']);
    expect(state.left.tabs).toHaveLength(1);
    expect(state.right.tabs).toHaveLength(1);
    const sourceBefore = state.right;
    const replacing = store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('worker-1') }));
    expect(replacing.status).toBe('replaced');
    state = store.getState().mainState;
    expect(state.right).toEqual(sourceBefore);
    expect(state.transition?.phase).toBe('cooling');
    expect(state.left.type).toBe('agent');
    expect(state.left.tabs.map((tab) => tab.id)).toEqual(['agent:lead']);
  });

  it('different agent in narrow Single is no-op and keeps source', () => {
    const store = storeV07();
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    const before = store.getState().mainState;
    const result = store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('worker-1') }, { canFitDual: false }));
    expect(['cannot-fit', 'narrow']).toContain(result.status);
    expect(store.getState().mainState).toEqual(before);
  });

  it('keeps detailTab scene across updates and restores only target agent from a legacy multi-agent scene', () => {
    const store = storeV07();
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    store.dispatch(actions.pageUpdateScene('left', { detailTab: 'session' }));
    expect(store.getState().mainState.page.scene.detailTab).toBe('session');
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('worker-1') }, { canFitDual: true }));
    store.dispatch(actions.pageCloseTab('A', 'agent:lead'));
    store.dispatch(actions.pageCloseTab('B', 'agent:worker-1'));
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('lead') }));
    const page = store.getState().mainState.page;
    expect(page.tabs.map((tab) => tab.id)).toEqual(['agent:lead']);
    expect(page.scene.detailTab).toBe('session');
  });

  it('allows same-workspace file tabs but separates different workspaces', () => {
    const store = storeV07();
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: file('README.md') }));
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: file('AGENT.md') }));
    expect(store.getState().mainState.kind).toBe('single');
    expect(store.getState().mainState.page.tabs).toHaveLength(2);
    const separated = store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: file('README.md', 'atlas') }, { canFitDual: true }));
    expect(separated.status).toBe('created-other');
    expect(store.getState().mainState.right.tabs.map((tab) => tab.id)).toEqual(['file:atlas:README.md']);
  });

  it('keeps ArchitecturePage single-workspace in v0.7', () => {
    const store = storeV07();
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: architecture('chorus') }));
    const separated = store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: architecture('atlas') }, { canFitDual: true }));
    expect(separated.status).toBe('created-other');
    expect(store.getState().mainState.right.tabs).toHaveLength(1);
    expect(store.getState().mainState.left.tabs).toHaveLength(1);
  });
});

describe('UI-47 v0.7 file tree workspace context', () => {
  it('follows active agent workspace and falls back to current when agent leaves', () => {
    const store = storeV07();
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('atlas-agent', 'atlas') }));
    expect(store.getState().fileTree.workspaceId).toBe('atlas');
    expect(store.getState().agentContext).toEqual({ agentId: 'atlas-agent', workspaceId: 'atlas' });
    store.dispatch(actions.pageCloseTab('A', 'agent:atlas-agent'));
    expect(store.getState().fileTree.workspaceId).toBe('chorus');
    expect(store.getState().agentContext).toBeNull();
  });

  it('reports a conflict when manually switching away from active agent workspace', () => {
    const store = storeV07();
    store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent('atlas-agent', 'atlas') }));
    const result = store.dispatch(actions.workspaceSelect('chorus'));
    expect(result.status).toBe('conflict');
    expect(store.getState().fileTree.workspaceId).toBe('atlas');
  });
});
