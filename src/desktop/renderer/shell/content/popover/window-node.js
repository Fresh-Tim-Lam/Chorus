/** T-0052 / D-247: the DOM half of one window — markup, listeners, placement, focus and node lifecycle. */

import { WINDOW, clampPosition } from './geometry.js';
import { popoverMarkup } from './markup.js';
import { createInteractions } from './interactions.js';

const fromMarkup = (html) => {
  const host = document.createElement('div');
  host.innerHTML = html.trim();
  return host.firstElementChild;
};

/**
 * Builds and owns exactly one .cvn-win node for a record. All gestures are delegated to a
 * per-record interactions instance; announcements, activation and hover timing stay on the manager.
 */
export function createWindowNode(record, ctx) {
  let node = null;
  let interactions = null;

  /** Static placement only (open / keyboard / resize end); never called from pointermove. */
  function place(target = record) {
    if (!node) return;
    const state = (target ?? record).state;
    const placed = clampPosition(state.left, state.top, state.width, state.height ?? WINDOW.MIN_HEIGHT, ctx.viewport());
    state.left = placed.left;
    state.top = placed.top;
    Object.assign(node.style, {
      left: `${placed.left}px`,
      top: `${placed.top}px`,
      width: `${placed.width}px`,
      ...(state.height ? { height: `${placed.height}px` } : {}),
    });
    if (node.dataset) node.dataset.dragging = state.dragging ? 'true' : 'false';
  }

  function focusHead() {
    const head = node?.querySelector?.('[data-testid="cvn-head"]');
    if (typeof head?.focus === 'function') {
      head.focus();
      record.returnFocus = true;
    }
  }

  function bind() {
    node.addEventListener('pointerenter', () => ctx.onPointerEnter(record));
    node.addEventListener('pointerleave', () => ctx.onPointerLeave(record));
    node.addEventListener('click', (event) => {
      const button = event.target instanceof Element ? event.target.closest('[data-popover-action]') : null;
      if (button) ctx.onAction(record, button.getAttribute('data-popover-action'));
    });
    interactions = createInteractions(record, {
      node: () => node,
      viewport: ctx.viewport,
      place: (target) => place(target),
      activate: ctx.activate,
      announce: ctx.announce,
      suppressed: () => ctx.suppressed(record),
    });
    interactions.bind(node);
  }

  function build() {
    node = fromMarkup(popoverMarkup(record));
    bind();
    ctx.portal.appendChild(node);
    place();
  }
  build();

  return {
    get node() { return node; },
    place,
    focusHead,
    /** DOM move to the end == topmost; z-index stays in the D-240 band via shell.css. */
    raise() { if (node) ctx.portal.appendChild(node); },
    rerender() {
      interactions?.unbind(node);
      const next = fromMarkup(popoverMarkup(record));
      node?.remove?.();
      ctx.portal.appendChild(next);
      node = next;
      record.node = next; // the manager facade must always expose the current DOM node
      bind();
      place();
    },
    destroy() {
      interactions?.unbind(node);
      node?.remove?.();
      node = null;
      record.node = null;
    },
  };
}
