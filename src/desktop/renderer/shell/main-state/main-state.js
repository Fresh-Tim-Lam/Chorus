/** UI-40 MainState 核心：Empty | Single(Page) | Dual(left,right,activeSide)。 */
import {
  normalizePageTab,
  pageIdentityOf,
  PAGE_TYPES,
} from './tab-id.js';
import {
  activeTabOf,
  createPage,
  createPageFromTab,
  mergeRestoredPage,
  normalizeScrollByTab,
  pageAcceptsTab,
  pageIdentityOfPage,
  sceneFromPage,
  setScene,
  syncScene,
  tabsFromScene,
  withTab,
  withoutTab,
} from './page.js';
import { savePageScene, sceneKeyFor, takeScene, takeSceneForTab } from './scene.js';
import { canFitDual, isTransitioning, otherSide } from './selectors.js';
import { normalizeSingletonMainState, triggerSingleton } from './singleton/singleton.js';
export const TWO_PAGE_MIN = 900;
export { MAX_TABS_PER_PAGE } from './tab-id.js';
export function emptyMainState() {
  return { kind: 'empty' };
}
/** 兼容命名：统一入口工厂/动作别名，语义与 openPage/closeTab 相同。 */
export const createMainState = emptyMainState;
function result(state, status, detail = {}) {
  return { state, status, ...detail };
}

function defaultCanFit(options) {
  if (typeof options.canFitDual === 'boolean') return options.canFitDual;
  return canFitDual(options.mainWidth ?? Infinity, options.minWidth ?? TWO_PAGE_MIN);
}

function pageFromView(view, options, status = 'active') {
  const tab = normalizePageTab(view, options.currentWorkspaceId);
  if (!tab) return { tab: null, page: null, archive: options.archive };
  let archive = options.archive;
  if (archive) {
    let consumed = takeSceneForTab(archive, tab.type, tab.id);
    archive = consumed.archive;
    if (!consumed.scene) {
      consumed = takeScene(archive, tab.type, pageIdentityOf(tab));
      archive = consumed.archive;
    }
    if (consumed.scene) {
      const tabs = tabsFromScene(consumed.scene, tab, options);
      const page = createPage(tab.type, tabs, consumed.scene.activeTabId, 'restoring');
      if (page) {
        page.scene = { ...consumed.scene, pageType: tab.type, identity: pageIdentityOfPage(page), tabIds: page.tabs.map((item) => item.id) };
        return { tab, page: syncScene(page), archive, restored: true };
      }
    }
  }
  const page = createPageFromTab(tab, status);
  return { tab, page, archive, restored: false };
}

function withRestoration(detail, restored) { return restored ? { ...detail, restored: true } : detail; }

export function openPage(state, view, options = {}) {
  if (options.singletonPages) return triggerSingleton(state, { targetView: view }, options, pageFromView);
  const target = pageFromView(view, options);
  if (!target.page) return result(state, 'invalid', { archive: target.archive });
  if (state.kind === 'empty') {
    return result({ kind: 'single', page: target.page }, 'opened', withRestoration({ page: target.page, archive: target.archive }, target.restored));
  }
  if (state.kind === 'single') {
    if (target.page.type === state.page.type && pageAcceptsTab(state.page, target.tab, options)) {
      const merged = target.restored ? mergeRestoredPage(state.page, target.page, target.tab.id) : withTab(state.page, target.tab, options);
      return result(merged.status === 'limit' ? state : { kind: 'single', page: merged.page }, merged.status, withRestoration({ tab: merged.tab, archive: target.archive }, merged.restored));
    }
    if (target.page.type === state.page.type && options.identityScoped) {
      if (!defaultCanFit(options)) return result(state, 'cannot-fit', { archive: target.archive });
      return result({ kind: 'dual', left: { ...state.page, status: 'background' }, right: target.page, activeSide: 'right', transition: null }, 'dual', withRestoration({ sourceSide: 'left', targetSide: 'right', archive: target.archive }, target.restored));
    }
    if (!defaultCanFit(options)) return result(state, 'cannot-fit', { archive: target.archive });
    const sourcePage = { ...state.page, status: 'background' };
    return result({
      kind: 'dual',
      left: sourcePage,
      right: target.page,
      activeSide: 'right',
      transition: null,
    }, 'dual', withRestoration({ sourceSide: 'left', targetSide: 'right', archive: target.archive }, target.restored));
  }
  if (state.kind === 'dual') {
    if (isTransitioning(state)) return result(state, 'transitioning', { archive: target.archive });
    return trigger(state, { targetType: target.page.type, targetView: view, sourceSide: state.activeSide }, options);
  }
  return result(state, 'invalid');
}

