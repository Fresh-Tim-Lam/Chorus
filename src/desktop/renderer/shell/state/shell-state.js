/** UI-124 ShellState：region 是单一类型浏览器；UI-40/43 增加 mainState authoritative 模式。 */
import { MAX_TABS_PER_REGION, REGION_IDS, normalizeTab, tabIdentity } from './tab-id.js';
import { legacyFromMainState, mainStateFromLegacy, normalizeMainState } from '../main-state/index.js';
import { reducePageAction } from './bridge/page-actions.js';
import { activityId, createSidebarState, normalizeSidebar, setSidebarTab } from './sidebar/owner.js';
import { closeContractState, openContractState, reduceActivityState } from './sidebar/transitions.js';
const emptyRegion = (id) => ({ id, type: null, tabs: [], activeTabId: null });
const cloneRegion = (region) => ({ id: region.id, type: region.type ?? region.tabs[0]?.kind ?? null, tabs: [...region.tabs], activeTabId: region.activeTabId });
const selectionFor = (tab) => ({
  agentId: tab?.kind === 'agent' ? tab.agentId : null,
  filePath: tab?.kind === 'file' ? tab.path : null,
  architectureWorkspaceId: tab?.kind === 'architecture' ? tab.workspaceId : null,
});
const fallbackWorkspace = (state) => state.agentContext?.workspaceId ?? state.currentWorkspaceId;
const withFileTree = (state) => ({ ...state, fileTree: { workspaceId: fallbackWorkspace(state) } });

export function createShellState({ workspaceId = 'chorus', workspaceName = 'Chorus', workspaceList = null, uiV07 = false, uiV09 = false, singletonPages = false } = {}) {
  const regions = { A: emptyRegion('A'), B: null };
  return {
    activity: 'workspace',
    sidebar: createSidebarState(),
    currentWorkspaceId: workspaceId,
    workspaceList: workspaceList ?? [{ id: workspaceId, name: workspaceName, current: true }],
    surface: { kind: 'pages', returnTo: null },
    uiV07,
    uiV09,
    singletonPages,
    regions,
    mainState: mainStateFromLegacy(regions, 'A'),
    regionCount: 1,
    activeRegion: 'A',
    selection: { agentId: null, filePath: null, architectureWorkspaceId: null },
    agentContext: null,
    fileTree: { workspaceId },
    contextMenu: null,
    lastWorkspaceTabId: null,
  };
}

function allAgentTabs(regions) {
  return REGION_IDS.flatMap((regionId) => (regions[regionId]?.tabs ?? []).filter((tab) => tab.kind === 'agent').map((tab) => ({ regionId, tab })));
}

