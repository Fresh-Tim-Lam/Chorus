/** UI-42 Page 生命周期与现场恢复：确定性/幂等推进、restoring→active、失败/超时丢 scene。 */
import { advanceTransition } from '../main-state.js';
import { createEmptyScene, pageIdentityOfPage, syncScene } from '../page.js';
import { takeScene } from '../scene.js';
import { isTransitioning } from '../selectors.js';

export const TRANSITION_PHASES = ['cooling', 'saved', 'exiting', 'replaced'];
export const RESTORE_TIMEOUT_MS = 15_000;

const result = (state, status, detail = {}) => ({ state, status, ...detail });

function pageOnSide(state, side) {
  if (state.kind === 'single') return { page: state.page, side: null };
  if (state.kind !== 'dual') return { page: null, side: null };
  const target = side ? (side === 'left' ? 'left' : 'right') : state.activeSide;
  return { page: state[target], side: target };
}

function replacePage(state, side, page) {
  if (state.kind === 'single') return { kind: 'single', page };
  if (state.kind !== 'dual' || !side) return state;
  return { ...state, [side]: page };
}

export function transitionPhase(state) {
  return state?.kind === 'dual' ? state.transition?.phase ?? null : null;
}

function phaseIndex(phase) {
  return TRANSITION_PHASES.indexOf(phase);
}

export function nextTransitionPhase(state) {
  const index = phaseIndex(transitionPhase(state));
  return index >= 0 && index < TRANSITION_PHASES.length - 1 ? TRANSITION_PHASES[index + 1] : null;
}

/**
 * 手动/驱动推进 transition。options.toPhase 指定目标阶段（幂等：已到/超过则 no-op）；
 * 省略时只推进下一阶段。archive 透传给 saved 保存 / replaced 恢复。
 */
export function advanceLifecycle(state, options = {}) {
  if (state?.kind !== 'dual' || !state.transition) return result(state, 'no-transition');
  const current = state.transition.phase;
  const target = options.toPhase ?? nextTransitionPhase(state);
  if (!TRANSITION_PHASES.includes(target) || target === 'cooling') {
    return result(state, 'no-op', { reason: 'invalid-target-phase' });
  }
  if (phaseIndex(target) <= phaseIndex(current)) return result(state, 'no-op', { reason: 'already-at-phase', phase: current });
  let next = state;
  let archive = options.archive;
  let last = null;
  while (next.transition && phaseIndex(next.transition.phase) < phaseIndex(target)) {
    last = advanceTransition(next, { ...options, archive });
    if (last.state === next) break;
    next = last.state;
    if (last.archive !== undefined) archive = last.archive;
  }
  return result(next, 'advanced', { phase: transitionPhase(next), archive, last });
}

/** 标记 restoring 起点；UI 用 now 计算 loading 超时；不写渲染数据。 */
export function markRestoreStarted(state, side, now) {
  const { page } = pageOnSide(state, side);
  if (!page || page.status !== 'restoring') return result(state, 'no-op', { reason: 'not-restoring' });
  return result(replacePage(state, side ?? null, { ...page, restoreStartedAt: now }), 'restoring', { side: side ?? null });
}

export function restoreTimedOut(page, now, timeoutMs = RESTORE_TIMEOUT_MS) {
  if (!page || page.status !== 'restoring' || typeof page.restoreStartedAt !== 'number') return false;
  return typeof now === 'number' && now - page.restoreStartedAt > timeoutMs;
}

function clearPageScene(page) {
  return syncScene({ ...page, status: 'active', scene: createEmptyScene(), restoreStartedAt: undefined, restoreFailed: true });
}

/** 数据 ready 后恢复：restoring→active；失败/超时：清 scene、标记 restoreFailed，不伪造数据。 */
export function finishRestore(state, side, options = {}) {
  const located = pageOnSide(state, side);
  const { page } = located;
  if (!page || page.status !== 'restoring') return result(state, 'no-op', { reason: 'not-restoring' });
  const timedOut = restoreTimedOut(page, options.now, options.timeoutMs);
  const ok = options.ok !== false && !timedOut;
  let archive = options.archive;
  if (!ok && archive) {
    const consumed = takeScene(archive, page.type, pageIdentityOfPage(page));
    archive = consumed.archive;
  }
  const nextPage = ok
    ? { ...page, status: 'active', restoreStartedAt: undefined, restoreFailed: false }
    : clearPageScene(page);
  let nextState;
  if (state.kind === 'single') {
    nextState = { kind: 'single', page: nextPage };
  } else {
    const activeSide = located.side ?? state.activeSide;
    const other = activeSide === 'left' ? 'right' : 'left';
    nextState = {
      ...state,
      [activeSide]: nextPage,
      [other]: { ...state[other], status: 'background' },
      activeSide,
    };
  }
  return result(nextState, ok ? 'restored' : 'restore-failed', {
    side: located.side,
    discarded: !ok,
    timedOut,
    archive,
  });
}

export function failRestore(state, side, options = {}) {
  return finishRestore(state, side, { ...options, ok: false });
}

export function isRestoreFailed(page) {
  return page?.restoreFailed === true && page.status !== 'restoring';
}

export function isRestoring(page) {
  return page?.status === 'restoring';
}

export function isLifecycleBlocked(state) {
  return isTransitioning(state);
}