export function trigger(state, payload = {}, options = {}) {
  if (options.singletonPages) return triggerSingleton(state, payload, options, pageFromView);
  const targetView = payload.targetView ?? payload.target;
  const target = pageFromView(targetView, options);
  if (!target.tab) return result(state, 'invalid', { archive: target.archive });
  const targetType = target.tab.type;
  if (state.kind === 'empty') {
    return result({ kind: 'single', page: target.page }, 'opened', withRestoration({ targetSide: null, page: target.page, archive: target.archive }, target.restored));
  }
  if (state.kind === 'single') {
    if (state.page.type === targetType && pageAcceptsTab(state.page, target.tab, options)) {
      const merged = target.restored ? mergeRestoredPage(state.page, target.page, target.tab.id) : withTab(state.page, target.tab, options);
      return result(merged.status === 'limit' ? state : { kind: 'single', page: merged.page }, merged.status, withRestoration({ tab: merged.tab, archive: target.archive }, merged.restored));
    }
    if (state.page.type === targetType && options.identityScoped) {
      if (!defaultCanFit(options)) return result(state, 'cannot-fit', { reason: 'cannot-fit-dual', archive: target.archive });
      return result({ kind: 'dual', left: { ...state.page, status: 'background' }, right: target.page, activeSide: 'right', transition: null }, 'dual', withRestoration({ sourceSide: 'left', targetSide: 'right', archive: target.archive }, target.restored));
    }
    if (!defaultCanFit(options)) return result(state, 'cannot-fit', { reason: 'cannot-fit-dual', archive: target.archive });
    return result({
      kind: 'dual',
      left: { ...state.page, status: 'background' },
      right: target.page,
      activeSide: 'right',
      transition: null,
    }, 'dual', withRestoration({ sourceSide: 'left', targetSide: 'right', archive: target.archive }, target.restored));
  }
  if (state.kind !== 'dual') return result(state, 'invalid');
  if (isTransitioning(state)) return result(state, 'transitioning', { archive: target.archive });
  const sourceSide = payload.sourceSide ?? state.activeSide;
  if (!['left', 'right'].includes(sourceSide)) return result(state, 'invalid');
  const targetSide = otherSide(sourceSide);
  const sourcePage = state[sourceSide];
  const targetPage = state[targetSide];
  if (targetPage.type === targetType && pageAcceptsTab(targetPage, target.tab, options)) {
    const merged = target.restored ? mergeRestoredPage(targetPage, target.page, target.tab.id) : withTab(targetPage, target.tab, options);
    if (merged.status === 'limit') return result(state, 'limit', { targetSide });
    const activeTarget = { ...merged.page, status: 'active' };
    return result({
      ...state,
      [targetSide]: activeTarget,
      [sourceSide]: { ...sourcePage, status: 'background' },
      activeSide: targetSide,
    }, merged.status === 'relocated' ? 'relocated' : merged.status === 'focused' ? 'focused' : 'opened', withRestoration({ tab: merged.tab, targetSide, sourceSide, archive: target.archive }, merged.restored));
  }
  return beginTransition(state, { sourceSide, targetSide, targetType, targetView: target.tab, targetPage: target.page, archive: target.archive });
}

export function beginTransition(state, { sourceSide, targetSide, targetType, targetView, targetPage, archive } = {}, options = {}) {
  if (state.kind !== 'dual' || isTransitioning(state)) return result(state, 'transitioning');
  if (!['left', 'right'].includes(sourceSide) || !['left', 'right'].includes(targetSide) || sourceSide === targetSide) {
    return result(state, 'invalid');
  }
  if (!PAGE_TYPES.includes(targetType) || !targetView) return result(state, 'invalid');
  const transition = {
    sourceSide,
    targetSide,
    targetType,
    targetView,
    phase: 'cooling',
    startedAt: options.now ?? 0,
    savedSceneKey: null,
    reducedMotion: options.reducedMotion === true,
  };
  return result({
    ...state,
    [targetSide]: { ...state[targetSide], status: 'cooling' },
    [sourceSide]: { ...state[sourceSide], status: 'active' },
    activeSide: sourceSide,
    transition,
  }, 'cooling', { sourceSide, targetSide, transition, archive });
}

