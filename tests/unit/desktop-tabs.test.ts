import { describe, expect, it } from 'vitest';
import {
  activateTab,
  activeTab,
  closeOtherTabs,
  closeRightPane,
  closeTab,
  closeTabsToRight,
  createTabsState,
  lastWorkspaceTab,
  openTab,
  splitRight,
} from '../../src/desktop/renderer/shell/tab-model.js';

const agent = (agentId = 'lead') => ({ kind: 'agent', id: `agent:${agentId}`, agentId, title: `Agent ${agentId}` });
const file = (path = 'README.md') => ({ kind: 'file', id: `file:${path}`, path, title: path });
const architecture = { kind: 'architecture', id: 'architecture', title: 'Agent Architecture' };

describe('UI-27 tab model', () => {
  it('starts with no default tabs and no split', () => {
    const state = createTabsState();
    expect(state.panes.left.tabs).toEqual([]);
    expect(state.panes.right.tabs).toEqual([]);
    expect(state.panes.left.activeId).toBeNull();
    expect(state.split).toBe(false);
    expect(activeTab(state)).toBeNull();
  });

  it('opens and refocuses one tab per item in the active pane', () => {
    const state = createTabsState();
    expect(openTab(state, agent()).status).toBe('opened');
    expect(openTab(state, agent()).status).toBe('focused');
    expect(state.panes.left.tabs).toHaveLength(1);
    expect(activeTab(state)?.id).toBe('agent:lead');
  });

  it('splits an empty right pane and opens new items there', () => {
    const state = createTabsState();
    openTab(state, agent());
    expect(splitRight(state).status).toBe('split');
    expect(state.split).toBe(true);
    expect(state.activePane).toBe('right');
    expect(state.panes.right.tabs).toHaveLength(0);
    openTab(state, file());
    expect(state.panes.right.tabs.map((tab) => tab.id)).toEqual(['file:README.md']);
    expect(state.panes.left.tabs.map((tab) => tab.id)).toEqual(['agent:lead']);
  });

  it('allows the same read-only item in both panes', () => {
    const state = createTabsState();
    openTab(state, agent());
    splitRight(state);
    openTab(state, agent());
    expect(state.panes.left.tabs).toHaveLength(1);
    expect(state.panes.right.tabs).toHaveLength(1);
    expect(state.panes.right.activeId).toBe('agent:lead');
  });

  it('keeps architecture a global singleton across panes', () => {
    const state = createTabsState();
    openTab(state, architecture);
    splitRight(state);
    const result = openTab(state, architecture);
    expect(result.status).toBe('focused');
    expect(state.panes.left.tabs.map((tab) => tab.id)).toEqual(['architecture']);
    expect(state.panes.right.tabs).toHaveLength(0);
    expect(state.activePane).toBe('left');
  });

  it('closes active tab to neighbor and last tab to empty state', () => {
    const state = createTabsState();
    openTab(state, agent('a'));
    openTab(state, file('a.txt'));
    openTab(state, file('b.txt'));
    activateTab(state, 'left', 'file:a.txt');
    expect(closeTab(state, 'left', 'file:a.txt').status).toBe('closed');
    expect(state.panes.left.activeId).toBe('file:b.txt');
    closeTab(state, 'left', 'file:b.txt');
    closeTab(state, 'left', 'agent:a');
    expect(state.panes.left.tabs).toHaveLength(0);
    expect(state.panes.left.activeId).toBeNull();
  });

  it('enforces the per-pane tab limit without evicting', () => {
    const state = createTabsState();
    for (let index = 0; index < 10; index += 1) openTab(state, file(`f-${index}.txt`));
    const result = openTab(state, file('eleventh.txt'));
    expect(result.status).toBe('limit');
    expect(state.panes.left.tabs).toHaveLength(10);
  });

  it('closing the last right tab collapses the right pane', () => {
    const state = createTabsState();
    splitRight(state);
    openTab(state, file());
    closeTab(state, 'right', 'file:README.md');
    expect(state.split).toBe(false);
    expect(state.activePane).toBe('left');
    closeRightPane(state);
    expect(state.split).toBe(false);
  });

  it('remembers the last workspace tab for activity restore', () => {
    const state = createTabsState();
    openTab(state, agent());
    openTab(state, file());
    openTab(state, architecture);
    expect(activeTab(state)?.id).toBe('architecture');
    const last = lastWorkspaceTab(state);
    expect(last?.tab.id).toBe('file:README.md');
    activateTab(state, 'left', 'file:README.md');
    expect(activeTab(state)?.id).toBe('file:README.md');
  });

  it('closes other tabs and tabs to the right for the context menu', () => {
    const state = createTabsState();
    openTab(state, agent('a'));
    openTab(state, file('a.txt'));
    openTab(state, file('b.txt'));
    openTab(state, file('c.txt'));
    expect(closeTabsToRight(state, 'left', 'file:a.txt').removed).toBe(2);
    expect(state.panes.left.tabs.map((tab) => tab.id)).toEqual(['agent:a', 'file:a.txt']);
    expect(closeOtherTabs(state, 'left', 'file:a.txt').removed).toBe(1);
    expect(state.panes.left.tabs.map((tab) => tab.id)).toEqual(['file:a.txt']);
    expect(state.panes.left.activeId).toBe('file:a.txt');
  });
});
