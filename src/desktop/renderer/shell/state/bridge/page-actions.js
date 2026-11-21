/** UI-43 旧 UI ↔ MainState 桥：UI 仍 dispatch 旧 action 名，authoritative 模式下改走 Trigger/Lifecycle。 */
import {
  activateSide,
  advanceLifecycle,
  applyTrigger,
  closeTab as closeMainTab,
  createSceneArchive,
  finishRestore,
  legacyFromMainState,
  mainStateFromLegacy,
  markRestoreStarted,
  normalizePageTab,
  pageIdentityOfPage,
  peekScene,
  savePageScene,
  setScene,
  syncScene,
} from '../../main-state/index.js';

const PAGE_ACTION_TYPES = new Set([
  'page/enable', 'page/trigger', 'page/activate-tab', 'page/close-tab', 'page/close-others',
  'page/close-right-tabs', 'page/focus', 'page/advance', 'page/mark-restore', 'page/finish-restore',
  'page/update-scene', 'page/collapse',
  'view/open', 'view/activate', 'view/close', 'view/close-others', 'view/close-right-tabs',
  'region/navigate', 'region/focus', 'region/merge',
]);

function mainOf(state) {
  return state.mainState ?? mainStateFromLegacy(state.regions, state.activeRegion);
}

function archiveOf(state) {
  return state.sceneArchive ?? createSceneArchive();
}

function shellWith(state, mainState, archive, extra = {}) {
  const legacy = legacyFromMainState(mainState);
  const { activeRegion: legacyActiveRegion, ...rest } = state;
  void legacyActiveRegion;
  return {
    ...rest,
    ...extra,
    mainState,
    mainStateAuthoritative: true,
    regions: legacy.regions,
    sceneArchive: archive,
  };
}

function outcome(state, mainState, archive, status, detail = {}, extra = {}) {
  return { state: shellWith(state, mainState, archive, extra), result: { status, ...detail } };
}

function sideOf(regionId) {
  return regionId === 'B' ? 'right' : 'left';
}

function pageAtSide(mainState, side) {
  if (mainState.kind === 'single') return mainState.page;
  if (mainState.kind === 'dual') return mainState[side];
  return null;
}

function activateForSource(mainState, sourceSide) {
  if (mainState.kind !== 'dual' || !sourceSide || mainState.activeSide === sourceSide) return mainState;
  const activated = activateSide(mainState, sourceSide);
  return activated.status === 'activated' ? activated.state : mainState;
}

function triggerAction(state, payload, options = {}) {
  let mainState = mainOf(state);
  if (payload.sourceSide) mainState = activateForSource(mainState, payload.sourceSide);
  let archive = archiveOf(state);
  const canFitDual = typeof options.canFitDual === 'boolean'
    ? options.canFitDual
    : options.narrow === true ? false : true;
  const result = applyTrigger(mainState, payload, { ...options, archive, canFitDual, identityScoped: state.uiV07 === true, singletonPages: state.singletonPages === true });
  if (result.archive !== undefined) archive = result.archive;
  const detail = { ...result, state: undefined, archive: undefined };
  if (result.state === mainState && archive === state.sceneArchive) return { state, result: { status: result.status, ...detail } };
  return outcome(state, result.state, archive, result.status, detail);
}

function pageScene(state, side) {
  return pageAtSide(mainOf(state), side);
}

function updateActiveTab(state, regionId, tabId) {
  let mainState = mainOf(state);
  const side = sideOf(regionId);
  const page = pageAtSide(mainState, side);
  if (!page || !page.tabs.some((tab) => tab.id === tabId)) return null;
  const nextPage = syncScene({ ...page, activeTabId: tabId });
  if (mainState.kind === 'single') mainState = { kind: 'single', page: nextPage };
  else {
    const other = side === 'left' ? 'right' : 'left';
    mainState = {
      ...mainState,
      [side]: { ...nextPage, status: 'active' },
      [other]: { ...mainState[other], status: 'background' },
      activeSide: side,
    };
  }
  return { mainState, page: nextPage };
}

function closeOne(state, mainState, tabId, side) {
  const page = pageAtSide(mainState, side);
  let archive = archiveOf(state);
  if (page) {
    const existing = peekScene(archive, page.type, pageIdentityOfPage(page));
    const existingTabs = Array.isArray(existing?.tabIds) ? existing.tabIds.length : 0;
    if (page.tabs.length >= existingTabs) {
      const saved = savePageScene(archive, page);
      archive = saved.archive;
    }
  }
  const result = closeMainTab(mainState, tabId, { side });
  return { mainState: result.state, archive, status: result.status };
}

function closeTabs(state, action, mode) {
  let mainState = mainOf(state);
  let archive = archiveOf(state);
  const side = sideOf(action.regionId);
  const page = pageAtSide(mainState, side);
  if (!page) return outcome(state, mainState, archive, 'missing');
  const keepIndex = page.tabs.findIndex((tab) => tab.id === action.tabId);
  if (keepIndex < 0) return outcome(state, mainState, archive, 'missing');
  const remove = page.tabs
    .filter((tab, index) => (mode === 'others' ? index !== keepIndex : index > keepIndex))
    .map((tab) => tab.id);
  if (remove.length === 0) return outcome(state, mainState, archive, 'closed', { removed: 0 });
  for (const tabId of remove) {
    const closed = closeOne(state, mainState, tabId, side);
    mainState = closed.mainState;
    archive = closed.archive;
    if (mainState.kind !== 'dual' && mainState.kind !== 'single') break;
  }
  return outcome(state, mainState, archive, 'closed', { removed: remove.length });
}

