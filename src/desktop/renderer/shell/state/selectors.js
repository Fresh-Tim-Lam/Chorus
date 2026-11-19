/** UI-30 ShellState selectors：视图只读这些派生值，不复制状态。 */
import { MAX_TABS_PER_PANE, PANE_IDS, tabIdentity } from './tab-id.js';

export function activeTabInPane(state, paneId) {
  const pane = state.panes[paneId];
  return pane?.tabs.find((tab) => tab.id === pane.activeTabId) ?? null;
}

export function activeTab(state) {
  return activeTabInPane(state, state.activePane);
}

export function activePane(state) {
  return state.panes[state.activePane];
}

export function activePaneId(state) {
  return state.activePane;
}

export function currentWorkspace(state) {
  return state.workspaceList.find((workspace) => workspace.id === state.currentWorkspaceId) ?? { id: state.currentWorkspaceId, name: state.currentWorkspaceId, current: true };
}

export function visibleTabs(state) {
  return PANE_IDS.flatMap((paneId) => state.panes[paneId].tabs.map((tab) => ({ paneId, tab })));
}

export function paneForTab(state, tabId) {
  return PANE_IDS.map((paneId) => state.panes[paneId]).find((pane) => pane.tabs.some((tab) => tab.id === tabId)) ?? null;
}

export function tabForIdentity(state, identity) {
  return visibleTabs(state).find(({ tab }) => tabIdentity(tab) === identity)?.tab ?? null;
}

export function architectureTabFor(state, workspaceId) {
  return visibleTabs(state).find(({ tab }) => tab.kind === 'architecture' && tab.workspaceId === workspaceId)?.tab ?? null;
}

export function agentContext(state) {
  return state.agentContext;
}

export function fileTreeWorkspace(state) {
  return state.agentContext?.workspaceId ?? state.currentWorkspaceId;
}

export function lastWorkspaceTab(state) {
  const remembered = state.lastWorkspaceTabId
    ? visibleTabs(state).find(({ tab }) => tab.id === state.lastWorkspaceTabId && tab.kind !== 'architecture')
    : null;
  if (remembered) return remembered;
  for (const paneId of ['right', 'left']) {
    const pane = state.panes[paneId];
    const tab = [...pane.tabs].reverse().find((candidate) => candidate.kind !== 'architecture');
    if (tab) return { paneId, tab };
  }
  return null;
}

export function paneTabCount(state, paneId) {
  return state.panes[paneId]?.tabs.length ?? 0;
}

export function canSplit(state, { narrow = false } = {}) {
  return !narrow && !state.split && Boolean(activeTab(state));
}

export function canSplitClose(state) {
  return state.split && state.panes.left.tabs.length + state.panes.right.tabs.length <= MAX_TABS_PER_PANE;
}
