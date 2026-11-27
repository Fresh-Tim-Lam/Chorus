/** T-0040: DOM orchestration — pointer capture, drag/resize, keyboard, guides, five-state lifecycle. */
import {
  Z_INDEX, WINDOW, PALETTE, clampPosition, dragPosition, resizeSize, keyboardDelta,
  moveByKeyboard, resizeByKeyboard, guideGeometry, pickColor, openPosition,
} from './geometry.js';
import { POPOVER_STATE, HOVER_CLOSE_MS, createPopoverState, effectiveMode, isCloseable, transition } from './state.js';
import { popoverMarkup, guidesMarkup } from './markup.js';

const fromMarkup = (html) => {
  const host = document.createElement('div');
  host.innerHTML = html.trim();
  return host.firstElementChild;
};
const point = (event) => ({ x: event.clientX, y: event.clientY });
const isControl = (target) => target instanceof Element && !!target.closest('button,input,textarea,select');

/** One portal per process; pane teardown never removes it (in-process persistence only, Q2 stays OPEN). */
export function createPopoverController() {
  const portal = document.createElement('div');
  portal.className = 'cvn-portal';
  portal.dataset.testid = 'agent-tool-detail-portal';
  portal.appendChild(fromMarkup(guidesMarkup()));
  document.body.appendChild(portal);

  let state = createPopoverState();
  let windowNode = null;
  let timer = null;
  let drag = null;
  let resize = null;
  const occupied = new Set();
  let lastTrigger = null;
  let returnFocus = false;

  const viewport = () => ({ width: window.innerWidth, height: window.innerHeight });
  const size = () => ({ width: state.width, height: state.height ?? WINDOW.MIN_HEIGHT });
  const line = () => portal.querySelector?.('[data-testid="cvn-guide-line"]') ?? null;
  const suppressed = () => state.suppressedUntil > Date.now();
  const cancelClose = () => { if (timer) window.clearTimeout(timer); timer = null; };
  const announce = (message) => {
    const node = portal.querySelector?.('[data-testid="cvn-live"]');
    if (node) node.textContent = message;
  };

  /** ADR §7.2: click-open moves focus into the header handle; hover-open must not steal focus. */
  const focusHead = () => {
    const head = windowNode?.querySelector?.('[data-testid="cvn-head"]');
    if (typeof head?.focus === 'function') { head.focus(); returnFocus = true; }
  };

  /** Covenant §4.3: a 260ms seal covers hover/click landings at the release point. */
  const scheduleHoverClose = () => {
    if (state.lifecycle !== POPOVER_STATE.HOVER || !state.tool || suppressed()) return;
    cancelClose();
    timer = window.setTimeout(() => {
      if (state.lifecycle === POPOVER_STATE.HOVER && !suppressed()) hide();
    }, HOVER_CLOSE_MS);
  };

  function updateGuides() {
    const guide = line();
    if (!guide) return;
    const geometry = guideGeometry(windowNode?.getBoundingClientRect?.() ?? null, state.rect);
    if (!geometry) { guide.setAttribute?.('visibility', 'hidden'); return; }
    guide.removeAttribute?.('visibility');
    for (const [key, value] of Object.entries(geometry)) guide.setAttribute?.(key, String(value));
    if (guide.style) guide.style.stroke = state.color ?? PALETTE[0];
  }

  function place() {
    if (!windowNode) return;
    const placed = clampPosition(state.left, state.top, state.width, state.height ?? WINDOW.MIN_HEIGHT, viewport());
    state.left = placed.left;
    state.top = placed.top;
    Object.assign(windowNode.style, {
      left: `${placed.left}px`,
      top: `${placed.top}px`,
      width: `${placed.width}px`,
      ...(state.height ? { height: `${placed.height}px` } : {}),
      zIndex: String(state.dragging ? Z_INDEX.DRAGGING : Z_INDEX.POPOVER),
    });
    if (windowNode.dataset) windowNode.dataset.dragging = state.dragging ? 'true' : 'false';
    updateGuides();
  }

  /** Last touched window on top: DOM move to the end, z stays inside the D-240 band. */
  function activate() {
    if (windowNode) portal.appendChild(windowNode);
  }

  function hide() {
    cancelClose();
    if (state.color) occupied.delete(state.color);
    const restore = returnFocus ? lastTrigger : null;
    returnFocus = false;
    lastTrigger = null;
    state = transition(state, 'close');
    windowNode?.remove?.();
    windowNode = null;
    drag = null;
    resize = null;
    if (restore?.isConnected !== false && typeof restore?.focus === 'function') restore.focus();
  }

  function render() {
    if (!state.tool) return;
    windowNode?.remove?.();
    windowNode = fromMarkup(popoverMarkup(state));
    portal.appendChild(windowNode);
    windowNode.addEventListener('pointerenter', () => { if (!suppressed()) cancelClose(); });
    windowNode.addEventListener('pointerleave', scheduleHoverClose);
    windowNode.addEventListener('click', onActionClick);
    const head = windowNode.querySelector?.('[data-testid="cvn-head"]');
    head?.addEventListener('pointerdown', onHeadPointerDown);
    head?.addEventListener('pointermove', onHeadPointerMove);
    head?.addEventListener('pointerup', endDrag);
    head?.addEventListener('pointercancel', endDrag);
    head?.addEventListener('lostpointercapture', endDrag);
    head?.addEventListener('keydown', onHeadKeyDown);
    const handle = windowNode.querySelector?.('[data-testid="cvn-resize"]');
    handle?.addEventListener('pointerdown', onResizePointerDown);
    handle?.addEventListener('pointermove', onResizePointerMove);
    handle?.addEventListener('pointerup', endResize);
    handle?.addEventListener('pointercancel', endResize);
    handle?.addEventListener('lostpointercapture', endResize);
    handle?.addEventListener('keydown', onResizeKeyDown);
    place();
  }

  function onActionClick(event) {
    const button = event.target instanceof Element ? event.target.closest('[data-popover-action]') : null;
    if (!button) return;
    cancelClose();
    const action = button.getAttribute('data-popover-action');
    if (action === 'close') { hide(); return; }
    if (action === 'copy') {
      const text = windowNode?.querySelector?.('[data-testid="agent-tool-detail-body"]')?.textContent ?? '';
      if (globalThis.navigator?.clipboard?.writeText) void globalThis.navigator.clipboard.writeText(text).catch(() => undefined);
      announce('已复制详情');
      return;
    }
    if (['pin', 'minimize', 'verify'].includes(action)) {
      state = transition(state, action === 'pin' ? 'pin' : action === 'minimize' ? 'minimize' : 'verify');
      render();
      if (returnFocus) focusHead(); // node was replaced; keep the handle focused (§7.2)
      if (state.lifecycle === POPOVER_STATE.HOVER) scheduleHoverClose();
    }
  }

  function beginPointer(event) {
    if (event.button !== 0 || suppressed() || isControl(event.target)) return null;
    activate();
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    return {
      id: event.pointerId, element: event.currentTarget, start: point(event),
      origin: { left: state.left, top: state.top, width: state.width, height: state.height }, moved: false,
    };
  }

  /** Header minus controls is the handle; a sub-threshold press is a click, not a move. */
  function onHeadPointerDown(event) {
    const next = beginPointer(event);
    if (next) drag = next;
  }
  function onHeadPointerMove(event) {
    if (!drag || event.pointerId !== drag.id) return;
    event.stopPropagation();
    const result = dragPosition(drag.start, point(event), drag.origin, size(), viewport());
    if (!result.moved) return;
    if (!drag.moved) { drag.moved = true; state.dragging = true; activate(); }
    state.left = result.left;
    state.top = result.top;
    place();
  }
  function endDrag(event) {
    if (!drag || (event && event.pointerId !== undefined && event.pointerId !== drag.id)) return;
    if (drag.element?.hasPointerCapture?.(drag.id)) drag.element.releasePointerCapture(drag.id);
    if (drag.moved) {
      state.suppressedUntil = Date.now() + WINDOW.SUPPRESS_MS;
      state.dragging = false;
      place();
      announce('窗口已移动');
    }
    drag = null;
  }

  function onResizePointerDown(event) {
    const next = beginPointer(event);
    if (next) resize = next;
  }
  function onResizePointerMove(event) {
    if (!resize || event.pointerId !== resize.id) return;
    event.stopPropagation();
    const result = resizeSize(resize.start, point(event), resize.origin, { left: state.left, top: state.top }, viewport());
    if (!result.moved) return;
    resize.moved = true;
    state.width = result.width;
    state.height = result.height;
    state.left = result.left;
    state.top = result.top;
    place();
  }
  function endResize(event) {
    if (!resize || (event && event.pointerId !== undefined && event.pointerId !== resize.id)) return;
    if (resize.element?.hasPointerCapture?.(resize.id)) resize.element.releasePointerCapture(resize.id);
    if (resize.moved) {
      state.suppressedUntil = Date.now() + WINDOW.SUPPRESS_MS;
      announce(`窗口尺寸 ${Math.round(state.width)}×${Math.round(state.height)}`);
    }
    resize = null;
  }

  function onHeadKeyDown(event) {
    const delta = keyboardDelta(event);
    if (!delta) return;
    event.preventDefault();
    event.stopPropagation();
    const next = moveByKeyboard({ left: state.left, top: state.top }, delta, size(), viewport());
    if (next.left === state.left && next.top === state.top) return;
    state.left = next.left;
    state.top = next.top;
    state.suppressedUntil = Date.now() + WINDOW.SUPPRESS_MS;
    place();
    announce('窗口已移动');
  }
  function onResizeKeyDown(event) {
    const delta = keyboardDelta(event);
    if (!delta) return;
    event.preventDefault();
    event.stopPropagation();
    const next = resizeByKeyboard(size(), delta, { left: state.left, top: state.top }, viewport());
    if (next.width === state.width && next.height === state.height) return;
    state.width = next.width;
    state.height = next.height;
    state.left = next.left;
    state.top = next.top;
    state.suppressedUntil = Date.now() + WINDOW.SUPPRESS_MS;
    place();
    announce(`窗口尺寸 ${Math.round(state.width)}×${Math.round(state.height)}`);
  }

  function onDocumentClick(event) {
    if (!state.tool || !(event.target instanceof Element)) return;
    if (event.target.closest('.cvn-win, [data-tool-group], [data-tool-id]')) return;
    if (!isCloseable(state)) return;
    hide();
  }
  function onKeydown(event) {
    if (event.key === 'Escape' && state.tool && isCloseable(state)) hide();
  }
  function onViewport(event) {
    // The body scrolls independently (ADR §2.5/§6): scrolling it must not close the window.
    if (event?.type === 'scroll' && event.target instanceof Element && event.target.closest?.('.cvn-body')) return;
    if (isCloseable(state)) hide();
  }
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('resize', onViewport);
  window.addEventListener('scroll', onViewport, true);

  const show = (tool, trigger, transient = false) => {
    if (!tool) { hide(); return; }
    cancelClose();
    if (state.color) occupied.delete(state.color);
    const color = pickColor(occupied);
    occupied.add(color);
    const rect = trigger?.getBoundingClientRect?.() ?? null;
    const opened = transition(state, 'show', { tool, transient, rect, color });
    const placed = openPosition(rect, size(), viewport(), occupied.size);
    state = { ...opened, color, left: placed.left, top: placed.top };
    lastTrigger = trigger ?? null;
    returnFocus = false;
    render();
    if (!transient) focusHead();
    if (transient) scheduleHoverClose();
  };

  return {
    portal,
    get state() { return { ...state, mode: effectiveMode(state) }; },
    get node() { return windowNode; },
    show, hide, scheduleHoverClose,
  };
}
