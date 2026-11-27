/** T-0031 / D-239/D-240 tools UI: two-column overview + Covenant popover orchestrated by content/popover/. */
import { api } from '../../api.js';
import { escapeHtml } from '../../render-utils.js';
import { BINDING_STATE, resolveAgentBindings } from './agent-bindings.js';
import { createPopoverController } from './popover/controller.js';
import { POPOVER_STATE, HOVER_CLOSE_MS } from './popover/state.js';
import { toolDetailMarkup } from './popover/markup.js';

/** Popover vocabulary (D-229/D-236): five words; Covenant `clicked` folds into unpinned. */
export { POPOVER_STATE, HOVER_CLOSE_MS, toolDetailMarkup, createPopoverController };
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

let app = null;
let mountSeq = 0;
/** One portal / one manager for the whole running process; pane teardown never removes it (Q2 stays OPEN). */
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
  // ADR §18.1-M1: the ONLY test seam — a read-only accessor to the one facade, zero business logic,
  // never a second manager. Installed only for the L5 Electron harness URL (chorusTest=1).
  if (typeof window !== 'undefined' && window.location?.search?.includes('chorusTest=1') && !window.__CHORUS_POPOVER__) {
    window.__CHORUS_POPOVER__ = () => popover;
  }
  /** M2: a process-monotonic owner id scopes every window this mount opens to its own teardown. */
  const ownerId = `tools:${agentId}:${++mountSeq}`;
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
    if (itemButton) {
      const toolId = itemButton.getAttribute('data-tool-id');
      popover.open({ toolId, tool: indexTools(registry)[toolId], trigger: itemButton, intent: 'click', ownerId });
    }
  };
  /** D-244: a persistent window owns the screen; unrelated hover intent is ignored end to end. */
  const onPointerOver = (event) => {
    if (!(event.target instanceof Element) || disposed || popover.isPersistent()) return;
    const button = event.target.closest('[data-tool-id]');
    if (button) {
      const toolId = button.getAttribute('data-tool-id');
      popover.open({ toolId, tool: indexTools(registry)[toolId], trigger: button, intent: 'hover', ownerId });
    }
  };
  const onPointerOut = (event) => {
    if (event.target instanceof Element && event.target.closest('[data-tool-id]') && !popover.isPersistent()) popover.scheduleHoverClose(ownerId);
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
    // M2: no global hide(); collect only this mount's windows by ownerId.
    popover.closeByOwner(ownerId);
  } };
}
