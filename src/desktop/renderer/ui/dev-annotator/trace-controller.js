/** UI-48 dev-only 轨迹录制控制器：点击/导航/主状态快照、停止后 durable trace、步骤时间线批注。 */
import { escapeHtml } from '../../render-utils.js';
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
  traceStepSummary,
  traceTargetOf,
  writeTraceCache,
  writeTraceOutbox,
} from './trace-model.js';

const timeText = (iso) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString('zh-CN', { hour12: false });
};

export function createTraceController({ root, host, storage, setStatus, openPanel = () => undefined, onAnnotateStep = () => undefined }) {
  const traceButton = root.querySelector('[data-action="trace"]');
  const liveStatus = root.querySelector('[data-trace-live]');
  let traceBox = root.querySelector('[data-trace-box]');
  if (!traceBox) {
    traceBox = document.createElement('div');
    traceBox.className = 'trace-box';
    traceBox.dataset.traceBox = '';
    traceBox.hidden = true;
    traceBox.innerHTML = '<div class="trace-head"><b>轨迹</b><span class="trace-hint">停止后可在步骤上加批注</span></div><div class="trace-list" data-trace-list></div><div class="trace-steps" data-trace-steps></div>';
    root.querySelector('[data-panel]')?.insertBefore(traceBox, root.querySelector('[data-list]'));
  }
  const listHost = traceBox?.querySelector('[data-trace-list]') ?? null;
  const stepsHost = traceBox?.querySelector('[data-trace-steps]') ?? null;
  let traces = readTraceCache(storage);
  let outbox = readTraceOutbox(storage);
  let selectedTraceId = null;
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
    if (!traceBox || !listHost) return;
    traceBox.hidden = !recording && traces.length === 0;
    listHost.innerHTML = traces.length === 0
      ? '<div class="hint">点击“轨迹”开始记录复现步骤；停止后在这里查看。</div>'
      : traces.map((trace) => `<button class="trace-item${trace.id === selectedTraceId ? ' is-active' : ''}" type="button" data-trace-select="${escapeHtml(trace.id)}">
          <span class="trace-item-main">${escapeHtml(timeText(trace.startedAt))} · ${trace.steps.length} 步${trace.truncated ? ' · 已截断' : ''}</span>
          <span class="trace-item-meta">${escapeHtml(trace.id)}</span>
        </button>`).join('');
  };
  const stateLine = (step) => {
    if (!step?.state) return '';
    const pages = step.state.pages.map((page) => `${page.type ?? '?'}:${page.identity || '-'}`).join(' | ');
    return `${escapeHtml(step.state.mainKind)}${step.state.activeSide ? ` · ${escapeHtml(step.state.activeSide)}` : ''}${pages ? ` · ${escapeHtml(pages)}` : ''}`;
  };
  const renderSteps = () => {
    if (!stepsHost) return;
    const trace = traceById(selectedTraceId);
    if (!trace) { stepsHost.innerHTML = ''; return; }
    stepsHost.innerHTML = `<div class="trace-steps-head">${escapeHtml(trace.id)} · ${trace.steps.length} 步</div>
      ${trace.steps.slice(0, 200).map((step) => `<div class="trace-step" data-step-id="${escapeHtml(step.id)}">
        <div class="trace-step-head"><span class="trace-seq">#${step.seq}</span><span class="trace-kind">${escapeHtml(step.kind)}</span><span class="trace-time">${escapeHtml(timeText(step.ts))}</span></div>
        <div class="trace-step-target">${escapeHtml(step.target?.testid || step.target?.text || step.target?.selector || traceStepSummary(step))}</div>
        <div class="trace-step-state">${stateLine(step)}</div>
        <div class="trace-step-route">${escapeHtml(step.route || '')}</div>
        <button class="trace-annotate" type="button" data-step-annotate="${escapeHtml(step.id)}" data-trace-id="${escapeHtml(trace.id)}">在此步加批注</button>
      </div>`).join('')}`;
  };
  const render = () => { setLive(); renderList(); renderSteps(); };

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
    selectedTraceId = trace.id;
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
      selectedTraceId = selectedTraceId ?? traces[0]?.id ?? null;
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
  const onRootClick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest('[data-action="trace"]')) { if (recording) stop(); else start(); return; }
    const select = target.closest('[data-trace-select]');
    if (select) { selectedTraceId = select.getAttribute('data-trace-select'); renderSteps(); renderList(); return; }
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
    traces: () => traces.slice(),
    recording: () => recording,
  };
  render();
  void load();
  return { start, stop, load, flush };
}
