/** UI-48 dev-only 轨迹录制控制器：点击/导航/主状态快照、停止后 durable trace、步骤时间线批注。 */
import {
  MAX_TRACE_STEPS,
  TRACES_API,
  appendTraceStep,
  createTraceDraft,
  enqueueTraceOutbox,
  finishTrace,
  makeStep,
  mergeTraces,
  readTraceCache,
  readTraceOutbox,
  removeTraceOutbox,
  toTraceCreateBody,
  traceFingerprint,
  traceState,
  traceTargetOf,
  writeTraceCache,
  writeTraceOutbox,
} from './trace-model.js';
import { renderFeed } from './feed-view.js';

export function createTraceController({ root, host, storage, setStatus, openPanel = () => undefined, onAnnotateStep = () => undefined, annotations = () => [], onTraceDeleted = () => undefined }) {
  const traceButton = root.querySelector('[data-action="trace"]');
  const liveStatus = root.querySelector('[data-trace-live]');
  const listHost = root.querySelector('[data-list]');
  let traces = readTraceCache(storage);
  let outbox = readTraceOutbox(storage);
  let expandedTraceIds = new Set();
  let recording = false;
  let draft = null;
  let lastFingerprint = '';
  let pollTimer = 0;
  let flushing = false;

  const route = () => `${window.location.pathname}${window.location.hash}`.slice(0, 2000);
  const shellState = () => {
    try { return window.__CHORUS_SHELL__?.state?.() ?? null; } catch { return null; }
  };
  const snapshot = () => traceState(shellState());
  const traceById = (id) => traces.find((trace) => trace.id === id) ?? null;

  const persist = () => {
    writeTraceCache(storage, traces);
    writeTraceOutbox(storage, outbox);
  };
  const setLive = () => {
    if (!liveStatus) return;
    liveStatus.textContent = recording ? `录制中 · ${draft?.steps.length ?? 0} 步` : '';
    liveStatus.dataset.recording = String(recording);
    if (traceButton) traceButton.textContent = recording ? '停止' : '轨迹';
  };
  const renderList = () => {
    if (!listHost) return;
    listHost.innerHTML = renderFeed({ annotations: annotations(), traces, expandedTraceIds, recording, draftSteps: draft?.steps.length ?? 0 });
  };
  const render = () => { setLive(); renderList(); };

  const addStep = (kind, target = null, state = null) => {
    if (!recording || !draft) return;
    const seq = draft.steps.length + 1;
    const step = makeStep({ seq, kind, target, state: state ?? snapshot(), route: route(), now: Date.now() });
    draft = appendTraceStep(draft, step);
    setLive();
    if (draft.truncated) {
      setStatus(`轨迹达到 ${MAX_TRACE_STEPS} 步上限，已自动停止`, 'warn');
      stop();
    }
  };
  const onClick = (event) => {
    if (!recording) return;
    if (event.composedPath?.().includes(host)) return;
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    if (!target) return;
    addStep('click', traceTargetOf(target, { route: route() }), undefined);
  };
  const onNavigate = () => addStep('navigate', null, undefined);
  const pollState = () => {
    if (!recording) return;
    const next = snapshot();
    const fingerprint = traceFingerprint(next);
    if (fingerprint === lastFingerprint) return;
    lastFingerprint = fingerprint;
    addStep('state', null, next);
  };
  const attach = () => {
    document.addEventListener('click', onClick, true);
    window.addEventListener('hashchange', onNavigate);
    window.addEventListener('popstate', onNavigate);
    pollTimer = window.setInterval(pollState, 250);
  };
  const detach = () => {
    document.removeEventListener('click', onClick, true);
    window.removeEventListener('hashchange', onNavigate);
    window.removeEventListener('popstate', onNavigate);
    if (pollTimer) window.clearInterval(pollTimer);
    pollTimer = 0;
  };
  const start = () => {
    if (recording) return;
    recording = true;
    draft = createTraceDraft({ route: route(), state: snapshot(), now: Date.now() });
    lastFingerprint = traceFingerprint(draft.steps[0]?.state ?? null);
    attach();
    setStatus('轨迹录制中：点击、导航和页面切换会被记录', 'warn');
    render();
  };
  const postTrace = async (trace, { fromOutbox = false } = {}) => {
    const response = await fetch(TRACES_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(toTraceCreateBody(trace)) });
    if (!response.ok) throw new Error(`trace save failed: ${response.status}`);
    traces = [trace, ...traces.filter((candidate) => candidate.id !== trace.id)].sort((left, right) => String(right.startedAt).localeCompare(String(left.startedAt)));
    outbox = removeTraceOutbox(outbox, trace.id);
    if (fromOutbox) persist();
    return trace;
  };
  const stop = () => {
    if (!recording || !draft) return;
    recording = false;
    detach();
    const trace = finishTrace(draft);
    draft = null;
    if (!trace) return;
    traces = [trace, ...traces.filter((candidate) => candidate.id !== trace.id)];
    expandedTraceIds.add(trace.id);
    persist();
    render();
    openPanel(true);
    setStatus('轨迹已停止，正在保存…', 'warn');
    postTrace(trace).then(() => {
      persist();
      setStatus('轨迹已保存；可在下方步骤上加批注', 'ok');
      render();
    }).catch(() => {
      outbox = enqueueTraceOutbox(outbox, trace);
      persist();
      setStatus('轨迹已本地暂存，daemon 恢复后自动重试', 'warn');
      render();
    });
  };
  const load = async () => {
    try {
      const response = await fetch(TRACES_API);
      if (!response.ok) throw new Error(`trace load failed: ${response.status}`);
      const body = await response.json();
      const server = Array.isArray(body?.traces) ? body.traces : [];
      traces = mergeTraces(server, traces, outbox);
      if (expandedTraceIds.size === 0 && traces[0]) expandedTraceIds = new Set([traces[0].id]);
      persist();
      render();
      void flush();
    } catch {
      render();
    }
  };
  const flush = async () => {
    if (outbox.length === 0 || flushing) return;
    flushing = true;
    try {
      const pending = [...outbox];
      for (const operation of pending) {
        const trace = traces.find((candidate) => candidate.id === operation.traceId) ?? operation.body;
        try {
          await postTrace(trace, { fromOutbox: true });
        } catch {
          break;
        }
      }
      persist();
      render();
    } finally {
      flushing = false;
    }
  };
  const annotateStep = (traceId, stepId) => {
    const trace = traceById(traceId);
    const step = trace?.steps.find((candidate) => candidate.id === stepId);
    if (!trace || !step) return;
    onAnnotateStep(trace, step);
  };
  const deleteTrace = async (traceId) => {
    const trace = traceById(traceId);
    if (!trace) return;
    if (!window.confirm('删除整条轨迹及其关联批注？工作区日志保留 tombstone，刷新后不再显示。')) return;
    setStatus('正在删除轨迹…', 'warn');
    try {
      const response = await fetch(`${TRACES_API}/${encodeURIComponent(traceId)}`, { method: 'DELETE' });
      if (!response.ok) throw new Error(`trace delete failed: ${response.status}`);
      const body = await response.json().catch(() => ({}));
      traces = traces.filter((candidate) => candidate.id !== traceId);
      expandedTraceIds.delete(traceId);
      outbox = removeTraceOutbox(outbox, traceId);
      persist();
      onTraceDeleted(traceId, Array.isArray(body?.deletedAnnotationIds) ? body.deletedAnnotationIds : []);
      render();
      setStatus('轨迹及关联批注已删除', 'ok');
    } catch (error) {
      setStatus(`删除轨迹失败：${error instanceof Error ? error.message : String(error)}`, 'error');
    }
  };
  const onRootClick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest('[data-action="trace"]')) { if (recording) stop(); else start(); return; }
    const removeTrace = target.closest('[data-trace-delete]');
    if (removeTrace) { void deleteTrace(removeTrace.getAttribute('data-trace-delete') ?? ''); return; }
    const select = target.closest('[data-trace-toggle]');
    if (select) {
      const traceId = select.getAttribute('data-trace-toggle');
      if (expandedTraceIds.has(traceId)) expandedTraceIds.delete(traceId);
      else expandedTraceIds.add(traceId);
      renderList();
      return;
    }
    const annotate = target.closest('[data-step-annotate]');
    if (annotate) annotateStep(annotate.getAttribute('data-trace-id'), annotate.getAttribute('data-step-annotate'));
  };
  root.addEventListener('click', onRootClick);
  window.addEventListener('online', () => { void flush(); });
  window.setInterval(() => { if (outbox.length > 0) void flush(); }, 5000);
  window.__CHORUS_ANNOTATOR_TRACE__ = {
    start,
    stop,
    load,
    flush,
    refresh: renderList,
    traces: () => traces.slice(),
    recording: () => recording,
    deleteTrace,
  };
  render();
  void load();
  return { start, stop, load, flush, refresh: renderList, deleteTrace };
}
