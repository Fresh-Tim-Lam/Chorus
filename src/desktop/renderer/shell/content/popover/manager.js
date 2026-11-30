/** T-0052 / D-247: the one process-level manager — portal, single live node, registry, lifecycle, focus, cleanup. */

import { WINDOW, pickColor, openPosition } from './geometry.js';
import { HOVER_CLOSE_MS, POPOVER_STATE, createPopoverState, transition, effectiveMode } from './state.js';
import { createIdAllocator, windowIdFor, titleIdFor, smallestFreeSlot } from './ids.js';
import { CAPACITY, createRegistry, isPersistent } from './registry.js';
import { createWindowNode } from './window-node.js';

/**
 * One portal and one aria-live node per manager instance. Production creates exactly one through
 * agent-tools-ui.js's popoverApp() factory guard; tests may create isolated instances.
 */
export function createWindowManager() {
  const portal = document.createElement('div');
  portal.className = 'cvn-portal';
  portal.dataset.testid = 'agent-tool-detail-portal';
  const live = document.createElement('span');
  live.className = 'cvn-live';
  live.dataset.testid = 'cvn-live';
  live.setAttribute?.('aria-live', 'polite');
  portal.appendChild(live);
  document.body.appendChild(portal);

  const registry = createRegistry(CAPACITY);
  const ids = createIdAllocator();

  const viewport = () => ({ width: window.innerWidth, height: window.innerHeight });
  const suppressed = (record) => !!record && record.state.suppressedUntil > Date.now();
  /**
   * D-274: drag is an exclusive gesture. While ANY record is dragging, no window may start a
   * hover preview / replacement / hover-close, and no hover timer may fire. This is manager-wide
   * on purpose: per-record `suppressedUntil` cannot see another window's drag.
   */
  const isDragging = () => registry.list().some((record) => !!record.state.dragging);
  const hoverBlocked = (record) => isDragging() || suppressed(record);
  const announce = (message) => { live.textContent = message; };
  const cancelClose = (record) => {
    if (record?.timer) window.clearTimeout(record.timer);
    if (record) record.timer = null;
  };

  function armHoverClose(record) {
    if (!record || isPersistent(record) || hoverBlocked(record)) return;
    cancelClose(record);
    record.timer = window.setTimeout(() => {
      record.timer = null;
      if (registry.get(record.id) === record && !isPersistent(record) && !hoverBlocked(record)) close(record.id);
    }, HOVER_CLOSE_MS);
  }

  function restoreFocus(record) {
    const trigger = record?.trigger;
    if (record?.returnFocus && trigger?.isConnected !== false && typeof trigger?.focus === 'function') trigger.focus();
  }

  /** Idempotent, single-window teardown: timer, frame, capture, node, registry slot and focus. */
  function close(id) {
    const record = registry.get(id);
    if (!record) return false;
    const wasActive = registry.activeId === id;
    cancelClose(record);
    record.view?.destroy();
    registry.detach(id);
    if (wasActive) restoreFocus(record);
    record.trigger = null;
    return true;
  }

  function closeByOwner(ownerId) {
    const targets = registry.list().filter((record) => record.ownerId === ownerId);
    for (const record of targets) close(record.id);
    if (targets.length) announce(`已关闭 ${targets.length} 个小窗（来源面板已卸载）`);
    return targets.length;
  }

  function activate(id) {
    const record = registry.activate(id);
    if (record) record.view?.raise();
    return !!record;
  }

  function onAction(record, action) {
    if (!registry.has(record.id)) return;
    cancelClose(record);
    if (action === 'close') { close(record.id); return; }
    if (action === 'copy') {
      const text = record.view?.node?.querySelector?.('[data-testid="agent-tool-detail-body"]')?.textContent ?? '';
      if (globalThis.navigator?.clipboard?.writeText) void globalThis.navigator.clipboard.writeText(text).catch(() => undefined);
      announce('已复制详情');
      return;
    }
    if (action === 'pin' || action === 'minimize') {
      // D-253: isControl() short-circuits beginPointer(), so a control click on a
      // background window never activates it. Activate explicitly before rerender()
      // re-appends the node; otherwise DOM order drifts from registry.order/activeId
      // and Esc / outside-click target the wrong window.
      activate(record.id);
      record.state = transition(record.state, action === 'pin' ? 'pin' : 'minimize');
      record.view?.rerender();
      if (record.returnFocus) record.view?.focusHead();
      if (effectiveMode(record.state) === POPOVER_STATE.HOVER) armHoverClose(record);
    }
  }

  const ctx = {
    portal,
    viewport,
    suppressed,
    isDragging,
    activate,
    announce,
    onAction,
    /** D-274: entering any window during a drag must not cancel/replace/close anything. */
    onPointerEnter: (record) => { if (!isDragging()) cancelClose(record); },
    onPointerLeave: (record) => armHoverClose(record),
  };

  /** ADR §5.2 decision ladder; every rejection is a deterministic result with no DOM/state mutation. */
  function open(params = {}) {
    const { tool, trigger, intent = 'click', ownerId, forceNew = false, replaceId, capabilityCategoryDisplay } = params;
    if (!tool) return { ok: false, reason: 'no-tool' };
    const toolId = String(params.toolId ?? tool.id ?? '');
    if (replaceId && !registry.has(replaceId)) return { ok: false, reason: 'no-such-id' };
    // D-274: while any window is being dragged, hover intent is refused before any DOM/state
    // mutation — no preview creation, no preview recycling, no replacement. Click intent is
    // unaffected, and the dragged window itself is never closed or pinned here.
    if (intent === 'hover' && isDragging()) return { ok: false, reason: 'dragging' };

    // 2. Dedup activation (unless the caller explicitly asked for a new instance).
    if (!forceNew) {
      const existing = registry.findByToolId(toolId);
      if (existing) {
        // N4 / D-252: a minimized target must be restored to its previous lifecycle
        // *in the DOM*, not left as a 42px header with a hidden body. State restore is
        // not view restore: rerender() rebuilds data-popover-state / aria-expanded /
        // the body and resize handle before activate() moves the fresh node to the top.
        if (existing.state.minimized) {
          existing.state = transition(existing.state, 'minimize');
          existing.view?.rerender();
        }
        // D-255: a dedupe activation refreshes the renderer-only label before rerender/raise.
        if (capabilityCategoryDisplay !== undefined && existing.capabilityCategoryDisplay !== capabilityCategoryDisplay) {
          existing.capabilityCategoryDisplay = capabilityCategoryDisplay;
          existing.view?.rerender();
        }
        activate(existing.id);
        if (intent === 'click') existing.view?.focusHead();
        if (intent === 'hover') armHoverClose(existing);
        return { ok: true, action: 'activated', id: existing.id };
      }
    }

    // 3. D-244: hover never touches a persistent window; only one transient preview may exist.
    if (intent === 'hover') {
      if (registry.hasPersistent()) return { ok: false, reason: 'persistent-owned' };
      const preview = registry.transient()[0];
      if (preview) {
        if (preview.toolId === toolId) {
          activate(preview.id);
          armHoverClose(preview);
          return { ok: true, action: 'activated', id: preview.id };
        }
        close(preview.id); // recycle the unique transient preview only
      }
    }

    // 5c. Explicit caller-selected replacement; never automatic, always announced.
    if (replaceId) {
      close(replaceId);
      announce(`已替换 ${replaceId}`);
    }

    // 4/5. Capacity: reclaim the unique transient preview, else reject without touching anything.
    if (registry.size >= CAPACITY) {
      const preview = registry.transient()[0];
      if (preview) {
        close(preview.id);
        announce('临时预览已让位');
      } else {
        announce('已达 10 个小窗上限，请先关闭一个');
        return { ok: false, reason: 'cap', cap: CAPACITY };
      }
    }

    const ordinal = ids.nextOrdinal(toolId);
    const id = windowIdFor(toolId, ordinal);
    const createSeq = ids.nextCreateSeq();
    const titleId = titleIdFor(id, createSeq);
    const windowOrdinal = smallestFreeSlot(registry.usedSlots(), CAPACITY);
    const color = pickColor(registry.list().map((record) => record.state.color).filter(Boolean));
    const rect = trigger?.getBoundingClientRect?.() ?? null;
    const state = transition(createPopoverState(), 'show', { tool, transient: intent === 'hover', rect, color });
    const placed = openPosition(rect, { width: state.width, height: state.height ?? WINDOW.MIN_HEIGHT }, viewport(), windowOrdinal);
    state.left = placed.left;
    state.top = placed.top;

    const record = {
      id, toolId, ordinal, windowOrdinal, titleId, createSeq, state,
      node: null, view: null, frame: null, timer: null,
      trigger: trigger ?? null, ownerId: ownerId ?? null,
      capabilityCategoryDisplay: capabilityCategoryDisplay ?? null,
      returnFocus: intent === 'click', touchSeq: 0,
    };
    registry.attach(record);
    record.view = createWindowNode(record, ctx);
    record.node = record.view.node;
    if (intent === 'click') record.view.focusHead();
    if (intent === 'hover') armHoverClose(record);
    return { ok: true, action: 'created', id };
  }

  function scheduleHoverClose(ownerId) {
    const target = registry.list().find((record) => (ownerId === undefined || record.ownerId === ownerId) && !isPersistent(record));
    if (target) armHoverClose(target);
  }

  function closeActiveIfCloseable() {
    const id = registry.activeId;
    if (!id) return false;
    if (!registry.isCloseable(id)) { announce('已钉住，未关闭'); return false; }
    return close(id);
  }

  function reclampAll() {
    for (const record of registry.list()) record.view?.place();
  }

  function teardown() {
    for (const record of [...registry.list()]) close(record.id);
    registry.clear();
    portal.remove?.();
  }

  /** Read-only CDP view for the chorusTest=1 bridge: no business logic, no second manager. */
  function snapshot() {
    const list = registry.list();
    return {
      size: registry.size,
      cap: CAPACITY,
      ids: registry.ids(),
      activeId: registry.activeId,
      ordinals: list.map((record) => record.windowOrdinal),
      titleIds: list.map((record) => record.titleId),
      titles: list.map((record) => `${record.state.tool?.name ?? ''} #${record.ordinal}`),
      liveText: live.textContent ?? '',
    };
  }

  return {
    portal,
    open,
    activate,
    close,
    closeByOwner,
    closeActiveIfCloseable,
    scheduleHoverClose,
    reclampAll,
    announce,
    isPersistent: () => registry.hasPersistent(),
    isDragging,
    isCloseable: (id) => registry.isCloseable(id),
    size: () => registry.size,
    ids: () => registry.ids(),
    records: () => registry.list(),
    getRecord: (id) => registry.get(id),
    nodeOf: (id) => registry.get(id)?.node ?? null,
    liveText: () => live.textContent ?? '',
    snapshot,
    teardown,
  };
}
