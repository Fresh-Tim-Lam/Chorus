/** UI-47 Surface 控制器：IC 开关 Contract、隐藏/恢复 pages；A6 导航由 ShellState 先返回 pages。 */
import { actions, surface } from '../state/index.js';
import { mountContractSurface } from './contract-view.js';

export function mountSurfaceController({ store, mainPanes, contractHost }) {
  if (!store || !mainPanes || !contractHost) return null;
  const icButton = document.querySelector('[data-surface-contract]');
  mountContractSurface(contractHost, { store });
  const render = () => {
    const open = surface(store.getState()).kind === 'contract';
    mainPanes.hidden = open;
    contractHost.hidden = !open;
    icButton?.classList.toggle('is-active', open);
    icButton?.setAttribute('aria-pressed', String(open));
    document.querySelector('.shell')?.setAttribute('data-surface', open ? 'contract' : 'pages');
  };
  icButton?.addEventListener('click', () => {
    const open = surface(store.getState()).kind === 'contract';
    store.dispatch(open ? actions.closeContract() : actions.openContract());
  });
  store.subscribe(render);
  render();
  return { render };
}
