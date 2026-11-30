/** T-0061 / D-255+D-256: single-container accordion tools + read-only popover orchestration. */
import { api } from '../../api.js';
import { escapeHtml } from '../../render-utils.js';
import { BINDING_STATE, resolveAgentBindings } from './agent-bindings.js';
import { createPopoverController } from './popover/controller.js';
import { POPOVER_STATE, HOVER_CLOSE_MS } from './popover/state.js';
import { toolDetailMarkup } from './popover/markup.js';
import { deriveCapabilityCategoryDisplay } from './popover/tools/capability.js';
import {
  indexTools, groupModel, groupItemsMarkup, createAccordionState,
  accordionMarkup, toggleGroup, focusSnapshot, restoreFocus,
} from './popover/tools/accordion.js';

export {
  POPOVER_STATE, HOVER_CLOSE_MS, toolDetailMarkup, createPopoverController, groupModel, groupItemsMarkup,
};
/** Popover vocabulary (D-229/D-236): five words; `clicked` folds into unpinned. */
const STORE_PATH = 'team/agent-bindings.json';
const REGISTRY_PATH = 'team/tools.json';
const shown = (value) => (value === undefined || value === null || value === '' ? '未记录' : String(value));

/** Resolve with injected snapshots; no DOM, no write path, no runtime-verified claim. */
export function buildToolsView(agentId, { store, registry, loadState = 'ready' } = {}) {
  return resolveAgentBindings({ agent: { id: agentId }, store, registry, loadState });
}

/** D-234: group count = top-level buttons; item count = ALL resolved leaves, id-deduped. */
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
const shell = (state, label, body) => `<section class="agent-tools" data-testid="agent-tools" data-tools-state="${escapeHtml(state)}" tabindex="-1"><header class="detail-subhead"><h2>Tools</h2><span class="content-note" data-testid="agent-tools-note">${escapeHtml(label)}</span></header>${body}</section>`;

/** One container: present state renders top-level group/tool buttons; all four states stay honest. */
export function agentToolsUiMarkup(view, registry) {
  const label = countLabel(view, registry);
  let body = '';
  if (view.state === BINDING_STATE.PRESENT) body = accordionMarkup(groupModel(view, registry), registry, createAccordionState());
  else if (view.state === BINDING_STATE.EXPLICIT_NONE) body = emptyMarkup('agent-tools-empty', '未声明可调用 tools');
  else if (view.state === BINDING_STATE.UNKNOWN) body = emptyMarkup('agent-tools-reason', shown(view.message));
  else body = emptyMarkup('agent-tools-failed', shown(view.message));
  return shell(view.state, label, body);
}

/** Initial pane markup before the authoritative snapshots are read. */
export function agentToolsPlaceholderMarkup() {
  return shell('failed', '工具读取中…', emptyMarkup('agent-tools-failed', '工具读取中…'));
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
  let expanded = createAccordionState();
  const setHostInner = (markup) => {
    const snapshot = focusSnapshot(host);
    const template = document.createElement('template');
    template.innerHTML = markup;
    const next = template.content.firstElementChild;
    host.setAttribute('data-tools-state', next.getAttribute('data-tools-state') ?? 'failed');
    host.innerHTML = next.innerHTML;
    restoreFocus(host, snapshot);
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
    expanded = createAccordionState();
    paint();
  };
  /** D-255 / R37: compute the renderer-only label at BOTH popover.open boundaries (click + hover). */
  const openDetail = (button, intent) => {
    const toolId = button.getAttribute('data-tool-id');
    const tool = indexTools(registry)[toolId];
    popover.open({
      toolId, tool, trigger: button, intent, ownerId,
      capabilityCategoryDisplay: deriveCapabilityCategoryDisplay(tool, registry),
    });
  };
  const onClick = (event) => {
    if (!(event.target instanceof Element) || disposed) return;
    const groupButton = event.target.closest('[data-tool-group]');
    if (groupButton) { toggleGroup(host, expanded, groupButton.getAttribute('data-tool-group')); return; }
    const itemButton = event.target.closest('[data-tool-id]');
    if (itemButton) openDetail(itemButton, 'click');
  };
  /** D-244: a persistent window owns the screen; unrelated hover intent is ignored end to end.
      D-274: and while any window is being dragged, hover intent must not start at all. */
  const onPointerOver = (event) => {
    if (!(event.target instanceof Element) || disposed || popover.isPersistent() || popover.isDragging()) return;
    const button = event.target.closest('[data-tool-id]');
    if (button) openDetail(button, 'hover');
  };
  const onPointerOut = (event) => {
    if (event.target instanceof Element && event.target.closest('[data-tool-id]') && !popover.isPersistent() && !popover.isDragging()) popover.scheduleHoverClose(ownerId);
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