export function normalizeShellState(state) {
  const authoritative = state.mainStateAuthoritative === true && Boolean(state.mainState);
  let regions;
  let activeRegion;
  let mainState;
  if (authoritative) {
    mainState = normalizeMainState(state.mainState, { singletonPages: state.singletonPages === true });
    const legacy = legacyFromMainState(mainState);
    regions = { A: cloneRegion(legacy.regions.A), B: legacy.regions.B ? cloneRegion(legacy.regions.B) : null };
    activeRegion = legacy.activeRegion === 'B' && regions.B ? 'B' : 'A';
  } else {
    regions = { A: cloneRegion(state.regions.A ?? emptyRegion('A')), B: state.regions.B ? cloneRegion(state.regions.B) : null };
    if (regions.B && regions.B.tabs.length === 0) regions.B = null;
    for (const regionId of REGION_IDS) {
      const target = regions[regionId];
      if (!target) continue;
      target.type = target.tabs[0]?.kind ?? null;
      if (target.type) target.tabs = target.tabs.filter((tab) => tab.kind === target.type);
      if (!target.tabs.some((tab) => tab.id === target.activeTabId)) target.activeTabId = target.tabs[0]?.id ?? null;
    }
    activeRegion = state.activeRegion === 'B' && regions.B ? 'B' : 'A';
    if (activeRegion === 'A' && regions.A.tabs.length === 0 && regions.B?.tabs.length) activeRegion = 'B';
    mainState = mainStateFromLegacy(regions, activeRegion);
  }
  let agentContext = state.agentContext;
  const agents = allAgentTabs(regions);
  if (state.uiV07 === true) {
    const activeTarget = regions[activeRegion];
    const active = activeTarget?.tabs.find((tab) => tab.id === activeTarget.activeTabId);
    agentContext = active?.kind === 'agent' ? { agentId: active.agentId, workspaceId: active.workspaceId ?? null } : null;
  } else if (agents.length === 0) agentContext = null;
  else if (!agentContext || !agents.some(({ tab }) => tab.agentId === agentContext.agentId)) {
    const preferred = agents.find(({ regionId }) => regionId === activeRegion) ?? agents[0];
    agentContext = { agentId: preferred.tab.agentId, workspaceId: preferred.tab.workspaceId ?? null };
  }
  let selection = state.selection;
  if (authoritative) {
    const activeTab = regions[activeRegion]?.tabs.find((tab) => tab.id === regions[activeRegion].activeTabId);
    if (activeTab) selection = selectionFor(activeTab);
  }
  const surface = state.surface?.kind === 'contract'
    ? { kind: 'contract', returnTo: state.surface.returnTo ?? mainState, contractId: state.surface.contractId ?? 'mainstate-ia-v07' }
    : { kind: 'pages', returnTo: null };
  const effectiveActivity = state.uiV09 === true ? (surface.kind === 'contract' ? 'intent' : activityId(state.activity)) : state.activity;
  const sidebar = state.uiV09 === true ? normalizeSidebar(state.sidebar, effectiveActivity) : state.sidebar;
  const next = { ...state, activity: effectiveActivity, sidebar, regions, mainState, regionCount: regions.B ? 2 : 1, agentContext, selection, surface };
  if (authoritative) delete next.activeRegion;
  else next.activeRegion = activeRegion;
  return withFileTree(next);
}

function result(state, status, detail = {}) {
  return { state, result: { status, ...detail } };
}

function syncActive(state, regionId, tab) {
  const agentContext = tab?.kind === 'agent' ? { agentId: tab.agentId, workspaceId: tab.workspaceId ?? null } : state.agentContext;
  return withFileTree({
    ...state,
    selection: selectionFor(tab),
    agentContext,
    lastWorkspaceTabId: tab && tab.kind !== 'architecture' ? tab.id : state.lastWorkspaceTabId,
    activeRegion: regionId,
  });
}

function activateState(state, regionId, tabId) {
  const target = state.regions[regionId];
  const tab = target?.tabs.find((candidate) => candidate.id === tabId);
  if (!tab) return null;
  const next = { ...state, regions: { ...state.regions, [regionId]: { ...target, activeTabId: tabId } } };
  return { state: normalizeShellState(syncActive(next, regionId, tab)), tab, regionId };
}

function openInRegion(state, regionId, view, { focus = true, status = 'opened' } = {}) {
  const tab = normalizeTab(view, state.currentWorkspaceId);
  if (!tab) return result(state, 'invalid');
  const target = state.regions[regionId];
  if (!target) return result(state, 'missing');
  const sameType = target.type === tab.kind;
  if (sameType) {
    const existing = target.tabs.find((candidate) => tabIdentity(candidate) === tabIdentity(tab));
    if (existing) {
      const activated = activateState(state, regionId, existing.id);
      return result(activated.state, 'focused', { region: regionId, tab: existing });
    }
    if (target.tabs.length >= MAX_TABS_PER_REGION) return result(state, 'limit', { region: regionId, tab });
  }
  const replacedType = target.type && !sameType ? target.type : null;
  const nextTarget = sameType
    ? { ...target, tabs: [...target.tabs, tab], activeTabId: focus ? tab.id : target.activeTabId }
    : { ...emptyRegion(regionId), type: tab.kind, tabs: [tab], activeTabId: focus ? tab.id : null };
  const next = normalizeShellState({ ...state, regions: { ...state.regions, [regionId]: nextTarget }, activeRegion: regionId });
  return result(focus ? syncActive(next, regionId, tab) : next, replacedType ? 'replaced' : status, { region: regionId, tab, replacedType });
}

