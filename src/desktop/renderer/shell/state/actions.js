/** UI-30 ShellState actions：视图/侧栏/选择/分屏/右键菜单只通过这里变化。 */
export const actions = {
  activitySelect: (activity) => ({ type: 'activity/select', activity }),
  sidebarTabSelect: (tab) => ({ type: 'sidebar/tab', tab }),
  sidebarToggle: () => ({ type: 'sidebar/toggle' }),
  selectAgent: (agentId) => ({ type: 'selection/agent', agentId }),
  openView: (view) => ({ type: 'view/open', view }),
  activateTab: (paneId, tabId) => ({ type: 'view/activate', paneId, tabId }),
  closeTab: (paneId, tabId) => ({ type: 'view/close', paneId, tabId }),
  closeOtherTabs: (paneId, tabId) => ({ type: 'view/close-others', paneId, tabId }),
  closeTabsToRight: (paneId, tabId) => ({ type: 'view/close-right-tabs', paneId, tabId }),
  splitMove: (paneId, tabId, { narrow = false } = {}) => ({ type: 'split/move', paneId, tabId, narrow }),
  splitClose: () => ({ type: 'split/close' }),
  contextMenuOpen: (context) => ({ type: 'context-menu/open', context }),
  contextMenuClose: () => ({ type: 'context-menu/close' }),
};
