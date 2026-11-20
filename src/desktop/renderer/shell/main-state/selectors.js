/** UI-40 MainState selectors：只读派生，无状态。 */
export const TWO_PAGE_MIN = 900;

export function activePage(state) {
  if (state?.kind === 'single') return state.page;
  if (state?.kind === 'dual') return state[state.activeSide] ?? state.left ?? state.right;
  return null;
}

export function pageAt(state, side) {
  if (state?.kind === 'dual') return side === 'left' ? state.left : state.right;
  if (state?.kind === 'single' && side === 'left') return state.page;
  return null;
}

export function pages(state) {
  if (state?.kind === 'single') return [state.page];
  if (state?.kind === 'dual') return [state.left, state.right];
  return [];
}

export function activeTab(state) {
  const page = activePage(state);
  return page?.tabs.find((tab) => tab.id === page.activeTabId) ?? null;
}

export function tabsOfPage(state, side) {
  return pageAt(state, side)?.tabs ?? [];
}

export function canFitDual(mainWidth, minWidth = TWO_PAGE_MIN) {
  return typeof mainWidth === 'number' && Number.isFinite(mainWidth) && mainWidth >= minWidth;
}

export function isTransitioning(state) {
  return state?.kind === 'dual' && Boolean(state.transition);
}

export function otherSide(side) {
  return side === 'left' ? 'right' : 'left';
}

export function sideOfPage(state, page) {
  if (!page || state?.kind !== 'dual') return null;
  if (state.left === page) return 'left';
  if (state.right === page) return 'right';
  return null;
}

export function pageIdentity(state, side) {
  const page = pageAt(state, side);
  const active = page?.tabs.find((tab) => tab.id === page.activeTabId) ?? page?.tabs[0];
  if (!active) return '';
  if (active.type === 'agent') return active.agentId;
  if (active.type === 'architecture') return active.workspaceId;
  return `${active.workspaceId}:${active.path}`;
}
