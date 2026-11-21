/** UI-48 dev annotator 轨迹纯函数：隐私安全的点击/导航/状态快照、步序、缓存/outbox；不碰 DOM 全局。 */
import { buildSelector, enqueueOutbox, readJsonStorage, writeJsonStorage } from '../dev-annotator-model.js';

export const TRACES_API = '/api/dev/traces';
export const TRACE_CACHE_KEY = 'chorus.dev.annotator.traces.v1';
export const TRACE_OUTBOX_KEY = 'chorus.dev.annotator.traceOutbox.v1';
export const MAX_TRACE_STEPS = 500;
export const MAX_CACHED_TRACES = 20;
export const MAX_TRACE_TEXT = 80;
export const MAX_TRACE_SELECTOR = 2000;
export const MAX_TRACE_ROUTE = 2000;
export const STEP_KINDS = ['start', 'click', 'navigate', 'state'];

const trim = (value, max) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '');

export function createTraceId(now = Date.now(), random = Math.random) {
  return `trace-${now.toString(36)}-${Math.floor(random() * 1e9).toString(36)}`;
}

export function traceState(raw) {
  const main = raw?.mainState ?? {};
  const page = (item) => (item ? {
    type: typeof item.type === 'string' ? item.type : null,
    identity: trim(item.activeTabId ?? item.tabs?.[0]?.id ?? '', 300),
    activeTabId: trim(item.activeTabId ?? '', 300),
    tabCount: Array.isArray(item.tabs) ? item.tabs.length : 0,
    detailTab: typeof item.scene?.detailTab === 'string' ? item.scene.detailTab : null,
  } : null);
  const pages = main.kind === 'dual' ? [page(main.left), page(main.right)] : main.kind === 'single' ? [page(main.page)] : [];
  return {
    surface: raw?.surface?.kind === 'contract' ? 'contract' : 'pages',
    activity: typeof raw?.activity === 'string' ? raw.activity : '',
    sidebar: typeof raw?.sidebar?.tab === 'string' ? raw.sidebar.tab : '',
    mainKind: typeof main.kind === 'string' ? main.kind : 'empty',
    activeSide: main.kind === 'dual' && typeof main.activeSide === 'string' ? main.activeSide : null,
    pages,
  };
}

export function traceFingerprint(snapshot) {
  return JSON.stringify(snapshot ?? null);
}

function safeTarget(target) {
  if (!target || typeof target !== 'object') return null;
  return {
    selector: trim(target.selector, MAX_TRACE_SELECTOR),
    tag: trim(target.tag, 40),
    testid: trim(target.testid, 200) || null,
    text: trim(target.text, MAX_TRACE_TEXT),
  };
}

function safeState(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) return null;
  const pages = Array.isArray(state.pages) ? state.pages.slice(0, 2).map((page) => (page && typeof page === 'object' ? {
    type: trim(page.type, 40) || null,
    identity: trim(page.identity, 300),
    activeTabId: trim(page.activeTabId, 300),
    tabCount: Number.isInteger(page.tabCount) ? page.tabCount : 0,
    detailTab: trim(page.detailTab, 40) || null,
  } : null)).filter(Boolean) : [];
  return {
    surface: state.surface === 'contract' ? 'contract' : 'pages',
    activity: trim(state.activity, 40),
    sidebar: trim(state.sidebar, 40),
    mainKind: trim(state.mainKind, 20) || 'empty',
    activeSide: state.activeSide === 'left' || state.activeSide === 'right' ? state.activeSide : null,
    pages,
  };
}

export function sanitizeStep(step) {
  if (!step || typeof step !== 'object') return null;
  const seq = Number.isInteger(step.seq) && step.seq > 0 ? step.seq : null;
  if (!seq) return null;
  return {
    id: typeof step.id === 'string' ? trim(step.id, 40) : `step-${seq}`,
    seq,
    ts: typeof step.ts === 'string' ? trim(step.ts, 40) : new Date().toISOString(),
    kind: STEP_KINDS.includes(step.kind) ? step.kind : 'click',
    route: trim(step.route, MAX_TRACE_ROUTE),
    target: safeTarget(step.target),
    state: safeState(step.state),
  };
}

