/** Activity 栏顶部侧栏展缩：仅用户偏好进 store；窄窗 forced 只派生 DOM。 */
import { icon } from '../ui/primitives.js';
import { mountTooltips } from '../ui/tooltip/tooltip.js';

export const SIDEBAR_FORCED_MEDIA = '(max-width: 899px)';

export function sidebarToggleState(collapsed = false, forced = false) {
  const effective = Boolean(collapsed || forced);
  const label = forced ? '窄窗自动折叠' : effective ? '展开左栏' : '折叠左栏';
  return { collapsed: effective, expanded: !effective, forced: Boolean(forced), label };
}

export function mountSidebarToggle({ toggle, shell, getCollapsed = () => false, media = globalThis.window?.matchMedia?.(SIDEBAR_FORCED_MEDIA), onToggle = () => undefined, onExpandFocus = () => undefined, onToast = () => undefined } = {}) {
  if (!toggle || !shell) return null;
  mountTooltips();
  const iconNode = toggle.querySelector('[data-activity-icon="sidebar-toggle"]');
  if (iconNode) iconNode.innerHTML = icon('layout-collapse', 20);
  let forced = Boolean(media?.matches);
  const state = () => sidebarToggleState(Boolean(getCollapsed()), forced);
  const render = () => {
    forced = Boolean(media?.matches);
    const value = state();
    shell.dataset.sidebar = value.collapsed ? 'collapsed' : 'expanded';
    toggle.setAttribute('aria-expanded', String(value.expanded));
    toggle.setAttribute('aria-disabled', String(value.forced));
    toggle.setAttribute('aria-label', value.label);
    toggle.setAttribute('data-tooltip', value.label);
    toggle.classList.toggle('is-collapsed', value.collapsed);
  };
  const onClick = () => {
    if (!state().forced) {
      onToggle();
      queueMicrotask(() => {
        if (state().collapsed) toggle.focus({ preventScroll: true });
        else onExpandFocus();
      });
      return;
    }
    onToast('窄窗自动折叠；放大窗口后可恢复');
  };
  const onChange = () => render();
  toggle.addEventListener('click', onClick);
  media?.addEventListener?.('change', onChange);
  render();
  return {
    render,
    state: () => state(),
    isCollapsed: () => state().collapsed,
    isForced: () => state().forced,
    destroy: () => { toggle.removeEventListener('click', onClick); media?.removeEventListener?.('change', onChange); },
  };
}
