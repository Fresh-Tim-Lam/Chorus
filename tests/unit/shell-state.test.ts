import { describe, expect, it } from 'vitest';
import { actions, activeRegion, activeTab, activeTabFor, canCreateRegion, canMergeRegions, createShellStore, fileTreeWorkspace, MAX_TABS_PER_REGION, regionTabCount, visibleTabs } from '../../src/desktop/renderer/shell/state/index.js';

const store = () => createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus' });
const agent = (id, workspaceId = null, title = id) => ({ kind: 'agent', id: `agent:${id}`, agentId: id, title, workspaceId });
const file = (path, workspaceId = 'chorus') => ({ kind: 'file', id: `file:${workspaceId}:${path}`, path, title: path, workspaceId });
const arch = (workspaceId = 'chorus') => ({ kind: 'architecture', workspaceId, title: 'Agent Architecture' });
const ids = (shell, regionId) => shell.getState().regions[regionId].tabs.map((tab) => tab.id);

describe('UI-35 ShellState regions', () => {
  it('starts with region A only, no global tabs/split and file tree current workspace', () => {
    const shell = store();
    const state = shell.getState();
    expect(Object.keys(state.regions)).toEqual(['A', 'B']);
    expect(state.regions.B).toBeNull();
    expect(state.regionCount).toBe(1);
    expect(state.activeRegion).toBe('A');
    expect(state.panes).toBeUndefined();
    expect(state.split).toBeUndefined();
    expect(state.fileTree.workspaceId).toBe('chorus');
    expect(fileTreeWorkspace(state)).toBe('chorus');
    expect(canCreateRegion(state)).toBe(true);
    expect(canCreateRegion(state, { narrow: true })).toBe(false);
  });

  it('opens non-context views only in activeRegion and focuses per-region duplicates', () => {
    const shell = store();
    expect(shell.dispatch(actions.openView(file('README.md'))).status).toBe('opened');
    expect(shell.getState().regions.B).toBeNull();
    expect(ids(shell, 'A')).toEqual(['file:chorus:README.md']);
    shell.dispatch(actions.focusRegion('A'));
    expect(shell.dispatch(actions.openView(file('README.md'))).status).toBe('focused');
    expect(ids(shell, 'A')).toHaveLength(1);
  });

  it('navigates A to B, keeps A source active tab, then B to A replaces A with file', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('lead')));
    const created = shell.dispatch(actions.navigateView('A', arch('chorus')));
    expect(created.status).toBe('opened');
    expect(created.targetRegion).toBe('B');
    expect(shell.getState().regionCount).toBe(2);
    expect(activeRegion(shell.getState())).toBe('B');
    expect(activeTabFor(shell.getState(), 'A')?.id).toBe('agent:lead');
    expect(ids(shell, 'B')).toEqual(['architecture:chorus']);
    const back = shell.dispatch(actions.navigateView('B', file('README.md')));
    expect(back.targetRegion).toBe('A');
    expect(back.status).toBe('replaced');
    expect(back.replacedType).toBe('agent');
    expect(ids(shell, 'A')).toEqual(['file:chorus:README.md']);
    expect(ids(shell, 'B')).toEqual(['architecture:chorus']);
    expect(activeRegion(shell.getState())).toBe('A');
  });

  it('allows the same view in both regions and focuses an existing target view', () => {
    const shell = store();
    shell.dispatch(actions.openView(arch('chorus')));
    shell.dispatch(actions.navigateView('A', arch('chorus')));
    expect(ids(shell, 'A')).toEqual(['architecture:chorus']);
    expect(ids(shell, 'B')).toEqual(['architecture:chorus']);
    shell.dispatch(actions.navigateView('B', arch('chorus')));
    expect(visibleTabs(shell.getState()).filter(({ tab }) => tab.id === 'architecture:chorus')).toHaveLength(2);
    expect(activeRegion(shell.getState())).toBe('A');
  });

  it('replaces the source region when narrow navigation has a different type', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('lead')));
    const result = shell.dispatch(actions.navigateView('A', arch('chorus'), { narrow: true }));
    expect(result.status).toBe('degraded');
    expect(result.replacedType).toBe('agent');
    expect(shell.getState().regions.B).toBeNull();
    expect(ids(shell, 'A')).toEqual(['architecture:chorus']);
    expect(shell.getState().regions.A.type).toBe('architecture');
  });

  it('rejects navigation to a full target region without changing activeRegion or tabs', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('lead')));
    shell.dispatch(actions.navigateView('A', arch('chorus')));
    for (let index = 0; index < MAX_TABS_PER_REGION; index += 1) shell.dispatch(actions.openView(file(`f${index}.txt`)));
    // activeRegion is A after opening files; move five into B is not a region operation, so fill B through both-region tab opens is avoided.
    const before = shell.getState();
    expect(regionTabCount(before, 'B')).toBe(10);
    shell.dispatch(actions.activateTab('A', 'agent:lead'));
    const limit = shell.dispatch(actions.navigateView('A', file('overflow.txt')));
    expect(limit.status).toBe('limit');
    expect(shell.getState().activeRegion).toBe('A');
    expect(regionTabCount(shell.getState(), 'B')).toBe(10);
  });

  it('merges same-type B into A; different-type merge keeps the active region', () => {
    const shell = store();
    shell.dispatch(actions.openView(file('a.txt')));
    shell.dispatch(actions.navigateView('A', file('b.txt')));
    expect(shell.getState().regions.A.type).toBe('file');
    expect(shell.getState().regions.B.type).toBe('file');
    expect(shell.dispatch(actions.mergeRegions()).status).toBe('merged');
    expect(shell.getState().regions.B).toBeNull();
    expect(shell.getState().activeRegion).toBe('A');
    expect(ids(shell, 'A')).toEqual(['file:chorus:a.txt', 'file:chorus:b.txt']);

    const other = store();
    other.dispatch(actions.openView(file('a.txt')));
    other.dispatch(actions.navigateView('A', agent('worker')));
    const merged = other.dispatch(actions.mergeRegions());
    expect(merged.status).toBe('replaced');
    expect(merged.kept).toBe('B');
    expect(other.getState().regions.B).toBeNull();
    expect(other.getState().regions.A.type).toBe('agent');
    expect(ids(other, 'A')).toEqual(['agent:worker']);
  });

  it('close active selects right neighbour then previous, and closing A last activates B', () => {
    const shell = store();
    for (const name of ['a.txt', 'b.txt', 'c.txt']) shell.dispatch(actions.openView(file(name)));
    shell.dispatch(actions.activateTab('A', 'file:chorus:b.txt'));
    shell.dispatch(actions.closeTab('A', 'file:chorus:b.txt'));
    expect(activeTabFor(shell.getState(), 'A')?.id).toBe('file:chorus:c.txt');
    shell.dispatch(actions.closeTab('A', 'file:chorus:c.txt'));
    expect(activeTabFor(shell.getState(), 'A')?.id).toBe('file:chorus:a.txt');

    const second = store();
    second.dispatch(actions.openView(file('left.txt')));
    second.dispatch(actions.navigateView('A', agent('worker')));
    second.dispatch(actions.closeTab('A', 'file:chorus:left.txt'));
    expect(second.getState().regions.B).not.toBeNull();
    expect(second.getState().activeRegion).toBe('B');
    expect(activeTab(second.getState())?.id).toBe('agent:worker');
  });

  it('keeps agentContext/fileTree sticky across file/architecture and across regions', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('worker', 'ws-worker')));
    expect(fileTreeWorkspace(shell.getState())).toBe('ws-worker');
    shell.dispatch(actions.navigateView('A', arch('chorus')));
    expect(shell.getState().agentContext).toEqual({ agentId: 'worker', workspaceId: 'ws-worker' });
    shell.dispatch(actions.navigateView('A', file('README.md', 'ws-worker')));
    expect(shell.getState().agentContext).toEqual({ agentId: 'worker', workspaceId: 'ws-worker' });
    shell.dispatch(actions.closeTab('A', 'agent:worker'));
    expect(shell.getState().agentContext).toBeNull();
    expect(fileTreeWorkspace(shell.getState())).toBe('chorus');
  });

  it('keeps one context menu state and region focus valid', () => {
    const shell = store();
    shell.dispatch(actions.openView(file('README.md')));
    shell.dispatch(actions.contextMenuOpen({ regionId: 'A', tabId: 'file:chorus:README.md', x: 10, y: 20 }));
    shell.dispatch(actions.contextMenuOpen({ regionId: 'A', tabId: 'file:chorus:README.md', x: 30, y: 40 }));
    expect(shell.getState().contextMenu).toMatchObject({ open: true, x: 30, y: 40 });
    expect(shell.dispatch(actions.contextMenuClose()).status).toBe('closed');
    expect(shell.getState().contextMenu).toBeNull();
    expect(shell.dispatch(actions.focusRegion('B')).status).toBe('missing');
    expect(activeRegion(shell.getState())).toBe('A');
  });
});

