import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { actions, createShellStore, MAX_TABS_PER_REGION, regionTabCount } from '../../src/desktop/renderer/shell/state/index.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');
const store = () => createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus' });
const file = (name: string) => ({ kind: 'file', path: `${name}.txt`, title: `${name}.txt` });
const agent = (id: string) => ({ kind: 'agent', id: `agent:${id}`, agentId: id, title: id });

describe('UI-35 region navigation and close', () => {
  it('keeps each region independent, including duplicate view ids', () => {
    const shell = store();
    shell.dispatch(actions.openView(file('same')));
    const created = shell.dispatch(actions.navigateView('A', file('same')));
    expect(created.status).toBe('opened');
    expect(shell.getState().regions.A.tabs.map((tab) => tab.id)).toEqual(['file:chorus:same.txt']);
    expect(shell.getState().regions.B?.tabs.map((tab) => tab.id)).toEqual(['file:chorus:same.txt']);
    expect(shell.getState().regionCount).toBe(2);
  });

  it('rejects navigation when target region is full without changing activeRegion', () => {
    const shell = store();
    shell.dispatch(actions.openView(agent('source')));
    shell.dispatch(actions.navigateView('A', file('b0')));
    for (let index = 1; index < MAX_TABS_PER_REGION; index += 1) shell.dispatch(actions.openView(file(`b${index}`)));
    expect(regionTabCount(shell.getState(), 'B')).toBe(MAX_TABS_PER_REGION);
    shell.dispatch(actions.activateTab('A', 'agent:source'));
    const result = shell.dispatch(actions.navigateView('A', file('overflow')));
    expect(result.status).toBe('limit');
    expect(shell.getState().activeRegion).toBe('A');
    expect(regionTabCount(shell.getState(), 'B')).toBe(MAX_TABS_PER_REGION);
  });

  it('closes the last B tab and folds B; close-right-tabs only affects that region', () => {
    const shell = store();
    for (const name of ['a', 'b', 'c']) shell.dispatch(actions.openView(file(name)));
    shell.dispatch(actions.navigateView('A', agent('worker')));
    shell.dispatch(actions.closeTab('B', 'agent:worker'));
    expect(shell.getState().regions.B).toBeNull();
    expect(shell.getState().activeRegion).toBe('A');
    shell.dispatch(actions.closeTabsToRight('A', 'file:chorus:a.txt'));
    expect(shell.getState().regions.A.tabs.map((tab) => tab.id)).toEqual(['file:chorus:a.txt']);
    expect(shell.getState().regions.A.activeTabId).toBe('file:chorus:a.txt');
  });

  it('has only close-style tab menu items and no split/move runtime API', () => {
    const tabsView = read('shell/tabs-view.js');
    const menu = read('shell/tab-context-menu.js');
    expect(menu).toContain('关闭其他页签');
    expect(menu).toContain('关闭右侧页签');
    expect(menu).not.toContain('分栏');
    expect(menu).not.toContain('split');
    expect(tabsView).not.toContain('splitMove');
    expect(tabsView).not.toContain('splitClose');
    expect(tabsView).not.toContain('canSplit');
  });
});
