/** T-0031 / M2 tools UI: bindings-resolver-backed two-column overview + app-wide read-only popover. */
import { api } from '../../api.js';
import { escapeHtml } from '../../render-utils.js';
import { BINDING_STATE, resolveAgentBindings } from './agent-bindings.js';

/** Popover vocabulary (D-229/D-236): five words; Covenant `clicked` folds into unpinned. */
export const POPOVER_STATE = Object.freeze({
  HOVER: 'hover', UNPINNED: 'unpinned', PINNED: 'pinned', MINIMIZED: 'minimized', RESIZABLE: 'resizable',
});
export const HOVER_CLOSE_MS = 120; // Covenant: HOVER_CLOSE_MS=120
const STORE_PATH = 'team/agent-bindings.json';
const REGISTRY_PATH = 'team/tools.json';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const shown = (value) => (value === undefined || value === null || value === '' ? '未记录' : String(value));

/** Resolve with injected snapshots; no DOM, no write path, no runtime-verified claim. */
export function buildToolsView(agentId, { store, registry, loadState = 'ready' } = {}) {
  return resolveAgentBindings({ agent: { id: agentId }, store, registry, loadState });
}

function indexTools(registry) {
  if (!isObject(registry) || !Array.isArray(registry.tools)) return Object.create(null);
  const index = Object.create(null);
  for (const tool of registry.tools) if (isObject(tool) && typeof tool.id === 'string') index[tool.id] = tool;
  return index;
}

/** Left groups: coarse group / atomic primitive = own group; fine-only binding sits under its parent. */
export function groupModel(view, registry) {
  const byId = indexTools(registry);
  const groups = [];
  const byGroup = new Map();
  for (const bound of view.tools ?? []) {
    const def = byId[bound.id] ?? bound;
    const groupId = def.granularity === 'operation' ? (def.parent ?? bound.id) : bound.id;
    if (!byGroup.has(groupId)) {
      const groupDef = byId[groupId] ?? def;
      const group = { id: groupId, name: shown(groupDef.name), leaves: [] };
      byGroup.set(groupId, group); groups.push(group);
    }
    const leaves = def.granularity === 'group' && Array.isArray(def.expandsTo) ? def.expandsTo : [bound.id];
    const collected = byGroup.get(groupId).leaves;
    for (const leaf of leaves) if (!collected.includes(leaf)) collected.push(leaf);
  }
  return groups;
}

/** D-234: group count = left groups; item count = ALL resolved leaves, id-deduped, selection-independent. */
export function countTools(view, registry) {
  if (view.state === BINDING_STATE.PRESENT) {
    return { groups: groupModel(view, registry).length, items: new Set(view.leafIds ?? []).size };
  }
  if (view.state === BINDING_STATE.EXPLICIT_NONE) return { groups: 0, items: 0 };
  return null; // unknown / failed carry no numeric count (R21.1)
}

export function countLabel(view, registry) {
  const count = countTools(view, registry);
  if (count) return `Tools.${count.groups}.${count.items}`;
  if (view.state === BINDING_STATE.UNKNOWN) return `Tools.unknown · ${shown(view.message)}`;
  return '工具读取失败';
}

const emptyMarkup = (testid, message) => `<p class="agent-tools-empty" data-testid="${testid}">${escapeHtml(message)}</p>`;

/** Two-column section; present-state right column is empty until a left group is clicked. */
export function agentToolsUiMarkup(view, registry) {
  const label = countLabel(view, registry);
  let left = '';
  let right = '';
  if (view.state === BINDING_STATE.PRESENT) {
    const groups = groupModel(view, registry);
    left = `<ul class="agent-tools-list" data-testid="agent-tools-groups">${groups.map((group) => `<li><button class="agent-tool-item" type="button" data-testid="agent-tool-group" data-tool-group="${escapeHtml(group.id)}"><span class="agent-tool-name">${escapeHtml(group.name)}</span></button></li>`).join('')}</ul>`;
  } else if (view.state === BINDING_STATE.EXPLICIT_NONE) {
    left = emptyMarkup('agent-tools-empty', '未声明可调用 tools');
  } else if (view.state === BINDING_STATE.UNKNOWN) {
    right = emptyMarkup('agent-tools-reason', shown(view.message));
  } else {
    left = emptyMarkup('agent-tools-failed', shown(view.message));
  }
  return `<section class="agent-tools" data-testid="agent-tools" data-tools-state="${escapeHtml(view.state)}"><header class="detail-subhead"><h2>Tools</h2><span class="content-note" data-testid="agent-tools-note">${escapeHtml(label)}</span></header><div class="agent-tools-columns" data-testid="agent-tools-columns"><div class="agent-tools-left" data-testid="agent-tools-left">${left}</div><div class="agent-tools-right" data-testid="agent-tools-right">${right}</div></div></section>`;
}

