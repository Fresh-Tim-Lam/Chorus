/** Dev annotator 批注板拖动/位置记忆（task-78）：只操作 shadow 内的 wrap/bar。 */
import { POS_KEY } from './dev-annotator-model.js';

export function enableBoardDrag({ wrap, bar, storage }) {
  const clamp = (left, top) => ({
    left: Math.max(4, Math.min(Math.max(4, window.innerWidth - (wrap.offsetWidth || 380) - 4), left)),
    top: Math.max(4, Math.min(Math.max(4, window.innerHeight - (wrap.offsetHeight || 48) - 4), top)),
  });
  const apply = (position) => {
    if (!position) {
      Object.assign(wrap.style, { left: '', top: '', right: '18px', bottom: '18px' });
      return;
    }
    const point = clamp(Number(position.left) || 0, Number(position.top) || 0);
    Object.assign(wrap.style, { left: `${point.left}px`, top: `${point.top}px`, right: 'auto', bottom: 'auto' });
  };
  try { apply(JSON.parse(storage.getItem(POS_KEY) || 'null')); } catch { apply(null); }

  let drag = null;
  bar.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.target.closest('button')) return;
    const rect = wrap.getBoundingClientRect();
    drag = { dx: event.clientX - rect.left, dy: event.clientY - rect.top };
    wrap.classList.add('is-dragging');
    bar.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });
  bar.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const point = clamp(event.clientX - drag.dx, event.clientY - drag.dy);
    Object.assign(wrap.style, { left: `${point.left}px`, top: `${point.top}px`, right: 'auto', bottom: 'auto' });
  });
  const end = () => {
    if (!drag) return;
    drag = null;
    wrap.classList.remove('is-dragging');
    try { storage.setItem(POS_KEY, JSON.stringify({ left: parseInt(wrap.style.left, 10) || 0, top: parseInt(wrap.style.top, 10) || 0 })); } catch { /* ignore */ }
  };
  bar.addEventListener('pointerup', end);
  bar.addEventListener('pointercancel', end);
  bar.addEventListener('dblclick', (event) => {
    if (event.target.closest('button')) return;
    try { storage.removeItem(POS_KEY); } catch { /* ignore */ }
    apply(null);
  });
}
