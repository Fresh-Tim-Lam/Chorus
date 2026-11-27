/** T-0040: Covenant window markup (§2/§6) and the read-only detail body. No event wiring here. */
import { escapeHtml } from '../../../render-utils.js';
import { PALETTE, Z_INDEX, headGradient, redactEvidencePath } from './geometry.js';
import { POPOVER_STATE, effectiveMode } from './state.js';

const shown = (value) => (value === undefined || value === null || value === '' ? '未记录' : String(value));
const round = (value) => Math.round(Number.isFinite(value) ? value * 100 : 0) / 100;

/** Read-only provable fields only; missing values render 未记录, evidence paths are de-hosted. */
export function toolDetailMarkup(tool) {
  const verification = tool?.verification === 'declared' ? 'declared（声明，非运行验证）' : undefined;
  const fields = [
    ['id', tool?.id], ['名称', tool?.name], ['类别', tool?.kind], ['粒度', tool?.granularity],
    ['风险', tool?.riskLevel], ['验证', verification], ['证据出处', redactEvidencePath(tool?.evidenceRef)],
  ];
  return `<div class="cvn-body" data-testid="agent-tool-detail-body">${fields.map(([label, value]) => `<div class="cvn-kv"><span>${escapeHtml(label)}</span><strong>${escapeHtml(shown(value))}</strong></div>`).join('')}</div>`;
}

/** Full window: 38px gradient header + independently scrolling body + optional resize handle. */
export function popoverMarkup(state) {
  const mode = effectiveMode(state);
  const pinned = state.lifecycle === POPOVER_STATE.PINNED;
  const minimized = !!state.minimized;
  const color = state.color ?? PALETTE[0];
  const headBg = headGradient(color) ?? '#f8fafc';
  const title = escapeHtml(shown(state.tool?.name));
  const style = `--cvn-accent:${color};--cvn-head-bg:${headBg};left:${round(state.left)}px;top:${round(state.top)}px;width:${round(state.width)}px;${state.height ? `height:${round(state.height)}px;` : ''}z-index:${state.dragging ? Z_INDEX.DRAGGING : Z_INDEX.POPOVER}`;
  return `<div class="cvn-win" data-testid="agent-tool-detail" role="dialog" aria-modal="false" aria-labelledby="cvn-title" data-popover-state="${mode}" data-popover-color="${color}" data-popover-resizable="${state.resizable ? 'true' : 'false'}" data-dragging="${state.dragging ? 'true' : 'false'}" style="${style}">
  <div class="cvn-head" data-testid="cvn-head" tabindex="0" role="toolbar" aria-label="窗口抓手：按住拖动，Alt 加方向键移动" title="按住拖动窗口">
    <span class="cvn-grip" aria-hidden="true"></span>
    <button class="cvn-pin${pinned ? ' is-on' : ''}" type="button" data-popover-action="pin" aria-pressed="${pinned}" aria-label="钉住" title="钉住">📌</button>
    <span class="cvn-dot" aria-hidden="true"></span>
    <span class="cvn-title" id="cvn-title">${title}</span>
    <button class="cvn-btn${state.verified ? ' is-on' : ''}" type="button" data-popover-action="verify" aria-pressed="${!!state.verified}" aria-label="核验" title="核验">核验</button>
    <button class="cvn-btn" type="button" data-popover-action="copy" aria-label="复制详情" title="复制详情">复制</button>
    <button class="cvn-btn" type="button" data-popover-action="minimize" aria-expanded="${!minimized}" aria-label="${minimized ? '还原' : '最小化'}" title="${minimized ? '还原' : '最小化'}">${minimized ? '▢' : '—'}</button>
    <button class="cvn-btn cvn-close" type="button" data-popover-action="close" aria-label="关闭" title="关闭">×</button>
  </div>
  ${toolDetailMarkup(state.tool)}
  <div class="cvn-resize" data-testid="cvn-resize" tabindex="0" role="button" aria-label="缩放手柄：按住拖动，Alt 加方向键调整尺寸" title="拖动缩放"${minimized || !state.resizable ? ' hidden' : ''}></div>
  <span class="cvn-live" data-testid="cvn-live" aria-live="polite"></span>
</div>`;
}

/** Guide overlay lives at z=49; the line color is set to the active window color by the controller. */
export function guidesMarkup() {
  return '<svg class="cvn-guides" data-testid="cvn-guides" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><line class="cvn-guide-line" data-testid="cvn-guide-line" x1="0" y1="0" x2="0" y2="0" /></svg>';
}