describe('UI-35 region extras', () => {
  it('replaces activeRegion B when a non-context entry has a different type', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('source')));
    shell.dispatch(actions.navigateView('A', arch('chorus')));
    expect(activeRegion(shell.getState())).toBe('B');
    const result = shell.dispatch(actions.openView(file('from-tree.txt')));
    expect(result.status).toBe('replaced');
    expect(ids(shell, 'A')).toEqual(['agent:source']);
    expect(ids(shell, 'B')).toEqual(['file:chorus:from-tree.txt']);
    expect(shell.getState().regions.B.type).toBe('file');
    expect(activeRegion(shell.getState())).toBe('B');
  });

  it('rejects merge when same-type A+B exceeds capacity and keeps B', () => {
    const shell = store();
    for (let index = 0; index < MAX_TABS_PER_REGION; index += 1) shell.dispatch(actions.openView(file(`a${index}.txt`)));
    shell.dispatch(actions.navigateView('A', file('b.txt')));
    expect(shell.getState().regions.B).not.toBeNull();
    expect(shell.dispatch(actions.mergeRegions()).status).toBe('limit');
    expect(shell.getState().regions.B?.tabs).toHaveLength(1);
    expect(ids(shell, 'A')).toHaveLength(MAX_TABS_PER_REGION);
  });

  it('close-other/close-right in B stay region-local and B folds only when empty', () => {
    const shell = store();
    shell.dispatch(actions.openView(file('a.txt')));
    shell.dispatch(actions.navigateView('A', agent('worker')));
    shell.dispatch(actions.openView(agent('b')));
    shell.dispatch(actions.openView(agent('c')));
    shell.dispatch(actions.closeOtherTabs('B', 'agent:worker'));
    expect(ids(shell, 'B')).toEqual(['agent:worker']);
    shell.dispatch(actions.closeTab('B', 'agent:worker'));
    expect(shell.getState().regions.B).toBeNull();
    expect(ids(shell, 'A')).toEqual(['file:chorus:a.txt']);
  });

  it('keeps architecture per-region per-workspace singleton', () => {
    const shell = store();
    shell.dispatch(actions.openView(arch('chorus')));
    shell.dispatch(actions.navigateView('A', arch('chorus')));
    expect(ids(shell, 'A')).toEqual(['architecture:chorus']);
    expect(ids(shell, 'B')).toEqual(['architecture:chorus']);
    shell.dispatch(actions.activateTab('A', 'architecture:chorus'));
    shell.dispatch(actions.openView(arch('other')));
    expect(ids(shell, 'A')).toEqual(['architecture:chorus', 'architecture:other']);
  });

  it('focuses target view without duplicating in target region', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('source')));
    shell.dispatch(actions.navigateView('A', arch('chorus')));
    shell.dispatch(actions.navigateView('A', arch('chorus')));
    expect(ids(shell, 'B')).toEqual(['architecture:chorus']);
    expect(activeRegion(shell.getState())).toBe('B');
  });

  it('returns invalid for a malformed view', () => {
    const shell = store();
    expect(shell.dispatch(actions.openView({ kind: 'unknown' })).status).toBe('invalid');
    expect(shell.dispatch(actions.navigateView('A', null)).status).toBe('invalid');
  });

  it('focusRegion validates B existence and updates active pane', () => {
    const shell = store();
    expect(shell.dispatch(actions.focusRegion('B')).status).toBe('missing');
    shell.dispatch(actions.openView(agent('source')));
    shell.dispatch(actions.navigateView('A', arch('chorus')));
    expect(activeRegion(shell.getState())).toBe('B');
    shell.dispatch(actions.focusRegion('A'));
    expect(activeRegion(shell.getState())).toBe('A');
    expect(activeTabFor(shell.getState(), 'B')?.id).toBe('architecture:chorus');
  });

  it('closing last B returns file tree to current workspace', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('worker', 'ws-worker')));
    shell.dispatch(actions.navigateView('A', agent('other', 'ws-other')));
    expect(fileTreeWorkspace(shell.getState())).toBe('ws-other');
    shell.dispatch(actions.closeTab('B', 'agent:other'));
    expect(shell.getState().regions.B).toBeNull();
    expect(fileTreeWorkspace(shell.getState())).toBe('ws-worker');
  });
});

