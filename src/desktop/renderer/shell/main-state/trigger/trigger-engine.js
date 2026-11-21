/** UI-41 Trigger Engine：有向触发图 + 结果映射；Activity 永不触发页面。 */
import { activePage, isTransitioning, otherSide } from '../selectors.js';
import { normalizePageTab, PAGE_TYPES } from '../tab-id.js';
import { trigger } from '../main-state.js';
import { savePageScene, peekSceneForTab } from '../scene.js';
export const TRIGGER_INTENTS = Object.freeze({
  'architecture-to-agent': { sourceType: 'architecture', targetType: 'agent' },
  'agent-to-file': { sourceType: 'agent', targetType: 'file' },
  'decision-to-file': { sourceType: 'decision', targetType: 'file' },
  'file-to-file': { sourceType: 'file', targetType: 'file' },
  'sidebar-to-page': { sourceType: null, targetType: null },
});
const ALIASES = {
  architecture: 'architecture-to-agent',
  'architecture-node': 'architecture-to-agent',
  'architecture->agent': 'architecture-to-agent',
  'architecture→agent': 'architecture-to-agent',
  'agent-file': 'agent-to-file',
  'file-file': 'file-to-file',
  'file->file': 'file-to-file',
  'file→file': 'file-to-file',
  'agent->file': 'agent-to-file',
  'agent→file': 'agent-to-file',
  sidebar: 'sidebar-to-page',
  'sidebar->page': 'sidebar-to-page',
  'sidebar→page': 'sidebar-to-page',
  activity: 'activity',
};

export function normalizeIntent(intent) {
  if (typeof intent !== 'string') return null;
  const normalized = ALIASES[intent] ?? intent;
  if (normalized === 'activity' || TRIGGER_INTENTS[normalized]) return normalized;
  return null;
}

export function createTriggerIntent(intent, targetView, extra = {}) {
  return { intent, targetView, ...extra };
}

function result(state, status, detail = {}) {
  return { state, status, ...detail };
}

function noop(state, intent, reason = 'no-op') {
  return result(state, 'no-op', { intent, reason });
}

/** 同类型目标已存在时通常只加 tab；只有目标 tab 尚未打开且 archive 有整页现场才进入恢复。 */
function archiveForSameType(archive, target, page) {
  if (!archive || !page || page.tabs.some((tab) => tab.id === target.id)) return undefined;
  return peekSceneForTab(archive, target.type, target.id) ? archive : undefined;
}

function mapMainResult(mainResult, intent, extra = {}) {
  const base = { ...extra, intent };
  switch (mainResult.status) {
    case 'opened':
    case 'focused':
      return result(mainResult.state, mainResult.status, base);
    case 'dual':
      return result(mainResult.state, 'created-other', { ...base, restored: mainResult.restored === true });
    case 'cooling':
      return result(mainResult.state, 'replaced', base);
    case 'cannot-fit':
      return result(mainResult.state, 'narrow', { ...base, reason: 'cannot-fit-dual' });
    case 'replaced':
      return result(mainResult.state, 'replaced', base);
    case 'limit':
      return result(mainResult.state, 'blocked', { ...base, reason: 'limit' });
    case 'transitioning':
      return result(mainResult.state, 'blocked', { ...base, reason: 'transition' });
    default:
      return noop(mainResult.state, intent, mainResult.status ?? 'no-op');
  }
}

function sourcePageOf(state) {
  const page = activePage(state);
  return page;
}

function validateDirection(state, intent) {
  const graph = TRIGGER_INTENTS[intent];
  if (!graph) return { ok: false, reason: 'unknown-intent' };
  const source = sourcePageOf(state);
  if (graph.sourceType && (!source || source.type !== graph.sourceType)) {
    return { ok: false, reason: 'source-type-mismatch' };
  }
  return { ok: true, graph, source };
}

/**
 * 应用一次有向触发。
 * payload {intent, targetView, sourceSide?, reason?}; options {archive, canFitDual, mainWidth, currentWorkspaceId}
 * 返回 {state,status,intent,archive?,sourceSide?,targetSide?,restored?}。
 * status: opened|focused|created-other|replaced|blocked|narrow|no-op
 */
