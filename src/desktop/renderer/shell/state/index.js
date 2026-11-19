/** UI-30 ShellState 公共入口：store + actions + selectors。 */
export { createShellStore } from './store.js';
export { actions } from './actions.js';
export * from './selectors.js';
export { createShellState, reduceShellState, normalizeShellState } from './shell-state.js';
export { MAX_TABS_PER_PANE, PANE_IDS, agentTabId, architectureTabId, fileTabId, normalizeTab, tabIdentity } from './tab-id.js';