/** Fine items of a clicked group; never emitted on the initial render. */
export function groupItemsMarkup(group, registry) {
  const byId = indexTools(registry);
  return (group?.leaves ?? []).map((id) => {
    const name = shown(byId[id]?.name ?? id);
    return `<button class="agent-tool-item agent-tool-fine" type="button" data-testid="agent-tool-item" data-tool-id="${escapeHtml(id)}" title="${escapeHtml(name)}"><span class="agent-tool-name">${escapeHtml(name)}</span></button>`;
  }).join('');
}

/** Initial pane markup before the authoritative snapshots are read. */
export function agentToolsPlaceholderMarkup() {
  return `<section class="agent-tools" data-testid="agent-tools" data-tools-state="failed"><header class="detail-subhead"><h2>Tools</h2><span class="content-note" data-testid="agent-tools-note">工具读取中…</span></header><div class="agent-tools-columns" data-testid="agent-tools-columns"><div class="agent-tools-left" data-testid="agent-tools-left">${emptyMarkup('agent-tools-failed', '工具读取中…')}</div><div class="agent-tools-right" data-testid="agent-tools-right"></div></div></section>`;
}

/** Read-only detail fields only; no approval, invocation or dispatch control. */
export function toolDetailMarkup(tool) {
  const verification = tool?.verification === 'declared' ? 'declared（声明，非运行验证）' : undefined;
  const fields = [['id', tool?.id], ['名称', tool?.name], ['类别', tool?.kind], ['粒度', tool?.granularity], ['风险', tool?.riskLevel], ['验证', verification], ['证据出处', tool?.evidenceRef]];
  return `<div class="agent-tool-detail-body" data-testid="agent-tool-detail-body">${fields.map(([label, value]) => `<div class="agent-tool-detail-field"><span>${escapeHtml(label)}</span><strong>${escapeHtml(shown(value))}</strong></div>`).join('')}</div>`;
}

let app = null;
/** The single popover lifecycle; `popoverApp` publishes exactly one instance per process. */
export function createPopoverController() {
  const portal = document.createElement('div');
  portal.className = 'agent-tool-detail-portal';
  portal.dataset.testid = 'agent-tool-detail-portal';
  document.body.appendChild(portal);
  const state = { tool: null, mode: POPOVER_STATE.UNPINNED, previous: POPOVER_STATE.UNPINNED, rect: null, top: null, left: null };
  let timer = null;
  const cancelClose = () => { if (timer) window.clearTimeout(timer); timer = null; };
  const hide = () => { cancelClose(); state.tool = null; state.rect = null; state.top = state.left = null; portal.replaceChildren(); };
  /** Re-apply stored, already-clamped coordinates to the current node; render() replaces it on every state change. */
  const place = (popover) => {
    if (!popover || !state.rect) return;
    const { top, left, right } = state.rect;
    const width = popover.offsetWidth || 280, height = popover.offsetHeight || 200;
    state.top = Math.max(8, Math.min(top, window.innerHeight - height - 8));
    state.left = right + 8 + width <= window.innerWidth ? right + 8 : Math.max(8, left - width - 8);
    popover.style.top = `${state.top}px`;
    popover.style.left = `${state.left}px`;
  };
  /** Covenant hover: leaving re-arms ONE 120ms timer; entering the window or re-hovering cancels it. */
  const scheduleHoverClose = () => {
    if (state.mode !== POPOVER_STATE.HOVER) return;
    cancelClose();
    timer = window.setTimeout(() => { if (state.mode === POPOVER_STATE.HOVER) hide(); }, HOVER_CLOSE_MS);
  };
  function onPopoverClick(event) {
    const button = event.target instanceof Element ? event.target.closest('[data-popover-action]') : null;
    if (!button) return;
    cancelClose();
    const action = button.getAttribute('data-popover-action');
    if (action === 'pin') state.mode = state.mode === POPOVER_STATE.PINNED ? POPOVER_STATE.UNPINNED : POPOVER_STATE.PINNED;
    if (action === 'minimize') {
      if (state.mode === POPOVER_STATE.MINIMIZED) state.mode = state.previous;
      else { state.previous = state.mode; state.mode = POPOVER_STATE.MINIMIZED; }
    }
    render();
  }
  function render() {
    if (!state.tool) return;
    portal.innerHTML = `<div class="agent-tool-detail agent-tools-popover" data-testid="agent-tool-detail" role="dialog" aria-label="工具详情" data-popover-state="${state.mode}" data-popover-resizable="true"><div class="agent-tool-detail-chrome"><span class="agent-tool-detail-title">${escapeHtml(shown(state.tool.name))}</span><button type="button" data-popover-action="pin" aria-label="钉住">${state.mode === POPOVER_STATE.PINNED ? '取消钉住' : '钉住'}</button><button type="button" data-popover-action="minimize" aria-label="最小化">${state.mode === POPOVER_STATE.MINIMIZED ? '还原' : '最小化'}</button></div>${toolDetailMarkup(state.tool)}</div>`;
    const popover = portal.firstElementChild;
    popover.addEventListener('pointerenter', cancelClose);
    popover.addEventListener('pointerleave', scheduleHoverClose);
    popover.addEventListener('click', onPopoverClick);
    place(popover);
  }
  const show = (tool, trigger, transient = false) => {
    if (!tool) return hide();
    cancelClose();
    state.tool = tool;
    state.rect = trigger?.getBoundingClientRect?.() ?? null;
    state.mode = transient ? POPOVER_STATE.HOVER : POPOVER_STATE.UNPINNED;
    state.previous = state.mode;
    render();
    if (transient) scheduleHoverClose();
  };
  const onDocumentClick = (event) => {
    if (!state.tool || !(event.target instanceof Element)) return;
    if (event.target.closest('.agent-tools-popover, [data-tool-group], [data-tool-id]')) return;
    if (state.mode !== POPOVER_STATE.PINNED) hide();
  };
  const onKeydown = (event) => { if (event.key === 'Escape' && state.tool && state.mode !== POPOVER_STATE.PINNED) hide(); };
  const onViewport = () => { if (state.mode !== POPOVER_STATE.PINNED) hide(); };
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('resize', onViewport);
  window.addEventListener('scroll', onViewport, true);
  return { portal, state, show, hide, scheduleHoverClose };
}
/** One portal for the whole running process; pane teardown never removes it (in-process persistence). */
function popoverApp() {
  if (app) return app;
  app = createPopoverController();
  return app;
}

