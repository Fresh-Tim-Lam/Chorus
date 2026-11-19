import { describe, expect, it } from 'vitest';
import { actions, activeTab, agentTabId, architectureTabId, canSplit, canSplitClose, createShellStore, fileTabId, fileTreeWorkspace, lastWorkspaceTab, MAX_TABS_PER_PANE, paneTabCount, visibleTabs } from '../../src/desktop/renderer/shell/state/index.js';

const store = () => createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus' });
const agent = (id, workspaceId = null, title = id) => ({ kind: 'agent', id: agentTabId(id), agentId: id, title, workspaceId });
const file = (path, workspaceId = 'chorus') => ({ kind: 'file', id: fileTabId(workspaceId, path), path, title: path, workspaceId });
const arch = (workspaceId = 'chorus') => ({ kind: 'architecture', id: architectureTabId(workspaceId), title: 'Agent Architecture', workspaceId });

describe('UI-30 ShellState initial/atoms', () => {
  it('starts with two panes, no tabs, no split and left active', () => {
    const s = store().getState();
    expect(Object.keys(s.panes)).toEqual(['left', 'right']);
    expect(s.split).toBe(false);
    expect(s.activePane).toBe('left');
    expect(s.panes.left.tabs).toEqual([]);
    expect(s.panes.right.tabs).toEqual([]);
    expect(s.fileTree.workspaceId).toBe('chorus');
    expect(fileTreeWorkspace(s)).toBe('chorus');
    expect(s.contextMenu).toBeNull();
  });

  it('activity/sidebar actions never mutate tabs', () => {
    const shell = store();
    shell.dispatch(actions.openView(file('README.md')));
    const before = shell.getState();
    shell.dispatch(actions.activitySelect('architecture'));
    shell.dispatch(actions.sidebarTabSelect('files'));
    shell.dispatch(actions.sidebarToggle());
    expect(shell.getState().activity).toBe('architecture');
    expect(shell.getState().sidebar).toEqual({ collapsed: true, tab: 'files' });
    expect(visibleTabs(shell.getState()).map(({ tab }) => tab.id)).toEqual(visibleTabs(before).map(({ tab }) => tab.id));
  });
});

describe('UI-30 ShellState view open/focus', () => {
  it('opens a view in the active pane with canonical ids and selection', () => {
    const shell = store();
    const result = shell.dispatch(actions.openView({ kind: 'file', id: 'file:README.md', path: 'README.md', title: 'README.md' }));
    expect(result.status).toBe('opened');
    expect(visibleTabs(shell.getState()).map(({ tab }) => tab)).toMatchObject([{ id: 'file:chorus:README.md', kind: 'file', workspaceId: 'chorus', path: 'README.md' }]);
    expect(activeTab(shell.getState())?.id).toBe('file:chorus:README.md');
    expect(shell.getState().selection.filePath).toBe('README.md');
  });

  it('focuses an existing view globally instead of duplicating it across panes', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('lead')));
    shell.dispatch(actions.splitMove('left', 'agent:lead'));
    const again = shell.dispatch(actions.openView(agent('lead')));
    expect(again.status).toBe('focused');
    expect(visibleTabs(shell.getState()).filter(({ tab }) => tab.id === 'agent:lead')).toHaveLength(1);
    expect(shell.getState().activePane).toBe('right');
  });

  it('keeps architecture singleton per workspace and allows different workspaces', () => {
    const shell = store();
    shell.dispatch(actions.openView(arch('chorus')));
    shell.dispatch(actions.openView(arch('other')));
    expect(visibleTabs(shell.getState()).filter(({ tab }) => tab.kind === 'architecture')).toHaveLength(2);
    expect(shell.dispatch(actions.openView(arch('chorus'))).status).toBe('focused');
    expect(visibleTabs(shell.getState()).filter(({ tab }) => tab.kind === 'architecture' && tab.workspaceId === 'chorus')).toHaveLength(1);
  });

  it('keeps agent and file identities globally unique per workspace', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('lead')));
    shell.dispatch(actions.openView(file('README.md', 'one')));
    shell.dispatch(actions.openView(file('README.md', 'two')));
    const ids = visibleTabs(shell.getState()).map(({ tab }) => tab.id);
    expect(ids).toEqual(['agent:lead', 'file:one:README.md', 'file:two:README.md']);
  });

  it('enforces per-pane capacity without silently evicting', () => {
    const shell = store();
    for (let index = 0; index < MAX_TABS_PER_PANE; index += 1) shell.dispatch(actions.openView(file(`f-${index}.txt`)));
    const result = shell.dispatch(actions.openView(file('overflow.txt')));
    expect(result.status).toBe('limit');
    expect(paneTabCount(shell.getState(), 'left')).toBe(MAX_TABS_PER_PANE);
    expect(visibleTabs(shell.getState()).some(({ tab }) => tab.path === 'overflow.txt')).toBe(false);
  });
});