describe('UI-124 homogeneous region browser', () => {
  it('replaces A architecture with file while B agent stays agent', () => {
    const shell = store();
    shell.dispatch(actions.openView(arch('chorus')));
    shell.dispatch(actions.navigateView('A', agent('worker')));
    expect(shell.getState().regions.A.type).toBe('architecture');
    expect(shell.getState().regions.B.type).toBe('agent');
    shell.dispatch(actions.navigateView('B', file('README.md')));
    const state = shell.getState();
    expect(state.regions.A.type).toBe('file');
    expect(ids(shell, 'A')).toEqual(['file:chorus:README.md']);
    expect(state.regions.B.type).toBe('agent');
    expect(ids(shell, 'B')).toEqual(['agent:worker']);
    expect(state.activeRegion).toBe('A');
  });

  it('keeps same-type multiple tabs when adding or focusing', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('a')));
    shell.dispatch(actions.openView(agent('b')));
    expect(ids(shell, 'A')).toEqual(['agent:a', 'agent:b']);
    expect(shell.getState().regions.A.type).toBe('agent');
    shell.dispatch(actions.openView(file('x.txt')));
    expect(shell.getState().regions.A.type).toBe('file');
    expect(ids(shell, 'A')).toEqual(['file:chorus:x.txt']);
    shell.dispatch(actions.openView(agent('a')));
    expect(ids(shell, 'A')).toEqual(['agent:a']);
  });

  it('narrow merge is deterministic: same type merges, different type keeps active region', () => {
    const same = store();
    same.dispatch(actions.openView(file('a.txt')));
    same.dispatch(actions.navigateView('A', file('b.txt')));
    expect(same.dispatch(actions.mergeRegions()).status).toBe('merged');
    expect(ids(same, 'A')).toEqual(['file:chorus:a.txt', 'file:chorus:b.txt']);

    const diff = store();
    diff.dispatch(actions.openView(arch('chorus')));
    diff.dispatch(actions.navigateView('A', agent('worker')));
    const replaced = diff.dispatch(actions.mergeRegions());
    expect(replaced.status).toBe('replaced');
    expect(replaced.kept).toBe('B');
    expect(diff.getState().regions.A.type).toBe('agent');
    expect(ids(diff, 'A')).toEqual(['agent:worker']);
  });
});