function closeInRegion(state, regionId, mutate) {
  const target = state.regions[regionId];
  if (!target) return result(state, 'missing');
  const nextTarget = mutate(target);
  let next = { ...state, regions: { ...state.regions, [regionId]: nextTarget } };
  if (regionId === 'B' && nextTarget.tabs.length === 0) next = { ...next, regions: { ...next.regions, B: null }, activeRegion: 'A' };
  const normalized = normalizeShellState(next);
  const active = normalized.regions[normalized.activeRegion]?.tabs.find((tab) => tab.id === normalized.regions[normalized.activeRegion].activeTabId);
  return result(active ? normalizeShellState(syncActive(normalized, normalized.activeRegion, active)) : normalized, 'closed', { region: regionId });
}

function closeSurfaceState(state) {
  if (state.surface?.kind !== 'contract' && state.activity !== 'intent') return state;
  const closed = state.uiV09 === true ? closeContractState(state) : null;
  if (closed) return normalizeShellState(closed);
  return normalizeShellState({
    ...state,
    mainState: state.surface.returnTo ?? state.mainState,
    surface: { kind: 'pages', returnTo: null },
  });
}

export function reduceShellState(state, action = {}) {
  let current = state;
  if (current.surface?.kind === 'contract' && ['page/trigger', 'view/open', 'region/navigate'].includes(action.type)) {
    current = closeSurfaceState(current);
  }
  const pageOutcome = reducePageAction(current, action);
  if (pageOutcome) return { state: pageOutcome.state === current ? current : normalizeShellState(pageOutcome.state), result: pageOutcome.result };
  switch (action.type) {
    case 'surface/open-contract': {
      if (current.surface?.kind === 'contract') return result(current, 'contract-open');
      const opened = current.uiV09 === true ? openContractState(current, action.contractId) : null;
      const next = opened ?? { ...current, surface: { kind: 'contract', returnTo: current.mainState, contractId: action.contractId ?? 'mainstate-ia-v07' } };
      return result(current.uiV09 === true ? normalizeShellState(next) : next, 'opened');
    }
    case 'surface/close-contract':
      return result(closeSurfaceState(current), current.surface?.kind === 'contract' || current.activity === 'intent' ? 'closed' : 'pages');
    case 'workspace/select': {
      const workspaceId = typeof action.workspaceId === 'string' ? action.workspaceId : '';
      if (!state.workspaceList.some((workspace) => workspace.id === workspaceId)) return result(state, 'missing');
      const agentWorkspaceId = state.agentContext?.workspaceId;
      if (agentWorkspaceId && agentWorkspaceId !== workspaceId) return result(state, 'conflict', { workspaceId, agentWorkspaceId });
      return result(normalizeShellState({ ...state, currentWorkspaceId: workspaceId }), 'selected', { workspaceId });
    }
    case 'activity/select': {
      const v09 = reduceActivityState(current, action);
      if (v09) return result(normalizeShellState(v09.state), v09.status);
      const activity = ['architecture', 'data', 'model'].includes(action.activity) ? action.activity : 'workspace';
      return result(activity === state.activity ? state : { ...state, activity }, 'applied');
    }
    case 'sidebar/tab': {
      const tab = ['files', 'tasks'].includes(action.tab) ? action.tab : 'agent';
      if (state.uiV09 === true) return result({ ...state, sidebar: normalizeSidebar(setSidebarTab(state.sidebar, tab), state.activity) }, 'applied');
      return result(tab === state.sidebar.tab ? state : { ...state, sidebar: { ...state.sidebar, tab } }, 'applied');
    }
    case 'sidebar/toggle':
      return result({ ...state, sidebar: { ...state.sidebar, collapsed: !state.sidebar.collapsed } }, 'applied');
    case 'selection/agent': {
      const selection = { agentId: action.agentId ?? null, filePath: null, architectureWorkspaceId: null };
      return result({ ...state, selection }, 'applied');
    }
    case 'view/open':
      return openInRegion(state, state.activeRegion, action.view);
    case 'view/activate': {
      const activated = activateState(state, action.regionId, action.tabId);
      return activated ? result(activated.state, 'activated', { region: activated.regionId, tab: activated.tab }) : result(state, 'missing');
    }
    case 'view/close': {
      const target = state.regions[action.regionId];
      const index = target?.tabs.findIndex((tab) => tab.id === action.tabId) ?? -1;
      if (!target || index < 0) return result(state, 'missing');
      return closeInRegion(state, action.regionId, (current) => {
        const tabs = current.tabs.filter((tab) => tab.id !== action.tabId);
        const activeTabId = current.activeTabId === action.tabId ? (tabs[index] ?? tabs[index - 1] ?? null)?.id ?? null : current.activeTabId;
        return { ...current, tabs, activeTabId };
      });
    }
    case 'view/close-others': {
      const target = state.regions[action.regionId];
      const keep = target?.tabs.find((tab) => tab.id === action.tabId);
      if (!target || !keep) return result(state, 'missing');
      return closeInRegion(state, action.regionId, (current) => ({ ...current, tabs: [keep], activeTabId: keep.id }));
    }
    case 'view/close-right-tabs': {
      const target = state.regions[action.regionId];
      const index = target?.tabs.findIndex((tab) => tab.id === action.tabId) ?? -1;
      if (!target || index < 0) return result(state, 'missing');
      return closeInRegion(state, action.regionId, (current) => ({ ...current, tabs: current.tabs.slice(0, index + 1), activeTabId: action.tabId }));
    }
    case 'region/navigate': {
      const view = normalizeTab(action.view, state.currentWorkspaceId);
      if (!view) return result(state, 'invalid');
      const sourceRegion = action.sourceRegion === 'B' && state.regions.B ? 'B' : 'A';
      if (!state.regions.B) {
        if (action.narrow) {
          const degraded = openInRegion(state, sourceRegion, view, { status: 'degraded' });
          if (degraded.result.status === 'limit') return degraded;
          return result(degraded.state, 'degraded', { sourceRegion, targetRegion: sourceRegion, replacedType: degraded.result.replacedType });
        }
        const target = { ...emptyRegion('B'), type: view.kind, tabs: [view], activeTabId: view.id };
        const next = normalizeShellState({ ...state, regions: { ...state.regions, B: target }, activeRegion: 'B' });
        return result(syncActive(next, 'B', view), 'opened', { sourceRegion, targetRegion: 'B', tab: view });
      }
      const targetRegion = sourceRegion === 'A' ? 'B' : 'A';
      const opened = openInRegion(state, targetRegion, view);
      return { ...opened, result: { ...opened.result, sourceRegion, targetRegion } };
    }
    case 'region/focus': {
      if (action.regionId === 'B' && !state.regions.B) return result(state, 'missing');
      const activeRegion = action.regionId === 'B' ? 'B' : 'A';
      return result(activeRegion === state.activeRegion ? state : { ...state, activeRegion }, 'focused');
    }
    case 'region/merge': {
      if (!state.regions.B) return result(state, 'no-second-region');
      const sameType = state.regions.A.type === state.regions.B.type;
      if (sameType) {
        const total = state.regions.A.tabs.length + state.regions.B.tabs.length;
        if (total > MAX_TABS_PER_REGION) return result(state, 'limit');
        const tabs = [...state.regions.A.tabs, ...state.regions.B.tabs];
        const activeTabId = state.regions.B.activeTabId ?? state.regions.A.activeTabId ?? tabs[0]?.id ?? null;
        const next = normalizeShellState({
          ...state,
          regions: { A: { ...state.regions.A, tabs, activeTabId }, B: null },
          activeRegion: 'A',
        });
        const active = next.regions.A.tabs.find((tab) => tab.id === activeTabId);
        return result(active ? normalizeShellState(syncActive(next, 'A', active)) : next, 'merged', { region: 'A' });
      }
      const keepB = state.activeRegion === 'B';
      const kept = keepB ? state.regions.B : state.regions.A;
      const next = normalizeShellState({
        ...state,
        regions: {
          A: keepB ? { ...emptyRegion('A'), type: kept.type, tabs: [...kept.tabs], activeTabId: kept.activeTabId } : state.regions.A,
          B: null,
        },
        activeRegion: 'A',
      });
      const active = next.regions.A.tabs.find((tab) => tab.id === next.regions.A.activeTabId);
      return result(active ? normalizeShellState(syncActive(next, 'A', active)) : next, 'replaced', { region: 'A', kept: keepB ? 'B' : 'A' });
    }
    case 'context-menu/open':
      return result({ ...state, contextMenu: { open: true, ...action.context } }, 'opened');
    case 'context-menu/close':
      return result(state.contextMenu ? { ...state, contextMenu: null } : state, 'closed');
    default:
      return result(state, 'ignored');
  }
}

export { allAgentTabs };
