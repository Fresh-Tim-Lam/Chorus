/** T-0052 / D-247: one window's pointer/keyboard gestures. Frame-boundary commits write only this window's box. */

import {
  WINDOW, dragPosition, resizeSize, keyboardDelta, moveByKeyboard, resizeByKeyboard,
} from './geometry.js';
import { createFrameScheduler } from './frame.js';

const point = (event) => ({ x: event.clientX, y: event.clientY });
const isControl = (target) => target instanceof Element && !!target.closest('button,input,textarea,select');

/** Snapshots are taken once at pointerdown; no layout read ever enters the frame path. */
export function createInteractions(record, ctx) {
  const node = () => ctx.node();
  const size = () => ({ width: record.state.width, height: record.state.height ?? WINDOW.MIN_HEIGHT });
  let drag = null;
  let resize = null;

  const frame = createFrameScheduler((value) => {
    if (value.kind === 'drag' && drag) commitDrag(value.point);
    else if (value.kind === 'resize' && resize) commitResize(value.point);
  });
  record.frame = frame;

  function beginPointer(event) {
    if (event.button !== 0 || ctx.suppressed() || isControl(event.target)) return null;
    ctx.activate(record.id);
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    return {
      id: event.pointerId,
      element: event.currentTarget,
      start: point(event),
      origin: { left: record.state.left, top: record.state.top, width: record.state.width, height: record.state.height ?? WINDOW.MIN_HEIGHT },
      viewport: ctx.viewport(),
      moved: false,
    };
  }

  function commitDrag(position) {
    const current = node();
    if (!current || !drag) return;
    const result = dragPosition(drag.start, position, drag.origin, size(), drag.viewport);
    if (!result.moved) return;
    if (!drag.moved) {
      drag.moved = true;
      record.state.dragging = true;
      if (current.dataset) current.dataset.dragging = 'true';
    }
    record.state.left = result.left;
    record.state.top = result.top;
    current.style.left = `${result.left}px`;
    current.style.top = `${result.top}px`;
  }

  function commitResize(position) {
    const current = node();
    if (!current || !resize) return;
    const anchor = { left: resize.origin.left, top: resize.origin.top };
    const result = resizeSize(resize.start, position, resize.origin, anchor, resize.viewport);
    if (!result.moved) return;
    resize.moved = true;
    Object.assign(record.state, { width: result.width, height: result.height, left: result.left, top: result.top });
    Object.assign(current.style, {
      width: `${result.width}px`, height: `${result.height}px`,
      left: `${result.left}px`, top: `${result.top}px`,
    });
  }

  const onHeadPointerDown = (event) => { const next = beginPointer(event); if (next) drag = next; };
  const onHeadPointerMove = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    event.stopPropagation();
    frame.schedule({ kind: 'drag', point: point(event) });
  };
  const onResizePointerDown = (event) => { const next = beginPointer(event); if (next) resize = next; };
  const onResizePointerMove = (event) => {
    if (!resize || event.pointerId !== resize.id) return;
    event.stopPropagation();
    frame.schedule({ kind: 'resize', point: point(event) });
  };

  function endDrag(event) {
    if (!drag || (event && event.pointerId !== undefined && event.pointerId !== drag.id)) return;
    frame.flush();
    if (drag.element?.hasPointerCapture?.(drag.id)) drag.element.releasePointerCapture(drag.id);
    if (drag.moved) {
      record.state.suppressedUntil = Date.now() + WINDOW.SUPPRESS_MS;
      record.state.dragging = false;
      const current = node();
      if (current?.dataset) current.dataset.dragging = 'false';
      ctx.announce('窗口已移动');
    }
    drag = null;
  }

  function endResize(event) {
    if (!resize || (event && event.pointerId !== undefined && event.pointerId !== resize.id)) return;
    frame.flush();
    if (resize.element?.hasPointerCapture?.(resize.id)) resize.element.releasePointerCapture(resize.id);
    if (resize.moved) {
      record.state.suppressedUntil = Date.now() + WINDOW.SUPPRESS_MS;
      ctx.announce(`窗口尺寸 ${Math.round(record.state.width)}×${Math.round(record.state.height)}`);
    }
    resize = null;
  }

  function onHeadKeyDown(event) {
    const delta = keyboardDelta(event);
    if (!delta) return;
    event.preventDefault();
    event.stopPropagation();
    const next = moveByKeyboard({ left: record.state.left, top: record.state.top }, delta, size(), ctx.viewport());
    if (next.left === record.state.left && next.top === record.state.top) return;
    Object.assign(record.state, { left: next.left, top: next.top, suppressedUntil: Date.now() + WINDOW.SUPPRESS_MS });
    ctx.place(record);
    ctx.announce('窗口已移动');
  }

  function onResizeKeyDown(event) {
    const delta = keyboardDelta(event);
    if (!delta) return;
    event.preventDefault();
    event.stopPropagation();
    const next = resizeByKeyboard(size(), delta, { left: record.state.left, top: record.state.top }, ctx.viewport());
    if (next.width === record.state.width && next.height === record.state.height) return;
    Object.assign(record.state, {
      width: next.width, height: next.height, left: next.left, top: next.top,
      suppressedUntil: Date.now() + WINDOW.SUPPRESS_MS,
    });
    ctx.place(record);
    ctx.announce(`窗口尺寸 ${Math.round(record.state.width)}×${Math.round(record.state.height)}`);
  }

  const bindings = [
    ['pointerdown', onHeadPointerDown], ['pointermove', onHeadPointerMove], ['pointerup', endDrag],
    ['pointercancel', endDrag], ['lostpointercapture', endDrag], ['keydown', onHeadKeyDown],
  ];
  const resizeBindings = [
    ['pointerdown', onResizePointerDown], ['pointermove', onResizePointerMove], ['pointerup', endResize],
    ['pointercancel', endResize], ['lostpointercapture', endResize], ['keydown', onResizeKeyDown],
  ];

  return {
    bind(root) {
      const head = root?.querySelector?.('[data-testid="cvn-head"]');
      const handle = root?.querySelector?.('[data-testid="cvn-resize"]');
      for (const [type, handler] of bindings) head?.addEventListener?.(type, handler);
      for (const [type, handler] of resizeBindings) handle?.addEventListener?.(type, handler);
    },
    unbind(root) {
      const head = root?.querySelector?.('[data-testid="cvn-head"]');
      const handle = root?.querySelector?.('[data-testid="cvn-resize"]');
      for (const [type, handler] of bindings) head?.removeEventListener?.(type, handler);
      for (const [type, handler] of resizeBindings) handle?.removeEventListener?.(type, handler);
      frame.cancel();
      drag = null;
      resize = null;
    },
    get pending() { return frame.pending; },
  };
}