export function traceTargetOf(element, env = {}) {
  if (!element || typeof element !== 'object') return null;
  const closest = (selector) => (typeof element.closest === 'function' ? element.closest(selector) : null);
  const blocked = closest('pre,code,.content-pane,.content-code,.agent-command-text,.agent-command-result');
  const interactive = closest('button,a,[role="tab"],[role="treeitem"],[role="button"],[data-agent-id],[data-path],[data-workspace-id],[data-tab-id],[data-testid="file-tree-item"]');
  const text = interactive && !blocked ? element.innerText ?? element.textContent ?? '' : '';
  return safeTarget({
    selector: buildSelector(element),
    tag: element.tagName,
    testid: typeof element.getAttribute === 'function' ? element.getAttribute('data-testid') : null,
    text,
  });
}

export function makeStep({ seq, kind, target = null, state = null, route = '', now = Date.now() }) {
  return sanitizeStep({
    id: `step-${seq}`,
    seq,
    ts: new Date(now).toISOString(),
    kind,
    route,
    target,
    state,
  });
}

export function createTraceDraft({ now = Date.now(), route = '', state = null } = {}) {
  return {
    schema: 'chorus/dev-trace/v1',
    startedAt: new Date(now).toISOString(),
    route: trim(route, MAX_TRACE_ROUTE),
    steps: [makeStep({ seq: 1, kind: 'start', route, state, now })],
    truncated: false,
  };
}

export function appendTraceStep(draft, step) {
  if (!draft || !step) return draft;
  const next = { ...draft, steps: [...draft.steps, step] };
  if (next.steps.length > MAX_TRACE_STEPS) {
    next.steps = next.steps.slice(0, MAX_TRACE_STEPS);
    next.truncated = true;
  }
  return next;
}

export function finishTrace(draft, { now = Date.now(), id } = {}) {
  if (!draft) return null;
  return {
    schema: 'chorus/dev-trace/v1',
    id: id ?? createTraceId(now),
    startedAt: draft.startedAt,
    endedAt: new Date(now).toISOString(),
    durationMs: Math.max(0, now - new Date(draft.startedAt).getTime()),
    truncated: draft.truncated === true,
    steps: draft.steps.map((step) => sanitizeStep(step)).filter(Boolean),
  };
}

export function traceStepSummary(step) {
  if (!step) return '';
  if (step.kind === 'click') return step.target?.testid || step.target?.text || step.target?.tag || 'click';
  if (step.kind === 'state') return step.state?.mainKind ?? 'state';
  if (step.kind === 'navigate') return step.route || 'navigate';
  return step.kind;
}

export function readTraceCache(storage) {
  const raw = readJsonStorage(storage, TRACE_CACHE_KEY, []);
  return Array.isArray(raw) ? raw.filter((trace) => trace && typeof trace === 'object') : [];
}

export function writeTraceCache(storage, traces) {
  writeJsonStorage(storage, TRACE_CACHE_KEY, traces.slice(-MAX_CACHED_TRACES));
}

export function readTraceOutbox(storage) {
  const raw = readJsonStorage(storage, TRACE_OUTBOX_KEY, []);
  return Array.isArray(raw) ? raw.filter((operation) => operation && typeof operation.method === 'string' && operation.body && typeof operation.body === 'object') : [];
}

export function enqueueTraceOutbox(operations, trace) {
  return enqueueOutbox(operations, { method: 'POST', traceId: trace.id, body: trace }).slice(-10);
}

export function removeTraceOutbox(operations, traceId) {
  return operations.filter((operation) => operation.traceId !== traceId);
}

export function writeTraceOutbox(storage, operations) {
  writeJsonStorage(storage, TRACE_OUTBOX_KEY, operations.slice(-10));
}

export function mergeTraces(serverTraces, cachedTraces, outbox = []) {
  const server = Array.isArray(serverTraces) ? serverTraces : [];
  const ids = new Set(server.map((trace) => trace.id));
  const local = (Array.isArray(cachedTraces) ? cachedTraces : []).filter((trace) => trace?.id && !ids.has(trace.id) && outbox.some((operation) => operation.traceId === trace.id));
  return [...server, ...local].sort((left, right) => String(right.startedAt).localeCompare(String(left.startedAt)) || String(left.id).localeCompare(String(right.id)));
}

export function toTraceCreateBody(trace) {
  if (!trace) return null;
  return {
    id: trace.id,
    startedAt: trace.startedAt,
    endedAt: trace.endedAt,
    durationMs: trace.durationMs,
    truncated: trace.truncated === true,
    steps: trace.steps,
  };
}
