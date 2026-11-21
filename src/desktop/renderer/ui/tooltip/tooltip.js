/** 共享自定义 tooltip（无原生 title）：hover/focus 显示 data-tooltip 全文。 */
const TOOLTIP_ID = 'chorus-tooltip';
let mounted = false;

export function mountTooltips(doc = globalThis.document) {
  if (mounted || !doc?.body) return () => undefined;
  mounted = true;
  const host = doc.createElement('div');
  host.className = 'c-tooltip';
  host.id = TOOLTIP_ID;
  host.setAttribute('role', 'tooltip');
  host.hidden = true;
  doc.body.append(host);
  let current = null;

  const hide = () => {
    host.hidden = true;
    host.textContent = '';
    if (current) current.removeAttribute('aria-describedby');
    current = null;
  };
  const show = (target) => {
    const text = target?.getAttribute('data-tooltip');
    if (!text) { hide(); return; }
    if (current && current !== target) current.removeAttribute('aria-describedby');
    current = target;
    target.setAttribute('aria-describedby', TOOLTIP_ID);
    host.textContent = text;
    host.hidden = false;
    const anchor = target.getBoundingClientRect();
    const box = host.getBoundingClientRect();
    const left = Math.min(Math.max(8, anchor.left), Math.max(8, window.innerWidth - box.width - 8));
    let top = anchor.bottom + 6;
    if (top + box.height > window.innerHeight - 8) top = Math.max(8, anchor.top - box.height - 6);
    host.style.left = `${left}px`;
    host.style.top = `${top}px`;
  };
  const targetFrom = (event) => (event.target instanceof Element ? event.target.closest('[data-tooltip]') : null);
  const onPointerOver = (event) => { const target = targetFrom(event); if (target) show(target); };
  const onPointerOut = (event) => { const target = targetFrom(event); if (target && !target.contains(event.relatedTarget)) hide(); };
  const onFocusIn = (event) => { const target = targetFrom(event); if (target) show(target); };
  const onFocusOut = (event) => { const target = targetFrom(event); if (target) hide(); };
  doc.addEventListener('pointerover', onPointerOver);
  doc.addEventListener('pointerout', onPointerOut);
  doc.addEventListener('focusin', onFocusIn);
  doc.addEventListener('focusout', onFocusOut);
  return () => {
    doc.removeEventListener('pointerover', onPointerOver);
    doc.removeEventListener('pointerout', onPointerOut);
    doc.removeEventListener('focusin', onFocusIn);
    doc.removeEventListener('focusout', onFocusOut);
    host.remove();
    mounted = false;
  };
}
