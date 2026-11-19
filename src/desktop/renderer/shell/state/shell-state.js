/** UI-30 ShellState：单一状态树 + 纯 reducer；UI 只 dispatch/渲染。 */
import { MAX_TABS_PER_PANE, PANE_IDS, normalizeTab, tabIdentity } from './tab-id.js';

const emptyPane = (id) => ({ id, tabs: [], activeTabId: null });
const selectionFor = (tab) => ({
  agentId: tab?.kind === 'agent' ? tab.agentId : tab?.kind === 'conversation' ? tab.agentId : null,
  filePath: tab?.kind === 'file' ? tab.path : null,
  architectureWorkspaceId: tab?.kind === 'architecture' ? tab.workspaceId : null,
});
const fallbackWorkspace = (state) => state.agentContext?.workspaceId ?? state.currentWorkspaceId;
const withFileTree = (state) => ({ ...state, fileTree: { workspaceId: fallbackWorkspace(state) } });

export function createShellState({ workspaceId = 'chorus', workspaceName = 'Chorus' } = {}) {
  return {
    activity: 'workspace',
    sidebar: { collapsed: false, tab: 'agent' },
    currentWorkspaceId: workspaceId,
    workspaceList: [{ id: workspaceId, name: workspaceName, current: true }],
    panes: { left: emptyPane('left'), right: emptyPane('right') },
    split: false,
    activePane: 'left',
    selection: { agentId: null, filePath: null, architectureWorkspaceId: null },
    agentContext: null,
    fileTree: { workspaceId },
    contextMenu: null,
    lastWorkspaceTabId: null,
  };
}

function findTab(state, identity) {
  for (const paneId of PANE_IDS) {
    const pane = state.panes[paneId];
    const tab = pane.tabs.find((candidate) => tabIdentity(candidate) === identity);
    if (tab) return { paneId, pane, tab, index: pane.tabs.indexOf(tab) };
  }
  return null;
}

function findAgentTabs(state) {
  return PANE_IDS.flatMap((paneId) => state.panes[paneId].tabs.filter((tab) => tab.kind === 'agent').map((tab) => ({ paneId, tab })));
}

function syncActive(state, tab) {
  const agentContext = tab?.kind === 'agent' ? { agentId: tab.agentId, workspaceId: tab.workspaceId ?? null } : state.agentContext;
  return withFileTree({
    ...state,
    selection: selectionFor(tab),
    agentContext,
    lastWorkspaceTabId: tab && tab.kind !== 'architecture' ? tab.id : state.lastWorkspaceTabId,
  });
}

export function normalizeShellState(state) {
  const panes = {
    left: { ...state.panes.left, tabs: [...state.panes.left.tabs], activeTabId: state.panes.left.activeTabId },
    right: { ...state.panes.right, tabs: [...state.panes.right.tabs], activeTabId: state.panes.right.activeTabId },
  };
  for (const paneId of PANE_IDS) {
    const pane = panes[paneId];
    if (!pane.tabs.some((tab) => tab.id === pane.activeTabId)) pane.activeTabId = pane.tabs[0]?.id ?? null;
  }
  let split = state.split;
  if (!split) { panes.right = emptyPane('right'); }
  if (!panes.left.tabs.length && !panes.right.tabs.length) split = false;
  let activePane = state.activePane;
  if (!split) activePane = 'left';
  else if (!panes[activePane].tabs.length && panes.left.tabs.length + panes.right.tabs.length > 0) activePane = activePane === 'left' ? 'right' : 'left';
  let agentContext = state.agentContext;
  const agents = findAgentTabs({ ...state, panes });
  if (agents.length === 0) agentContext = null;
  else if (agentContext && !agents.some(({ tab }) => tab.agentId === agentContext.agentId)) agentContext = { agentId: agents[0].tab.agentId, workspaceId: agents[0].tab.workspaceId ?? null };
  const next = { ...state, panes, split, activePane, agentContext };
  return withFileTree(next);
}

function result(state, status, detail = {}) {
  return { state, result: { status, ...detail } };
}

function activateState(state, paneId, tabId) {
  const pane = state.panes[paneId];
  const tab = pane?.tabs.find((candidate) => candidate.id === tabId);
  if (!tab) return null;
  const next = { ...state, activePane: paneId, panes: { ...state.panes, [paneId]: { ...pane, activeTabId: tabId } } };
  return { state: normalizeShellState(syncActive(next, tab)), tab, paneId };
}