function collapseToActive(state, action = {}) {
  let mainState = mainOf(state);
  let archive = archiveOf(state);
  if (mainState.kind !== 'dual') return outcome(state, mainState, archive, 'no-second-region');
  const keepSide = action.keepSide === 'left' || action.keepSide === 'right' ? action.keepSide : mainState.activeSide;
  const dropSide = keepSide === 'left' ? 'right' : 'left';
  const dropped = pageAtSide(mainState, dropSide);
  if (dropped) {
    const saved = savePageScene(archive, dropped);
    archive = saved.archive;
  }
  const kept = { ...pageAtSide(mainState, keepSide), status: 'active' };
  return outcome(state, { kind: 'single', page: kept }, archive, 'collapsed', { kept: keepSide });
}

export function reducePageAction(state, action = {}) {
  if (!PAGE_ACTION_TYPES.has(action.type)) return null;
  if (action.type === 'page/enable') {
    const mainState = mainOf(state);
    return outcome(state, mainState, archiveOf(state), 'enabled');
  }
  if (state.mainStateAuthoritative !== true) return null;
  if (action.type === 'page/trigger') return triggerAction(state, action.payload ?? {}, action.options ?? {});
  if (action.type === 'view/open') {
    return triggerAction(state, { intent: 'sidebar-to-page', targetView: action.view }, action.options ?? {});
  }
  if (action.type === 'region/navigate') {
    const sourceSide = sideOf(action.sourceRegion);
    const mainState = activateForSource(mainOf(state), sourceSide);
    const source = pageAtSide(mainState, sourceSide);
    const targetType = normalizePageTab(action.view)?.type;
    let intent = 'sidebar-to-page';
    if (source?.type === 'architecture' && targetType === 'agent') intent = 'architecture-to-agent';
    else if (source?.type === 'agent' && targetType === 'file') intent = 'agent-to-file';
    else if (source?.type === 'file' && targetType === 'file') intent = 'file-to-file';
    return triggerAction(state, { intent, targetView: action.view, sourceSide }, { canFitDual: action.narrow !== true });
  }
  if (action.type === 'view/activate' || action.type === 'page/activate-tab') {
    const updated = updateActiveTab(state, action.regionId, action.tabId);
    if (!updated) return outcome(state, mainOf(state), archiveOf(state), 'missing');
    return outcome(state, updated.mainState, archiveOf(state), 'activated', { region: action.regionId, tab: updated.page.tabs.find((tab) => tab.id === action.tabId) });
  }
  if (action.type === 'view/close' || action.type === 'page/close-tab') {
    const closed = closeOne(state, mainOf(state), action.tabId, sideOf(action.regionId));
    return outcome(state, closed.mainState, closed.archive, 'closed', { region: action.regionId });
  }
  if (action.type === 'view/close-others' || action.type === 'page/close-others') return closeTabs(state, action, 'others');
  if (action.type === 'view/close-right-tabs' || action.type === 'page/close-right-tabs') return closeTabs(state, action, 'right');
  if (action.type === 'region/focus' || action.type === 'page/focus') {
    const side = sideOf(action.regionId);
    const mainState = mainOf(state);
    if (mainState.kind === 'dual') {
      const focused = activateSide(mainState, side);
      return outcome(state, focused.state, archiveOf(state), 'focused', { region: action.regionId });
    }
    if (mainState.kind === 'single' && action.regionId === 'A') return outcome(state, mainState, archiveOf(state), 'focused');
    return outcome(state, mainState, archiveOf(state), 'missing');
  }
  if (action.type === 'region/merge' || action.type === 'page/collapse') return collapseToActive(state, action);
  if (action.type === 'page/advance') {
    const advanced = advanceLifecycle(mainOf(state), { toPhase: action.toPhase, archive: archiveOf(state), now: action.now });
    const archive = advanced.archive ?? archiveOf(state);
    return outcome(state, advanced.state, archive, advanced.status, { phase: advanced.phase });
  }
  if (action.type === 'page/mark-restore') {
    const marked = markRestoreStarted(mainOf(state), action.side, action.now);
    return outcome(state, marked.state, archiveOf(state), marked.status);
  }
  if (action.type === 'page/finish-restore') {
    const finished = finishRestore(mainOf(state), action.side, { ...action, archive: archiveOf(state) });
    const archive = finished.archive ?? archiveOf(state);
    return outcome(state, finished.state, archive, finished.status, { discarded: finished.discarded, timedOut: finished.timedOut });
  }
  if (action.type === 'page/update-scene') {
    let mainState = mainOf(state);
    const side = action.side ?? (mainState.kind === 'dual' ? mainState.activeSide : null);
    const page = pageAtSide(mainState, side);
    if (!page) return outcome(state, mainState, archiveOf(state), 'missing');
    const nextPage = setScene(page, action.patch ?? {});
    if (mainState.kind === 'single') mainState = { kind: 'single', page: nextPage };
    else if (mainState.kind === 'dual') mainState = { ...mainState, [side]: nextPage };
    return outcome(state, mainState, archiveOf(state), 'scene-updated');
  }
  return null;
}

export { pageScene };
