/** UI-27 纯页签兼容层：运行时由 shell/state 的 ShellState store 接管；保留给旧单测/迁移。 */
export const MAX_TABS_PER_PANE = 10;
export const ARCHITECTURE_ID = 'architecture';
const KIND_PREFIXES = ['conversation:', 'agent:', 'file:'];

export function createTabsState() {
  return {
    panes: {
      left: { id: 'left', tabs: [], activeId: null },
      right: { id: 'right', tabs: [], activeId: null },
    },
    activePane: 'left',
    split: false,
    lastWorkspaceId: null,
  };
}

export function tabKind(id) {
  if (id === ARCHITECTURE_ID) return 'architecture';
  const prefix = KIND_PREFIXES.find((candidate) => id.startsWith(candidate));
  return prefix ? prefix.slice(0, -1) : 'unknown';
}

function tabFromItem(item = {}) {
  let id = typeof item.id === 'string' ? item.id : '';
  if (!id && item.kind === 'architecture') id = ARCHITECTURE_ID;
  if (!id && item.kind === 'conversation' && item.agentId) id = `conversation:${item.agentId}`;
  if (!id && item.kind === 'agent' && item.agentId) id = `agent:${item.agentId}`;
  if (!id && item.kind === 'file' && item.path) id = `file:${item.path}`;
  if (!id) return null;
  const kind = tabKind(id);
  if (kind === 'unknown') return null;
  return {
    id,
    kind,
    title: item.title ?? (kind === 'architecture' ? 'Agent Architecture' : id.slice(id.indexOf(':') + 1)),
    agentId: item.agentId ?? (kind === 'conversation' || kind === 'agent' ? id.slice(id.indexOf(':') + 1) : undefined),
    path: item.path ?? (kind === 'file' ? id.slice(5) : undefined),
  };
}

export function findTab(state, id, paneId = null) {
  for (const pane of Object.values(state.panes)) {
    if (paneId && pane.id !== paneId) continue;
    const index = pane.tabs.findIndex((tab) => tab.id === id);
    if (index >= 0) return { pane, tab: pane.tabs[index], index };
  }
  return null;
}

export function activeTab(state) {
  const pane = state.panes[state.activePane];
  return pane?.tabs.find((tab) => tab.id === pane.activeId) ?? null;
}

export function paneForTab(state, id) {
  return findTab(state, id)?.pane ?? null;
}

export function architectureTab(state) {
  return findTab(state, ARCHITECTURE_ID);
}

export function lastWorkspaceTab(state) {
  const remembered = state.lastWorkspaceId ? findTab(state, state.lastWorkspaceId) : null;
  if (remembered && remembered.tab.kind !== 'architecture') return remembered;
  for (const paneId of ['right', 'left']) {
    const pane = state.panes[paneId];
    if (!pane) continue;
    const tab = [...pane.tabs].reverse().find((candidate) => candidate.kind !== 'architecture');
    if (tab) return { pane, tab, index: pane.tabs.indexOf(tab) };
  }
  return null;
}

export function activateTab(state, paneId, id) {
  const pane = state.panes[paneId];
  if (!pane || !pane.tabs.some((tab) => tab.id === id)) return false;
  state.activePane = paneId;
  pane.activeId = id;
  if (id !== ARCHITECTURE_ID) state.lastWorkspaceId = id;
  return true;
}

export function openTab(state, item) {
  const tab = tabFromItem(item);
  if (!tab) return { status: 'invalid' };
  if (tab.kind === 'architecture') {
    const existing = findTab(state, tab.id);
    if (existing) {
      activateTab(state, existing.pane.id, tab.id);
      return { status: 'focused', pane: existing.pane.id, tab: existing.tab };
    }
  } else {
    const current = findTab(state, tab.id, state.activePane);
    if (current) {
      activateTab(state, current.pane.id, tab.id);
      return { status: 'focused', pane: current.pane.id, tab: current.tab };
    }
  }
  const pane = state.panes[state.activePane] ?? state.panes.left;
  if (pane.tabs.length >= MAX_TABS_PER_PANE) return { status: 'limit', pane: pane.id, tab };
  pane.tabs.push(tab);
  pane.activeId = tab.id;
  if (tab.kind !== 'architecture') state.lastWorkspaceId = tab.id;
  return { status: 'opened', pane: pane.id, tab };
}

export function closeTab(state, paneId, id) {
  const pane = state.panes[paneId];
  if (!pane) return { status: 'missing' };
  const index = pane.tabs.findIndex((tab) => tab.id === id);
  if (index < 0) return { status: 'missing' };
  const [closed] = pane.tabs.splice(index, 1);
  if (pane.activeId === id) {
    const neighbor = pane.tabs[index] ?? pane.tabs[index - 1] ?? null;
    pane.activeId = neighbor?.id ?? null;
    state.activePane = paneId;
    if (neighbor && neighbor.kind !== 'architecture') state.lastWorkspaceId = neighbor.id;
  }
  if (paneId === 'right' && pane.tabs.length === 0) closeRightPane(state);
  return { status: 'closed', pane: paneId, tab: closed };
}

export function closeOtherTabs(state, paneId, keepId) {
  const pane = state.panes[paneId];
  if (!pane) return { status: 'missing' };
  const keep = pane.tabs.find((tab) => tab.id === keepId);
  if (!keep) return { status: 'missing' };
  const removed = pane.tabs.length - 1;
  pane.tabs = [keep];
  pane.activeId = keep.id;
  state.activePane = paneId;
  if (keep.kind !== 'architecture') state.lastWorkspaceId = keep.id;
  return { status: 'closed-others', removed };
}

export function closeTabsToRight(state, paneId, id) {
  const pane = state.panes[paneId];
  if (!pane) return { status: 'missing' };
  const index = pane.tabs.findIndex((tab) => tab.id === id);
  if (index < 0) return { status: 'missing' };
  const removed = pane.tabs.splice(index + 1);
  if (removed.length > 0 && !pane.tabs.some((tab) => tab.id === pane.activeId)) {
    pane.activeId = id;
    state.activePane = paneId;
    if (pane.tabs[index]?.kind !== 'architecture') state.lastWorkspaceId = pane.tabs[index].id;
  }
  if (paneId === 'right' && pane.tabs.length === 0) closeRightPane(state);
  return { status: 'closed-right-tabs', removed: removed.length };
}

export function splitRight(state) {
  if (state.split) return { status: 'already' };
  const right = state.panes.right;
  right.tabs = [];
  right.activeId = null;
  state.split = true;
  state.activePane = 'right';
  return { status: 'split' };
}

export function closeRightPane(state) {
  const right = state.panes.right;
  right.tabs = [];
  right.activeId = null;
  state.split = false;
  state.activePane = 'left';
  return { status: 'closed' };
}

export function isArchitectureActive(state) {
  return activeTab(state)?.kind === 'architecture';
}
