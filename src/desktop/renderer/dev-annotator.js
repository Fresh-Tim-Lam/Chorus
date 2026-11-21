/**
 * Chorus dev-only 点选批注板（task-78）：shadow DOM overlay，自动保存到工作区。
 * 仅由 dev shell 注入；无导出按钮。失败时 localStorage outbox 暂存并自动重试。
 */
import { escapeHtml } from './render-utils.js';
import { ANNOTATOR_STYLE } from './ui/dev-annotator-style.js';
import { ANNOTATOR_TEMPLATE } from './ui/dev-annotator-template.js';
import { enableBoardDrag } from './ui/dev-annotator-drag.js';
import { ANNOTATIONS_API, applyPatch, collectTarget, createLocalId, enqueueOutbox, formatSyncState, isLocalId, mergeAnnotations, readCache, readOutbox, removeOutbox, toCreateBody, writeCache, writeOutbox } from './ui/dev-annotator-model.js';
import { createTraceController } from './ui/dev-annotator/trace-controller.js';
import { TRACE_STYLE } from './ui/dev-annotator/trace-style.js';
const state = { active: false, pending: null, editingId: null, annotations: [], outbox: [], panelOpen: false, flushing: false, degraded: false };

function mount() {
  if (window.__CHORUS_ANNOTATOR__ || window.__CHORUS_STATE__?.dev !== true) return;
  const host = document.createElement('div');
  host.id = '__chorus_annotator_host__';
  Object.assign(host.style, { all: 'initial', position: 'fixed', top: '0', left: '0', width: '100%', height: '100%', zIndex: '2147483000', pointerEvents: 'none' });
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${ANNOTATOR_STYLE}${TRACE_STYLE}</style>${ANNOTATOR_TEMPLATE}`;
  (document.body || document.documentElement).appendChild(host);
  const $ = (selector) => root.querySelector(selector);
  const wrap = $('[data-wrap]');
  const bar = $('[data-drag]');
  const panel = $('[data-panel]');
  const outline = $('[data-outline]');
  const list = $('[data-list]');
  const markers = $('[data-markers]');
  let markerRaf = 0;
  const storage = window.localStorage;
  state.annotations = readCache(storage);
  state.outbox = readOutbox(storage);
  enableBoardDrag({ wrap, bar, storage });
  const setStatus = (text, tone = 'neutral') => {
    const node = $('[data-status]');
    if (node) { node.textContent = text; node.dataset.tone = tone; }
  };
  const persist = () => {
    writeCache(storage, state.annotations);
    writeOutbox(storage, state.outbox);
  };
  const syncStatus = () => {
    setStatus(formatSyncState(state.outbox.length), state.outbox.length > 0 ? 'warn' : 'ok');
    const count = $('[data-count]');
    if (count) count.textContent = String(state.annotations.length);
  };
  const targetOf = (annotation) => {
    try { return annotation.selector ? document.querySelector(annotation.selector) : null; } catch { return null; }
  };
  const renderMarkers = () => {
    markerRaf = 0;
    if (!markers) return;
    markers.innerHTML = '';
    state.annotations.forEach((annotation, index) => {
      const target = targetOf(annotation);
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (!rect.width && !rect.height) return;
      const marker = document.createElement('button');
      marker.className = 'marker';
      marker.type = 'button';
      marker.textContent = String(index + 1);
      marker.title = annotation.note || annotation.text || annotation.selector || '';
      marker.style.left = `${Math.max(0, Math.min(window.innerWidth - 20, rect.right - 9))}px`;
      marker.style.top = `${Math.max(0, Math.min(window.innerHeight - 20, rect.top - 9))}px`;
      marker.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); editItem(annotation.id); });
      markers.appendChild(marker);
    });
  };
  const scheduleMarkers = () => {
    if (!markerRaf) markerRaf = requestAnimationFrame(renderMarkers);
  };
  const renderList = () => {
    if (!list) return;
    list.innerHTML = state.annotations.length === 0
      ? '<div class="hint">还没有批注。Alt+Shift+A 开始点选。</div>'
      : state.annotations.map((annotation, index) => `<div class="item${annotation.status === 'resolved' ? ' is-resolved' : ''}" data-annotation-id="${escapeHtml(annotation.id)}">
          <div class="k">#${index + 1} ${escapeHtml(annotation.selector).slice(0, 90)}</div>
          <div class="n">${escapeHtml(annotation.note || annotation.text || '').slice(0, 160)} ${annotation.status === 'resolved' ? '· resolved' : ''}${annotation.bugPoint ? '· BUG' : ''}${annotation.traceId ? `· trace ${escapeHtml(annotation.traceId).slice(0, 32)}${annotation.stepId ? `#${escapeHtml(annotation.stepId)}` : ''}` : ''}${isLocalId(annotation.id) ? ' · 未同步' : ''}</div>
          <div class="ops"><button type="button" data-act="edit" data-id="${escapeHtml(annotation.id)}">编辑</button><button type="button" data-act="resolve" data-id="${escapeHtml(annotation.id)}">Resolve</button><button class="danger" type="button" data-act="delete" data-id="${escapeHtml(annotation.id)}">删除</button></div>
        </div>`).join('');
    scheduleMarkers();
    syncStatus();
  };
  const showOutline = (element) => {
    if (!outline) return;
    if (!element || element === host || host.contains(element)) { outline.style.display = 'none'; return; }
    const rect = element.getBoundingClientRect();
    Object.assign(outline.style, { display: 'block', left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  };
  const setActive = (active) => {
    state.active = active;
    const button = $('[data-action="toggle"]');
    if (button) {
      button.textContent = active ? '点选中…（Esc 退出）' : '点选';
      button.classList.toggle('primary', !active);
    }
    if (!active) showOutline(null);
  };
  const openPanel = (open) => {
    state.panelOpen = open;
    panel?.classList.toggle('open', open);
    if (open) scheduleMarkers();
  };
  const fillEditor = (pending, annotation = null) => {
    $('[data-meta]').textContent = `${pending.selector}\n${pending.route || ''}${pending.traceId ? `\n轨迹 ${pending.traceId} · ${pending.stepId}` : ''}`;
    $('[data-field="selector"]').value = annotation?.selector ?? pending.selector ?? '';
    $('[data-field="text"]').value = annotation?.text ?? pending.text ?? '';
    $('[data-field="note"]').value = annotation?.note ?? '';
    const bug = $('[data-field="bug"]');
    if (bug) { bug.checked = Boolean(annotation?.bugPoint ?? pending.bugPoint); bug.closest('.bug-point').hidden = !pending.traceId; }
    const resolve = $('[data-action="resolve"]');
    if (resolve) resolve.hidden = !annotation;
    const remove = $('[data-action="delete"]');
    if (remove) remove.hidden = !annotation;
    openPanel(true);
    showOutline(pending.el || targetOf(pending));
  };
  const closeEditor = () => {
    state.pending = null;
    state.editingId = null;
    showOutline(null);
  };
  createTraceController({ root, host, storage, setStatus, openPanel, onAnnotateStep: (trace, step) => { state.editingId = null; state.pending = { ...(step.target || {}), selector: step.target?.selector || 'body', route: step.route || '', traceId: trace.id, stepId: step.id }; state.pending.target = state.pending; fillEditor(state.pending, null); setActive(false); } });
  const editItem = (id) => {
    const annotation = state.annotations.find((item) => item.id === id);
    if (!annotation) return;
    state.editingId = id;
    state.pending = { el: targetOf(annotation), selector: annotation.selector, text: annotation.text, note: annotation.note, route: annotation.route, traceId: annotation.traceId, stepId: annotation.stepId, bugPoint: annotation.bugPoint === true };
    setActive(false);
    fillEditor(state.pending, annotation);
  };
  const capture = (element) => {
    state.editingId = null;
    state.pending = { el: element, target: collectTarget(element, { viewportWidth: window.innerWidth, viewportHeight: window.innerHeight, route: window.location.hash || window.location.pathname, url: window.location.href }) };
    fillEditor({ ...state.pending.target, el: element }, null);
    setActive(false);
  };
  const api = async (method, id, body) => {
    const response = await fetch(id ? `${ANNOTATIONS_API}/${encodeURIComponent(id)}` : ANNOTATIONS_API, {
      method,
      headers: { accept: 'application/json', ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  };
  const doFlush = async () => {
    if (state.flushing || state.outbox.length === 0 || window.navigator.onLine === false) return;
    state.flushing = true; let flushError = null;
    try {
      for (const operation of [...state.outbox]) {
        try {
          const record = await api(operation.method, operation.method === 'PATCH' ? operation.id : undefined, operation.body);
          if (operation.method === 'POST') {
            state.annotations = state.annotations.filter((item) => item.id !== operation.localId);
            if (record.status !== 'deleted') state.annotations.push(record);
          } else if (record.status === 'deleted') {
            state.annotations = state.annotations.filter((item) => item.id !== record.id);
          } else {
            state.annotations = state.annotations.map((item) => (item.id === record.id ? record : item));
          }
          state.outbox = removeOutbox(state.outbox, operation.key);
          persist();
          renderList();
        } catch (error) {
          flushError = error instanceof Error ? error.message : String(error);
          state.degraded = true; break;
        }
      }
    } finally {
      state.flushing = false;
      if (flushError) setStatus(`保存失败：${flushError}`, 'error');
      else syncStatus();
    }
  };
  const loadServer = async () => {
    try {
      const data = await api('GET');
      state.annotations = mergeAnnotations(data.annotations ?? [], readCache(storage), state.outbox);
      state.degraded = false;
      persist();
      renderList();
      syncStatus();
      void doFlush();
    } catch {
      state.degraded = true;
      state.annotations = readCache(storage);
      renderList();
      setStatus('未同步：daemon 不可达，已本地暂存，将自动重试', 'warn');
    }
  };
  const save = () => {
    if (!state.pending) { setStatus('没有待保存的批注，请重新点选', 'error'); return; }
    const selector = $('[data-field="selector"]').value.trim() || state.pending.selector;
    const text = $('[data-field="text"]').value.trim();
    const note = $('[data-field="note"]').value.trim();
    const bugPoint = Boolean($('[data-field="bug"]').checked);
    if (selector === '') { setStatus('selector 不能为空', 'error'); return; }
    const existing = state.editingId ? state.annotations.find((item) => item.id === state.editingId) : null;
    if (existing && isLocalId(existing.id)) {
      state.annotations = state.annotations.map((item) => (item.id === existing.id ? applyPatch(item, { selector, text, note, bugPoint }) : item));
      const operation = state.outbox.find((item) => item.method === 'POST' && item.localId === existing.id);
      if (operation) operation.body = { ...operation.body, selector, text, note, bugPoint };
    } else if (existing) {
      state.annotations = state.annotations.map((item) => (item.id === existing.id ? applyPatch(item, { selector, text, note, bugPoint }) : item));
      state.outbox = enqueueOutbox(state.outbox, { method: 'PATCH', id: existing.id, body: { selector, text, note, bugPoint } });
    } else {
      const localId = createLocalId();
      const now = new Date().toISOString();
      state.annotations.push({ ...state.pending.target, id: localId, revision: 0, createdAt: now, updatedAt: now, selector, text, note, status: 'open', bugPoint });
      state.outbox = enqueueOutbox(state.outbox, { method: 'POST', localId, body: toCreateBody(state.pending.target, { selector, text, note, bugPoint }) });
    }
    persist();
    closeEditor();
    openPanel(false);
    renderList();
    syncStatus();
    void doFlush();
  };
  const setAnnotationStatus = (id, status) => {
    const annotation = state.annotations.find((item) => item.id === id);
    if (!annotation) return;
    if (status === 'deleted') {
      state.annotations = state.annotations.filter((item) => item.id !== id);
    } else {
      state.annotations = state.annotations.map((item) => (item.id === id ? applyPatch(item, { status }) : item));
    }
    if (isLocalId(id)) {
      const operation = state.outbox.find((item) => item.method === 'POST' && item.localId === id);
      if (operation) operation.body = { ...operation.body, status };
    } else {
      state.outbox = enqueueOutbox(state.outbox, { method: 'PATCH', id, body: { status } });
    }
    persist();
    renderList();
    syncStatus();
    void doFlush();
  };
  const resolve = (id) => setAnnotationStatus(id, 'resolved');
  const remove = (id) => {
    if (!window.confirm('删除这条批注？工作区日志会保留 tombstone，界面不再显示。')) return;
    setAnnotationStatus(id, 'deleted');
    closeEditor();
  };
  const copySelector = async (element) => {
    const target = collectTarget(element, {});
    try { await navigator.clipboard.writeText(target.selector); setStatus('selector 已复制', 'ok'); }
    catch { setStatus('复制 selector 失败', 'error'); }
  };
  document.addEventListener('mousemove', (event) => { if (state.active) showOutline(event.target); }, true);
  document.addEventListener('click', (event) => {
    if (!state.active) return;
    if (event.composedPath().includes(host)) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.altKey) { void copySelector(target); return; }
    capture(target);
  }, true);
  document.addEventListener('keydown', (event) => {
    if (event.altKey && event.shiftKey && event.code === 'KeyA') { event.preventDefault(); setActive(!state.active); return; }
    if (event.key === 'Escape') { setActive(false); closeEditor(); openPanel(false); }
  }, true);
  document.addEventListener('scroll', scheduleMarkers, true);
  window.addEventListener('resize', () => scheduleMarkers());
  window.addEventListener('online', () => { state.degraded = false; void loadServer(); });
  setInterval(() => { if (state.outbox.length > 0) void doFlush(); else if (state.degraded) void loadServer(); }, 5000);
  root.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const action = target.closest('[data-action]')?.getAttribute('data-action');
    if (action === 'toggle') { setActive(!state.active); return; }
    if (action === 'list') { openPanel(!state.panelOpen); return; }
    if (action === 'cancel') { closeEditor(); openPanel(false); return; }
    if (action === 'save') { save(); return; }
    if (action === 'resolve') { if (state.editingId) resolve(state.editingId); return; }
    if (action === 'delete') { if (state.editingId) remove(state.editingId); return; }
    const button = target.closest('[data-act]');
    if (button) {
      const id = button.getAttribute('data-id') ?? '';
      if (button.getAttribute('data-act') === 'edit') editItem(id);
      else if (button.getAttribute('data-act') === 'resolve') resolve(id);
      else if (button.getAttribute('data-act') === 'delete') remove(id);
    }
  });
  renderList();
  setActive(false);
  void loadServer();
  window.__CHORUS_ANNOTATOR__ = { toggle: () => setActive(!state.active), items: () => state.annotations.slice(), flush: () => doFlush(), outbox: () => state.outbox.slice() };
}

mount();
