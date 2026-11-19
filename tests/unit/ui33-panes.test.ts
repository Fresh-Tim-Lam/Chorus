import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { actions, activeTab, canSplit, canSplitClose, createShellStore, MAX_TABS_PER_PANE, paneTabCount, visibleTabs } from '../../src/desktop/renderer/shell/state/index.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');
const store = () => createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus' });
const file = (name: string) => ({ kind: 'file', path: `${name}.txt`, title: `${name}.txt` });
const id = (name: string) => `file:chorus:${name}.txt`;

describe('UI-33 pane/tab state machine', () => {
  it('requires an active tab for split and moves that active tab to the right pane', () => {
    const shell = store();
    expect(canSplit(shell.getState())).toBe(false);
    shell.dispatch(actions.openView(file('a')));
    shell.dispatch(actions.openView(file('b')));
    expect(canSplit(shell.getState())).toBe(true);
    const result = shell.dispatch(actions.splitMove('left', id('b')));
    expect(result.status).toBe('moved');
    expect(shell.getState().activePane).toBe('right');
    expect(activeTab(shell.getState())?.id).toBe(id('b'));
    expect(shell.getState().panes.right.tabs.map((tab) => tab.id)).toEqual([id('b')]);
    expect(shell.getState().panes.left.tabs.map((tab) => tab.id)).toEqual([id('a')]);
    expect(canSplit(shell.getState())).toBe(false);
  });

  it('closes the active tab into its right neighbour and then the previous neighbour', () => {
    const shell = store();
    for (const name of ['a', 'b', 'c']) shell.dispatch(actions.openView(file(name)));
    shell.dispatch(actions.activateTab('left', id('b')));
    shell.dispatch(actions.closeTab('left', id('b')));
    expect(activeTab(shell.getState())?.id).toBe(id('c'));
    shell.dispatch(actions.closeTab('left', id('c')));
    expect(activeTab(shell.getState())?.id).toBe(id('a'));
  });

  it('enforces capacity per pane and keeps global tab uniqueness', () => {
    const shell = store();
    for (let index = 0; index < MAX_TABS_PER_PANE; index += 1) shell.dispatch(actions.openView(file(`f${index}`)));
    shell.dispatch(actions.splitMove('left', id('f0')));
    for (let index = 0; index < 9; index += 1) shell.dispatch(actions.openView(file(`r${index}`)));
    expect(paneTabCount(shell.getState(), 'left')).toBe(9);
    expect(paneTabCount(shell.getState(), 'right')).toBe(MAX_TABS_PER_PANE);
    expect(shell.dispatch(actions.openView(file('overflow'))).status).toBe('limit');
  });

  it('closes the last right tab back to left, and close-right-tabs activates the clicked target', () => {
    const shell = store();
    for (const name of ['a', 'b', 'c']) shell.dispatch(actions.openView(file(name)));
    shell.dispatch(actions.splitMove('left', id('a')));
    shell.dispatch(actions.closeTab('right', id('a')));
    expect(shell.getState().split).toBe(false);
    expect(shell.getState().activePane).toBe('left');
    expect(paneTabCount(shell.getState(), 'right')).toBe(0);

    const other = store();
    for (const name of ['a', 'b', 'c']) other.dispatch(actions.openView(file(name)));
    other.dispatch(actions.closeTabsToRight('left', id('a')));
    expect(other.getState().panes.left.tabs.map((tab) => tab.id)).toEqual([id('a')]);
    expect(activeTab(other.getState())?.id).toBe(id('a'));
  });

  it('uses active tab for the split menu and exposes narrow/merge reasons', () => {
    const tabsView = read('shell/tabs-view.js');
    const menu = read('shell/tab-context-menu.js');
    expect(tabsView).toContain('const current = activeTab(state);');
    expect(tabsView).toContain('actions.splitMove(state.activePane, current.id)');
    expect(tabsView).toContain('canCloseSplit');
    expect(menu).toContain('窗口太窄（<900px）');
    expect(menu).toContain('合并后超过 10 个页签');
    expect(canSplitClose(store().getState())).toBe(false);
    expect(visibleTabs(store().getState())).toHaveLength(0);
  });
});
