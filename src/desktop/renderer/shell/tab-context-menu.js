/** UI-31 页签右键菜单：分栏/关闭/关闭其他/关闭右侧；无可见分栏按钮。 */
export function mountTabContextMenu(onAction, onClose = () => undefined) {
  const element = document.createElement('div');
  element.className = 'tab-context-menu';
  element.dataset.testid = 'tab-context-menu';
  element.setAttribute('role', 'menu');
  element.hidden = true;
  document.body.append(element);
  let current = null;

  const close = () => {
    if (element.hidden) return;
    element.hidden = true;
    current = null;
    document.removeEventListener('pointerdown', onOutside, true);
    document.removeEventListener('keydown', onKeydown, true);
    window.removeEventListener('resize', close);
    onClose();
  };
  const onOutside = (event) => {
    if (!(event.target instanceof Node) || element.contains(event.target)) return;
    close();
  };
  const onKeydown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      const anchor = current?.anchor;
      close();
      anchor?.focus?.();
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const items = Array.from(element.querySelectorAll('[data-menu-action]:not(:disabled)'));
    if (items.length === 0) return;
    event.preventDefault();
    const index = items.indexOf(document.activeElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[next]?.focus();
  };
  const item = (action, label, options = {}) => `<button class="tab-context-item" type="button" role="menuitem" data-menu-action="${action}" ${options.disabled ? 'disabled' : ''}${options.title ? ` title="${options.title}"` : ''}>${label}</button>`;

  const open = (context) => {
    close();
    current = context;
    const hasSplit = context.split === true;
    const splitItem = hasSplit
      ? item('close-split', '关闭右侧分栏', { disabled: context.canCloseSplit === false, title: context.canCloseSplit === false ? '合并后超过 10 个页签' : '' })
      : item('split', '在右侧分栏', { disabled: context.canSplit === false, title: context.canSplit === false ? (context.narrow ? '窗口太窄（<900px）' : '没有可移动的页签') : '' });
    element.innerHTML = `${splitItem}<div class="tab-context-separator" role="separator"></div>${item('close', '关闭')}${item('close-others', '关闭其他页签')}${item('close-right-tabs', '关闭右侧页签')}`;
    element.hidden = false;
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const left = Math.max(6, Math.min(context.x, window.innerWidth - width - 6));
    const top = Math.max(6, Math.min(context.y, window.innerHeight - height - 6));
    element.style.left = `${left}px`;
    element.style.top = `${top}px`;
    document.addEventListener('pointerdown', onOutside, true);
    document.addEventListener('keydown', onKeydown, true);
    window.addEventListener('resize', close);
    element.querySelector('[data-menu-action]:not(:disabled)')?.focus();
  };

  element.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-menu-action]') : null;
    if (!target || !current) return;
    const action = target.getAttribute('data-menu-action');
    const context = current;
    close();
    onAction?.(action, context);
  });

  return { element, open, close, destroy: () => { close(); element.remove(); } };
}