export function reduceShellState(state, action = {}) {
  switch (action.type) {
    case 'activity/select': {
      const activity = action.activity === 'architecture' ? 'architecture' : 'workspace';
      return result(activity === state.activity ? state : { ...state, activity }, 'applied');
    }
    case 'sidebar/tab': {
      const tab = action.tab === 'files' ? 'files' : 'agent';
      return result(tab === state.sidebar.tab ? state : { ...state, sidebar: { ...state.sidebar, tab } }, 'applied');
    }
    case 'sidebar/toggle':
      return result({ ...state, sidebar: { ...state.sidebar, collapsed: !state.sidebar.collapsed } }, 'applied');
    case 'selection/agent': {
      const selection = { agentId: action.agentId ?? null, filePath: null, architectureWorkspaceId: null };
      return result({ ...state, selection }, 'applied');
    }
    case 'view/open': {
      const tab = normalizeTab(action.view, state.currentWorkspaceId);
      if (!tab) return result(state, 'invalid');
      const existing = findTab(state, tabIdentity(tab));
      if (existing) {
        const activated = activateState(state, existing.paneId, existing.tab.id);
        return result(activated?.state ?? state, 'focused', { pane: existing.paneId, tab: existing.tab });
      }
      const paneId = state.activePane;
      const pane = state.panes[paneId];
      if (!pane || pane.tabs.length >= MAX_TABS_PER_PANE) return result(state, 'limit', { pane: paneId, tab });
      const nextPane = { ...pane, tabs: [...pane.tabs, tab], activeTabId: tab.id };
      const next = { ...state, panes: { ...state.panes, [paneId]: nextPane } };
      return result(normalizeShellState(syncActive(next, tab)), 'opened', { pane: paneId, tab });
    }
    case 'view/activate': {
      const activated = activateState(state, action.paneId, action.tabId);
      return activated ? result(activated.state, 'activated', { pane: activated.paneId, tab: activated.tab }) : result(state, 'missing');
    }
    case 'view/close': {
      const pane = state.panes[action.paneId];
      const index = pane?.tabs.findIndex((tab) => tab.id === action.tabId) ?? -1;
      if (!pane || index < 0) return result(state, 'missing');
      const tabs = pane.tabs.filter((tab) => tab.id !== action.tabId);
      const activeTabId = pane.activeTabId === action.tabId ? (tabs[index] ?? tabs[index - 1] ?? null)?.id ?? null : pane.activeTabId;
      const next = { ...state, panes: { ...state.panes, [action.paneId]: { ...pane, tabs, activeTabId } } };
      if (action.paneId === 'right' && tabs.length === 0) { next.split = false; next.activePane = 'left'; next.panes = { ...next.panes, right: emptyPane('right') }; }
      const normalized = normalizeShellState(next);
      const active = normalized.panes[normalized.activePane]?.tabs.find((tab) => tab.id === normalized.panes[normalized.activePane].activeTabId);
      return result(active ? normalizeShellState(syncActive(normalized, active)) : normalized, 'closed', { pane: action.paneId });
    }
    case 'view/close-others': {
      const pane = state.panes[action.paneId];
      const keep = pane?.tabs.find((tab) => tab.id === action.tabId);
      if (!pane || !keep) return result(state, 'missing');
      const next = { ...state, activePane: action.paneId, panes: { ...state.panes, [action.paneId]: { ...pane, tabs: [keep], activeTabId: keep.id } } };
      return result(normalizeShellState(syncActive(next, keep)), 'closed-others');
    }
    case 'view/close-right-tabs': {
      const pane = state.panes[action.paneId];
      const index = pane?.tabs.findIndex((tab) => tab.id === action.tabId) ?? -1;
      if (!pane || index < 0) return result(state, 'missing');
      const tabs = pane.tabs.slice(0, index + 1);
      const activeTabId = tabs.some((tab) => tab.id === pane.activeTabId) ? pane.activeTabId : action.tabId;
      const next = { ...state, panes: { ...state.panes, [action.paneId]: { ...pane, tabs, activeTabId } } };
      if (action.paneId === 'right' && tabs.length === 0) { next.split = false; next.activePane = 'left'; }
      const normalized = normalizeShellState(next);
      const active = normalized.panes[normalized.activePane]?.tabs.find((tab) => tab.id === normalized.panes[normalized.activePane].activeTabId);
      return result(active ? normalizeShellState(syncActive(normalized, active)) : normalized, 'closed-right-tabs');
    }
    case 'split/move': {
      if (action.narrow) return result(state, 'narrow');
      if (state.split) return result(state, 'already');
      const pane = state.panes[action.paneId];
      const index = pane?.tabs.findIndex((tab) => tab.id === action.tabId) ?? -1;
      if (!pane || index < 0) return result(state, 'missing');
      const moved = pane.tabs[index];
      const tabs = pane.tabs.filter((tab) => tab.id !== moved.id);
      const activeTabId = pane.activeTabId === moved.id ? (tabs[index] ?? tabs[index - 1] ?? null)?.id ?? null : pane.activeTabId;
      const next = {
        ...state,
        split: true,
        activePane: 'right',
        panes: {
          ...state.panes,
          [action.paneId]: { ...pane, tabs, activeTabId },
          right: { ...emptyPane('right'), tabs: [moved], activeTabId: moved.id },
        },
      };
      return result(normalizeShellState(syncActive(next, moved)), 'moved', { pane: 'right', tab: moved });
    }
    case 'split/close': {
      if (!state.split) return result(state, 'no-split');
      const total = state.panes.left.tabs.length + state.panes.right.tabs.length;
      if (total > MAX_TABS_PER_PANE) return result(state, 'limit');
      const tabs = [...state.panes.left.tabs, ...state.panes.right.tabs];
      const activeTabId = state.panes.left.activeTabId ?? state.panes.right.activeTabId ?? tabs[0]?.id ?? null;
      const next = {
        ...state,
        split: false,
        activePane: 'left',
        panes: { left: { ...state.panes.left, tabs, activeTabId }, right: emptyPane('right') },
      };
      const active = tabs.find((tab) => tab.id === activeTabId);
      return result(normalizeShellState(active ? syncActive(next, active) : next), 'closed');
    }
    case 'context-menu/open':
      return result({ ...state, contextMenu: { open: true, ...action.context } }, 'opened');
    case 'context-menu/close':
      return result(state.contextMenu ? { ...state, contextMenu: null } : state, 'closed');
    default:
      return result(state, 'ignored');
  }
}

export { findTab, findAgentTabs };
