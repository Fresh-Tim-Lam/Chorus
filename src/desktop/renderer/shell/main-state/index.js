/** UI-40 MainState 公共入口：纯状态/Page/Scene/selector；旧 ShellState 薄适配。 */
import { activeTabOfState } from './main-state.js';
import { createPage, createPageFromTab } from './page.js';
import { fromLegacyTab, pageIdentityOf, toLegacyTab } from './tab-id.js';

export * from './tab-id.js';
export * from './page.js';
export * from './scene.js';
export * from './main-state.js';
export * from './selectors.js';
export * from './trigger/trigger-engine.js';
export * from './lifecycle/lifecycle.js';

const legacyRegion = (id, page, active) => ({
  id,
  type: page?.type ?? null,
  tabs: (page?.tabs ?? []).map(toLegacyTab),
  activeTabId: page?.activeTabId ?? null,
  active,
});

export function mainStateFromLegacy(regions, activeRegion = 'A') {
  const left = regions?.A?.tabs?.length ? regions.A : null;
  const right = regions?.B?.tabs?.length ? regions.B : null;
  if (!left && !right) return { kind: 'empty' };
  const pageFor = (region, status) => {
    const tabs = region.tabs.map(fromLegacyTab).filter(Boolean);
    if (!tabs.length) return null;
    return createPage(region.type ?? tabs[0].type, tabs, region.activeTabId, status);
  };
  const leftPage = left ? pageFor(left, right ? (activeRegion === 'A' ? 'active' : 'background') : 'active') : null;
  const rightPage = right ? pageFor(right, activeRegion === 'B' ? 'active' : 'background') : null;
  if (leftPage && rightPage) {
    return { kind: 'dual', left: leftPage, right: rightPage, activeSide: activeRegion === 'B' ? 'right' : 'left', transition: null };
  }
  return { kind: 'single', page: leftPage ?? rightPage };
}

export function legacyFromMainState(mainState) {
  if (mainState?.kind === 'empty') return { regions: { A: legacyRegion('A', null, false), B: null }, activeRegion: 'A' };
  if (mainState?.kind === 'single') {
    return { regions: { A: legacyRegion('A', mainState.page, true), B: null }, activeRegion: 'A' };
  }
  if (mainState?.kind === 'dual') {
    return {
      regions: {
        A: legacyRegion('A', mainState.left, mainState.activeSide === 'left'),
        B: legacyRegion('B', mainState.right, mainState.activeSide === 'right'),
      },
      activeRegion: mainState.activeSide === 'right' ? 'B' : 'A',
    };
  }
  return { regions: { A: legacyRegion('A', null, false), B: null }, activeRegion: 'A' };
}

export function mainStateIdentity(mainState) {
  const tab = activeTabOfState(mainState);
  return tab ? pageIdentityOf(tab) : '';
}

export function createPageForLegacyTab(tab, status = 'active') {
  const normalized = fromLegacyTab(tab);
  return normalized ? createPageFromTab(normalized, status) : null;
}