describe('UI-30 ShellState split/close', () => {
  it('moves the active tab to the right pane and merges back on close', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('a')));
    shell.dispatch(actions.openView(file('b.txt')));
    const moved = shell.dispatch(actions.splitMove('left', 'agent:a'));
    expect(moved.status).toBe('moved');
    expect(shell.getState().split).toBe(true);
    expect(shell.getState().activePane).toBe('right');
    expect(shell.getState().panes.right.tabs.map((tab) => tab.id)).toEqual(['agent:a']);
    expect(shell.getState().panes.left.tabs.map((tab) => tab.id)).toEqual(['file:chorus:b.txt']);
    const closed = shell.dispatch(actions.splitClose());
    expect(closed.status).toBe('closed');
    expect(shell.getState().split).toBe(false);
    expect(shell.getState().activePane).toBe('left');
    expect(shell.getState().panes.left.tabs.map((tab) => tab.id)).toEqual(['file:chorus:b.txt', 'agent:a']);
    expect(shell.getState().panes.right.tabs).toEqual([]);
  });

  it('refuses a merge over capacity and keeps both panes intact', () => {
    const shell = store();
    for (let index = 0; index < MAX_TABS_PER_PANE; index += 1) shell.dispatch(actions.openView(file(`f-${index}.txt`)));
    shell.dispatch(actions.splitMove('left', 'file:chorus:f-0.txt'));
    for (let index = 1; index < 3; index += 1) shell.dispatch(actions.openView(file(`r-${index}.txt`)));
    expect(canSplitClose(shell.getState())).toBe(false);
    const result = shell.dispatch(actions.splitClose());
    expect(result.status).toBe('limit');
    expect(shell.getState().split).toBe(true);
    expect(visibleTabs(shell.getState())).toHaveLength(MAX_TABS_PER_PANE + 2);
  });

  it('closing the last right tab collapses to left; closing left last while split keeps right active', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('a')));
    shell.dispatch(actions.splitMove('left', 'agent:a'));
    shell.dispatch(actions.closeTab('right', 'agent:a'));
    expect(shell.getState().split).toBe(false);
    expect(shell.getState().activePane).toBe('left');

    const second = store();
    second.dispatch(actions.openView(file('left.txt')));
    second.dispatch(actions.openView(file('right.txt')));
    second.dispatch(actions.splitMove('left', 'file:chorus:left.txt'));
    second.dispatch(actions.closeTab('left', 'file:chorus:right.txt'));
    expect(second.getState().split).toBe(true);
    expect(second.getState().activePane).toBe('right');
    expect(activeTab(second.getState())?.id).toBe('file:chorus:left.txt');
  });

  it('closes other/right tabs in the same pane only', () => {
    const shell = store();
    for (const path of ['a', 'b', 'c']) shell.dispatch(actions.openView(file(`${path}.txt`)));
    shell.dispatch(actions.splitMove('left', 'file:chorus:a.txt'));
    shell.dispatch(actions.openView(file('d.txt')));
    shell.dispatch(actions.closeTabsToRight('right', 'file:chorus:a.txt'));
    expect(shell.getState().panes.right.tabs.map((tab) => tab.id)).toEqual(['file:chorus:a.txt']);
    shell.dispatch(actions.openView(file('e.txt')));
    shell.dispatch(actions.closeOtherTabs('right', 'file:chorus:e.txt'));
    expect(shell.getState().panes.right.tabs.map((tab) => tab.id)).toEqual(['file:chorus:e.txt']);
  });
});

describe('UI-30 agentContext/fileTree/selection', () => {
  it('updates agent context only on agent activation and keeps it sticky across files', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('worker', 'other-ws')));
    shell.dispatch(actions.openView(file('src/a.ts')));
    expect(shell.getState().agentContext).toEqual({ agentId: 'worker', workspaceId: 'other-ws' });
    expect(fileTreeWorkspace(shell.getState())).toBe('other-ws');
    expect(shell.getState().fileTree.workspaceId).toBe('other-ws');
    expect(activeTab(shell.getState())?.kind).toBe('file');
  });

  it('falls back to current workspace for shared agents and after the last agent closes', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('lead')));
    expect(fileTreeWorkspace(shell.getState())).toBe('chorus');
    shell.dispatch(actions.closeTab('left', 'agent:lead'));
    expect(shell.getState().agentContext).toBeNull();
    expect(fileTreeWorkspace(shell.getState())).toBe('chorus');
  });

  it('switches context to another open agent when the active agent closes', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('a')));
    shell.dispatch(actions.openView(agent('b', 'ws-b')));
    expect(shell.getState().agentContext).toEqual({ agentId: 'b', workspaceId: 'ws-b' });
    shell.dispatch(actions.closeTab('left', 'agent:b'));
    expect(shell.getState().agentContext).toEqual({ agentId: 'a', workspaceId: null });
    expect(fileTreeWorkspace(shell.getState())).toBe('chorus');
  });

  it('does not clear file tree when activating a file/architecture tab', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('a', 'ws-a')));
    shell.dispatch(actions.openView(arch('chorus')));
    expect(shell.getState().agentContext).toEqual({ agentId: 'a', workspaceId: 'ws-a' });
    expect(fileTreeWorkspace(shell.getState())).toBe('ws-a');
  });
});

describe('UI-30 ShellState menus/capacity selectors', () => {
  it('keeps one context-menu state and closes it', () => {
    const shell = store();
    shell.dispatch(actions.contextMenuOpen({ paneId: 'left', tabId: 'agent:a', x: 10, y: 20 }));
    shell.dispatch(actions.contextMenuOpen({ paneId: 'left', tabId: 'agent:b', x: 30, y: 40 }));
    expect(shell.getState().contextMenu).toMatchObject({ open: true, tabId: 'agent:b' });
    shell.dispatch(actions.contextMenuClose());
    expect(shell.getState().contextMenu).toBeNull();
  });

  it('disables split in a narrow window and remembers the last workspace tab', () => {
    const shell = store();
    shell.dispatch(actions.openView(file('README.md')));
    expect(canSplit(shell.getState())).toBe(true);
    expect(canSplit(shell.getState(), { narrow: true })).toBe(false);
    expect(shell.dispatch(actions.splitMove('left', 'file:chorus:README.md', { narrow: true })).status).toBe('narrow');
    expect(shell.getState().split).toBe(false);
    expect(lastWorkspaceTab(shell.getState())?.tab.id).toBe('file:chorus:README.md');
  });
});
