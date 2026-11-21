/**
 * UI-66 横向-only 容器的滚轮映射：普通 deltaY → scrollLeft。
 *
 * 只给横向-only 容器绑定（工作区条/main tabs/files tabs/breadcrumb 等）。双向 code/table
 * 容器禁止使用本模块。Shift、trackpad deltaX、Ctrl/Cmd+wheel 及无溢出/到边界一律不劫持。
 */
export const HORIZONTAL_WHEEL_SELECTOR = '[data-wheel-x]';

export function normalizeHorizontalWheelDelta(event, element) {
  const page = element?.clientWidth || 800;
  const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? page : 1;
  return (event.deltaY ?? 0) * factor;
}

export function attachHorizontalWheel(element) {
  if (!element || typeof element.addEventListener !== 'function') return () => undefined;
  const onWheel = (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey) return;
    if (element.scrollWidth <= element.clientWidth + 1) return;
    if (event.shiftKey) return;
    if (Math.abs(event.deltaX ?? 0) > Math.abs(event.deltaY ?? 0)) return;
    const delta = normalizeHorizontalWheelDelta(event, element);
    if (!delta) return;
    const max = element.scrollWidth - element.clientWidth;
    const next = Math.max(0, Math.min(max, element.scrollLeft + delta));
    if (Math.abs(next - element.scrollLeft) < 1) return;
    event.preventDefault();
    element.scrollLeft = next;
  };
  element.addEventListener('wheel', onWheel, { passive: false });
  return () => element.removeEventListener('wheel', onWheel);
}

/** 给当前 DOM 中带 `data-wheel-x` 的横向容器绑定；返回 cleanup（用于重挂载/测试）。 */
export function bindHorizontalWheelTargets(root = globalThis.document) {
  if (!root || typeof root.querySelectorAll !== 'function') return () => undefined;
  const cleanups = Array.from(root.querySelectorAll(HORIZONTAL_WHEEL_SELECTOR), (element) => attachHorizontalWheel(element));
  return () => { for (const cleanup of cleanups) cleanup(); };
}