export function applyTrigger(state, payload, options = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return noop(state, null, 'invalid-payload');
  const intent = normalizeIntent(payload.intent);
  if (!intent) return noop(state, payload.intent ?? null, 'unknown-intent');
  if (intent === 'activity') return result(state, 'no-op', { intent, sidebarOnly: true, reason: 'activity-not-page-trigger' });
  const graph = TRIGGER_INTENTS[intent];
  const target = normalizePageTab(payload.targetView ?? payload.view, options.currentWorkspaceId);
  if (!target) return noop(state, intent, 'invalid-target');
  if (graph.targetType && target.type !== graph.targetType) return noop(state, intent, 'target-type-mismatch');
  const direction = validateDirection(state, intent);
  if (!direction.ok) return noop(state, intent, direction.reason);
  const sourceSide = state.kind === 'dual' ? state.activeSide : null;
  if (payload.sourceSide && state.kind === 'dual' && payload.sourceSide !== state.activeSide) {
    return noop(state, intent, 'source-not-active');
  }
  let archive = options.archive;
  const branchOptions = { ...options, archive };
  if (state.kind === 'empty') {
    if (graph.sourceType) return noop(state, intent, 'no-source-page');
    const main = trigger(state, { targetView: target }, branchOptions);
    return mapMainResult(main, intent, { archive: main.archive, targetSide: null, sourceSide: null });
  }
  if (state.kind === 'single') {
    if (state.page.type === target.type) {
      const restoreArchive = archiveForSameType(archive, target, state.page);
      const main = trigger(state, { targetView: target }, { ...options, archive: options.singletonPages ? archive : restoreArchive });
      return mapMainResult(main, intent, { archive: main.archive ?? archive, sourceSide: null, targetSide: null });
    }
    const main = trigger(state, { targetView: target }, branchOptions);
    return mapMainResult(main, intent, {
      archive: main.archive,
      sourceSide: null,
      targetSide: 'right',
      restored: main.restored === true,
    });
  }
  if (state.kind !== 'dual') return noop(state, intent, 'unsupported-state');
  if (isTransitioning(state)) return result(state, 'blocked', { intent, reason: 'transition', sourceSide, targetSide: otherSide(sourceSide) });
  const targetSide = otherSide(sourceSide);
  const targetPage = state[targetSide];
  if (targetPage.type === target.type) {
    const restoreArchive = archiveForSameType(archive, target, targetPage);
    const main = trigger(state, { targetView: target }, { ...options, archive: options.singletonPages ? archive : restoreArchive });
    return mapMainResult(main, intent, { archive: main.archive ?? archive, sourceSide, targetSide });
  }
  if (archive && !options.singletonPages) {
    const saved = savePageScene(archive, targetPage);
    archive = saved.archive;
    return mapReplace(trigger(state, { targetView: target }, { ...options, archive: undefined }), intent, archive, sourceSide, targetSide, saved.status);
  }
  return mapReplace(trigger(state, { targetView: target, sourceSide }, { ...options, archive: options.singletonPages ? archive : undefined }), intent, archive, sourceSide, targetSide, null);
}

function mapReplace(main, intent, archive, sourceSide, targetSide, savedStatus) {
  const mapped = mapMainResult(main, intent, { archive, sourceSide, targetSide });
  if (mapped.status !== 'replaced') return mapped;
  return { ...mapped, saved: savedStatus === 'saved' || savedStatus === 'saved-too-large', savedStatus };
}

/** Activity 点击：只属于 sidebar 上下文，不返回新 MainState。 */
export function applyActivity(state, activity) {
  return result(state, 'no-op', { intent: 'activity', sidebarOnly: true, activity, reason: 'activity-not-page-trigger' });
}

export function isKnownIntent(intent) {
  const normalized = normalizeIntent(intent);
  return normalized === 'activity' || Boolean(TRIGGER_INTENTS[normalized]);
}

export function allowedTargetTypes(intent) {
  const normalized = normalizeIntent(intent);
  if (normalized === 'sidebar-to-page') return [...PAGE_TYPES];
  return normalized && TRIGGER_INTENTS[normalized] ? [TRIGGER_INTENTS[normalized].targetType].filter(Boolean) : [];
}
