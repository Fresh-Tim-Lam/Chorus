/** UI-52 v0.8：每类 Page 全局唯一；双页必须两个不同类型。纯状态，不碰 DOM/API。 */
import { MAX_TABS_PER_PAGE, pageIdentityOf } from '../tab-id.js';
import { activeTabOf, mergeRestoredPage, pageIdentityOfPage, syncScene, withTab } from '../page.js';
import { savePageScene } from '../scene.js';
import { canFitDual, isTransitioning, otherSide } from '../selectors.js';

const TWO_PAGE_MIN = 900;

function result(state, status, detail = {}) {
  return { state, status, ...detail };
}

function pageEntry(state, type) {
  if (state.kind === 'single' && state.page.type === type) return { side: null, page: state.page };
  if (state.kind === 'dual' && state.left.type === type) return { side: 'left', page: state.left };
  if (state.kind === 'dual' && state.right.type === type) return { side: 'right', page: state.right };
  return null;
}

function focusPage(state, entrySide, page) {
  if (state.kind === 'single') return { kind: 'single', page: { ...page, status: 'active' } };
  const other = otherSide(entrySide);
  return {
    ...state,
    [entrySide]: { ...page, status: 'active' },
    [other]: { ...state[other], status: 'background' },
    activeSide: entrySide,
    transition: null,
  };
}

function canFit(options) {
  if (typeof options.canFitDual === 'boolean') return options.canFitDual;
  return canFitDual(options.mainWidth ?? Infinity, options.minWidth ?? TWO_PAGE_MIN);
}

function saveOldScene(entry, archive) {
  if (!archive) return { archive, saved: false };
  const saved = savePageScene(archive, entry.page);
  return { archive: saved.archive, saved: saved.status === 'saved' || saved.status === 'saved-too-large' };
}

function existingPage(state, entry, target, options) {
  const type = target.tab.type;
  const multiTab = type === 'file' || type === 'decision';
  if (multiTab) {
    const merged = target.restored
      ? mergeRestoredPage(entry.page, target.page, target.tab.id)
      : withTab(entry.page, target.tab, { ...options, identityScoped: false });
    if (merged.status === 'limit') return result(state, 'limit', { archive: target.archive, targetSide: entry.side });
    const page = { ...merged.page, status: 'active' };
    return result(focusPage(state, entry.side, page), merged.status === 'focused' ? 'focused' : 'opened', {
      archive: target.archive,
      tab: merged.tab,
      sourceSide: state.kind === 'dual' ? otherSide(entry.side) : null,
      targetSide: entry.side,
      restored: merged.restored === true || target.restored === true,
    });
  }
  const active = activeTabOf(entry.page);
  const same = active?.id === target.tab.id || pageIdentityOfPage(entry.page) === pageIdentityOf(target.tab);
  if (same) {
    const page = target.restored ? { ...target.page, status: 'active' } : { ...entry.page, status: 'active' };
    return result(focusPage(state, entry.side, page), 'focused', { archive: target.archive, targetSide: entry.side, sourceSide: state.kind === 'dual' ? otherSide(entry.side) : null });
  }
  const saved = saveOldScene(entry, target.archive);
  const page = { ...target.page, status: 'active' };
  return result(focusPage(state, entry.side, page), 'replaced', {
    archive: saved.archive,
    targetSide: entry.side,
    sourceSide: state.kind === 'dual' ? otherSide(entry.side) : null,
    saved: saved.saved,
    restored: target.restored === true,
  });
}

/** 处理一次 singleton trigger；resolveView 由 main-state 注入，避免循环依赖。 */
export function triggerSingleton(state, payload, options, resolveView) {
  const target = resolveView(payload.targetView ?? payload.target, options);
  if (!target.tab || !target.page) return result(state, 'invalid', { archive: target.archive });
  if (isTransitioning(state)) return result(state, 'transitioning', { archive: target.archive });
  const entry = pageEntry(state, target.tab.type);
  if (entry) return existingPage(state, entry, target, options);
  if (state.kind === 'empty') {
    return result({ kind: 'single', page: { ...target.page, status: 'active' } }, 'opened', { archive: target.archive, targetSide: null, sourceSide: null });
  }
  if (state.kind === 'single') {
    if (!canFit(options)) return result(state, 'cannot-fit', { archive: target.archive, reason: 'cannot-fit-dual' });
    return result({
      kind: 'dual',
      left: { ...state.page, status: 'background' },
      right: { ...target.page, status: 'active' },
      activeSide: 'right',
      transition: null,
    }, 'dual', { archive: target.archive, sourceSide: 'left', targetSide: 'right', restored: target.restored === true });
  }
  if (state.kind !== 'dual') return result(state, 'invalid');
  if (isTransitioning(state)) return result(state, 'transitioning', { archive: target.archive });
  const sourceSide = payload.sourceSide ?? state.activeSide;
  if (sourceSide !== 'left' && sourceSide !== 'right') return result(state, 'invalid');
  const targetSide = otherSide(sourceSide);
  const transition = {
    sourceSide,
    targetSide,
    targetType: target.tab.type,
    targetView: target.tab,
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
  }, 'cooling', { archive: target.archive, sourceSide, targetSide, transition });
}

/** 修复历史遗留的双同类型 Page：File 合并 tabs，其他保留 active 页。 */
export function normalizeSingletonMainState(state) {
  if (state?.kind !== 'dual' || !state.left || !state.right || state.left.type !== state.right.type) return state;
  const keepSide = state.activeSide === 'right' ? 'right' : 'left';
  const keep = state[keepSide];
  const drop = state[keepSide === 'left' ? 'right' : 'left'];
  if (keep.type === 'file' || keep.type === 'decision') {
    const tabs = [];
    for (const tab of [...keep.tabs, ...drop.tabs]) if (!tabs.some((item) => item.id === tab.id) && tabs.length < MAX_TABS_PER_PAGE) tabs.push(tab);
    const activeTabId = tabs.some((tab) => tab.id === keep.activeTabId) ? keep.activeTabId : tabs[0]?.id ?? null;
    return { kind: 'single', page: syncScene({ ...keep, tabs, activeTabId, status: 'active' }) };
  }
  return { kind: 'single', page: syncScene({ ...keep, status: 'active' }) };
}