export function advanceTransition(state, options = {}) {
  if (state.kind !== 'dual' || !state.transition) return result(state, 'no-transition');
  const transition = state.transition;
  const targetPage = state[transition.targetSide];
  if (transition.phase === 'cooling') {
    const scene = sceneFromPage(targetPage);
    let archive = options.archive;
    let status = 'saved';
    if (archive) {
      const saved = savePageScene(archive, targetPage);
      archive = saved.archive;
      status = saved.status;
    }
    const savedSceneKey = sceneKeyFor(scene);
    return result({
      ...state,
      [transition.targetSide]: { ...targetPage, status: 'saved' },
      transition: { ...transition, phase: 'saved', savedSceneKey },
    }, status === 'too-large' ? 'saved-too-large' : 'saved', { archive, savedSceneKey });
  }
  if (transition.phase === 'saved') {
    return result({
      ...state,
      [transition.targetSide]: { ...targetPage, status: 'exiting' },
      transition: { ...transition, phase: 'exiting' },
    }, 'exiting', { archive: options.archive });
  }
  if (transition.phase === 'exiting') {
    const restored = pageFromView(transition.targetView, options);
    if (!restored.page) return result(state, 'invalid');
    const newTarget = { ...restored.page, type: transition.targetType, status: restored.restored ? 'restoring' : 'active' };
    return result({
      ...state,
      [transition.targetSide]: newTarget,
      [transition.sourceSide]: { ...state[transition.sourceSide], status: 'background' },
      activeSide: transition.targetSide,
      transition: null,
    }, 'replaced', { targetSide: transition.targetSide, sourceSide: transition.sourceSide, archive: restored.archive, restored: restored.restored });
  }
  return result(state, 'invalid');
}

export function setTransition(state, transition) {
  if (state.kind !== 'dual' || isTransitioning(state) || !transition) return result(state, 'transitioning');
  return result({ ...state, transition }, 'transition-set');
}

/** 明确的状态机 no-op 入口：渲染/数据刷新可调用，但永远不改变页面。 */
export function transition(state) {
  return result(state, isTransitioning(state) ? 'transitioning' : 'no-op');
}

export function closeTab(state, tabId, options = {}) {
  if (isTransitioning(state)) return result(state, 'transitioning');
  if (state.kind === 'single') {
    const page = withoutTab(state.page, tabId);
    return result(page ? { kind: 'single', page } : emptyMainState(), page ? 'closed' : 'empty', { tabId });
  }
  if (state.kind !== 'dual') return result(state, 'missing');
  const side = options.side ?? (state.left.tabs.some((tab) => tab.id === tabId) ? 'left' : 'right');
  const page = withoutTab(state[side], tabId);
  if (page) return result({ ...state, [side]: page }, 'closed', { side, tabId });
  const remaining = side === 'left' ? state.right : state.left;
  return result({ kind: 'single', page: { ...remaining, status: 'active' } }, 'single', { side, tabId });
}

export function closePage(state, side, options = {}) {
  if (isTransitioning(state)) return result(state, 'transitioning');
  if (state.kind === 'single') return result(emptyMainState(), 'empty');
  if (state.kind !== 'dual') return result(state, 'missing');
  const closedSide = side ?? state.activeSide;
  if (!['left', 'right'].includes(closedSide)) return result(state, 'invalid');
  const remaining = closedSide === 'left' ? state.right : state.left;
  return result({ kind: 'single', page: { ...remaining, status: 'active' } }, 'single', { side: closedSide, archive: options.archive });
}

export function activateSide(state, side) {
  if (state.kind !== 'dual') return result(state, state.kind === 'single' ? 'activated' : 'missing');
  if (isTransitioning(state)) return result(state, 'transitioning');
  if (!['left', 'right'].includes(side)) return result(state, 'invalid');
  if (state.activeSide === side) return result(state, 'activated');
  return result({
    ...state,
    activeSide: side,
    [side]: { ...state[side], status: 'active' },
    [otherSide(side)]: { ...state[otherSide(side)], status: 'background' },
  }, 'activated', { side });
}

export function updatePageScene(state, side, patch = {}) {
  if (state.kind === 'single') {
    return result({ kind: 'single', page: setScene(state.page, patch) }, 'scene-updated', { side: null });
  }
  if (state.kind !== 'dual' || !state[side]) return result(state, 'missing');
  return result({ ...state, [side]: setScene(state[side], patch) }, 'scene-updated', { side });
}

export function pageCount(state) {
  if (state.kind === 'single') return 1;
  if (state.kind === 'dual') return 2;
  return 0;
}

export const open = openPage;
export const close = closeTab;
export const activate = activateSide;

export function activePageOf(state) {
  if (state.kind === 'single') return state.page;
  if (state.kind === 'dual') return state[state.activeSide];
  return null;
}

export function activeTabOfState(state) {
  return activeTabOf(activePageOf(state));
}

export function normalizeMainState(state, options = {}) {
  if (options.singletonPages) state = normalizeSingletonMainState(state);
  if (!state || typeof state !== 'object') return emptyMainState();
  if (state.kind === 'single' && state.page) return { kind: 'single', page: syncScene(state.page) };
  if (state.kind === 'dual' && state.left && state.right) {
    const activeSide = state.activeSide === 'right' ? 'right' : 'left';
    return { ...state, activeSide, left: syncScene(state.left), right: syncScene(state.right) };
  }
  return emptyMainState();
}