/** Wire the resolver into the overview pane; read-only loads, failures stay honest, no approval writer. */
export function mountAgentTools(element, agentId) {
  const host = element.querySelector('[data-testid="agent-tools"]');
  if (!host) return { stop: () => undefined };
  const popover = popoverApp();
  let disposed = false;
  let view = buildToolsView(agentId, { loadState: 'loading' });
  let registry = null;
  const setHostInner = (markup) => {
    const template = document.createElement('template');
    template.innerHTML = markup;
    const next = template.content.firstElementChild;
    host.setAttribute('data-tools-state', next.getAttribute('data-tools-state') ?? 'failed');
    host.innerHTML = next.innerHTML;
  };
  const paint = () => { if (!disposed) setHostInner(agentToolsUiMarkup(view, registry)); };
  const load = async () => {
    try {
      const [storeFile, registryFile] = await Promise.all([api.getWorkspaceFile(STORE_PATH), api.getWorkspaceFile(REGISTRY_PATH)]);
      if (disposed) return;
      registry = JSON.parse(registryFile.content);
      view = buildToolsView(agentId, { store: JSON.parse(storeFile.content), registry });
    } catch {
      view = buildToolsView(agentId, { loadState: 'failed' });
    }
    paint();
  };
  const onClick = (event) => {
    if (!(event.target instanceof Element) || disposed) return;
    const groupButton = event.target.closest('[data-tool-group]');
    if (groupButton) {
      const group = groupModel(view, registry).find((item) => item.id === groupButton.getAttribute('data-tool-group'));
      const right = host.querySelector('[data-testid="agent-tools-right"]');
      if (right) right.innerHTML = groupItemsMarkup(group, registry);
      return;
    }
    const itemButton = event.target.closest('[data-tool-id]');
    if (itemButton) popover.show(indexTools(registry)[itemButton.getAttribute('data-tool-id')], itemButton, false);
  };
  const onPointerOver = (event) => {
    if (!(event.target instanceof Element) || disposed) return;
    const button = event.target.closest('[data-tool-id]');
    if (button) popover.show(indexTools(registry)[button.getAttribute('data-tool-id')], button, true);
  };
  const onPointerOut = (event) => {
    if (event.target instanceof Element && event.target.closest('[data-tool-id]')) popover.scheduleHoverClose();
  };
  host.addEventListener('click', onClick);
  host.addEventListener('pointerover', onPointerOver);
  host.addEventListener('pointerout', onPointerOut);
  setHostInner(agentToolsPlaceholderMarkup());
  void load();
  return { stop: () => {
    disposed = true;
    host.removeEventListener('click', onClick);
    host.removeEventListener('pointerover', onPointerOver);
    host.removeEventListener('pointerout', onPointerOut);
    popover.hide();
  } };
}
