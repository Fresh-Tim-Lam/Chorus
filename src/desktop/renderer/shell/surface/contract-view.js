/** UI-47 Intent Contract Surface：占满主区；业务未实现占位，不伪造确认/评论。 */
import { escapeHtml } from '../../render-utils.js';
import { actions } from '../state/index.js';

const CONTRACT_ID = 'mainstate-ia-v07';

const placeholderMarkup = (title, body) => `<section class="contract-panel" data-contract-panel>
  <header><h2>${escapeHtml(title)}</h2><span class="contract-chip">业务未实现</span></header>
  <p>${escapeHtml(body)}</p>
</section>`;

export function mountContractSurface(host, { store } = {}) {
  if (!host || !store) return null;
  host.hidden = true;
  host.innerHTML = `<div class="contract-surface" data-testid="contract-surface">
    <header class="contract-header">
      <div>
        <span class="contract-eyebrow">Intent Contract · ${escapeHtml(CONTRACT_ID)}</span>
        <h1>Intent Contract</h1>
        <p class="contract-lede">当前只接入 v0.9 外壳：这张表面占满主区，关闭后恢复打开前的 Activity/侧栏与 pages。确认、评论、权限、审计与存储由 Intent 业务定义，尚未接入。</p>
      </div>
      <button class="c-button c-button--secondary" type="button" data-contract-close data-testid="contract-close">返回 pages</button>
    </header>
    <div class="contract-banner" data-testid="contract-unimplemented">
      <strong>业务未实现</strong>
      <span>这里不展示伪造的确认状态或评论；没有业务数据时保持占位。业务规范见 <code>docs/architecture/intent/</code>。</span>
    </div>
    <div class="contract-grid">
      ${placeholderMarkup('确认', 'Intent 确认的事件模型、权限与审计未接入；不显示任何业务确认状态。')}
      ${placeholderMarkup('评论', 'Intent 评论的存储与权限未接入；不显示伪造评论。')}
      ${placeholderMarkup('业务 API', '当前无 Intent 业务 API；本表面只呈现入口与占位。')}
    </div>
  </div>`;
  host.querySelector('[data-contract-close]')?.addEventListener('click', () => store.dispatch(actions.closeContract()));
  return { host };
}
