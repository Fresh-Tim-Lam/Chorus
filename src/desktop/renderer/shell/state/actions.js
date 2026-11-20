/** UI-35 ShellState actions：region A/B 独立 tabs；无 splitMove/移动语义。 */
export const actions = {
  activitySelect: (activity) => ({ type: 'activity/select', activity }),
  sidebarTabSelect: (tab) => ({ type: 'sidebar/tab', tab }),
  sidebarToggle: () => ({ type: 'sidebar/toggle' }),
  selectAgent: (agentId) => ({ type: 'selection/agent', agentId }),
  openView: (view) => ({ type: 'view/open', view }),
  activateTab: (regionId, tabId) => ({ type: 'view/activate', regionId, tabId }),
  closeTab: (regionId, tabId) => ({ type: 'view/close', regionId, tabId }),
  closeOtherTabs: (regionId, tabId) => ({ type: 'view/close-others', regionId, tabId }),
  closeTabsToRight: (regionId, tabId) => ({ type: 'view/close-right-tabs', regionId, tabId }),
  navigateView: (sourceRegion, view, { narrow = false } = {}) => ({ type: 'region/navigate', sourceRegion, view, narrow }),
  focusRegion: (regionId) => ({ type: 'region/focus', regionId }),
  mergeRegions: () => ({ type: 'region/merge' }),
  contextMenuOpen: (context) => ({ type: 'context-menu/open', context }),
  contextMenuClose: () => ({ type: 'context-menu/close' }),
};
