/** UI-35 ShellState selectors：region 内派生；不跨 region 判重。 */
import { MAX_TABS_PER_REGION, REGION_IDS, tabIdentity } from './tab-id.js';

export function region(state, regionId = state.activeRegion) {
  return regionId === 'B' ? state.regions.B : state.regions.A;
}

export function regionType(state, regionId = state.activeRegion) {
  return region(state, regionId)?.type ?? null;
}

export function activeRegion(state) {
  return state.activeRegion;
}

export function activeTabFor(state, regionId = state.activeRegion) {
  const target = region(state, regionId);
  return target?.tabs.find((tab) => tab.id === target.activeTabId) ?? null;
}

export function activeTab(state) {
  return activeTabFor(state, state.activeRegion);
}

export function currentWorkspace(state) {
  return state.workspaceList.find((workspace) => workspace.id === state.currentWorkspaceId) ?? { id: state.currentWorkspaceId, name: state.currentWorkspaceId, current: true };
}

export function visibleTabs(state) {
  return REGION_IDS.flatMap((regionId) => {
    const target = region(state, regionId);
    return target ? target.tabs.map((tab) => ({ regionId, tab })) : [];
  });
}

export function regionForTab(state, tabId) {
  return REGION_IDS.find((regionId) => region(state, regionId)?.tabs.some((tab) => tab.id === tabId)) ?? null;
}

export function tabForIdentity(state, regionId, identity) {
  return region(state, regionId)?.tabs.find((tab) => tabIdentity(tab) === identity) ?? null;
}

export function architectureViewFor(state, workspaceId, regionId = state.activeRegion) {
  return region(state, regionId)?.tabs.find((tab) => tab.kind === 'architecture' && tab.workspaceId === workspaceId) ?? null;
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
  for (const regionId of ['B', 'A']) {
    const target = region(state, regionId);
    const tab = target ? [...target.tabs].reverse().find((candidate) => candidate.kind !== 'architecture') : null;
    if (tab) return { regionId, tab };
  }
  return null;
}

export function regionTabCount(state, regionId) {
  return region(state, regionId)?.tabs.length ?? 0;
}

export function canCreateRegion(state, { narrow = false } = {}) {
  return !narrow && !state.regions.B;
}

export function canMergeRegions(state) {
  if (!state.regions.B) return false;
  if (state.regions.A.type !== state.regions.B.type) return true;
  return state.regions.A.tabs.length + state.regions.B.tabs.length <= MAX_TABS_PER_REGION;
}

export { MAX_TABS_PER_REGION, REGION_IDS };
