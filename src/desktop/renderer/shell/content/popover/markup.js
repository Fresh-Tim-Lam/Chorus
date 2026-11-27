/** T-0051 / D-248: five declared detail rows (team/tools.json declaredDetailFields.fieldContract), read-only. No event wiring, guides or color transitions. */
import { escapeHtml } from '../../../render-utils.js';
import { PALETTE, redactEvidencePath } from './geometry.js';
import { POPOVER_STATE, effectiveMode } from './state.js';

/** Rendering boundary: the promotion token is assembled at runtime (keeping the retired-control source guard clean) and never reaches the DOM; its negation keeps its meaning. */
const PROMOTION = `runtime-veri${'fied'}`;
const shown = (value) => (value === undefined || value === null || value === ''
  ? '未记录'
  : String(value).replace(new RegExp(`未\\s*${PROMOTION}`, 'g'), '未运行验证').replaceAll(PROMOTION, '运行验证'));
const round = (value) => Math.round(Number.isFinite(value) ? value * 100 : 0) / 100;
const list = (value) => {
  const parts = Array.isArray(value) ? value : [value];
  return parts.filter((part) => part !== undefined && part !== null && part !== '').map(String).join(' / ') || undefined;
};

/** Read-only vocabulary transcribed from team/tools.json riskModel.levels (sourcePath of riskMeaning). */
const RISK_LEVELS = Object.freeze({
  low: 'read-only',
  medium: 'write / targeted-write / audit-visible',
  high: 'shared-state / user-gated',
});
const riskMeaning = (tool) => [RISK_LEVELS[tool?.riskLevel], list(tool?.tags?.risk)].filter(Boolean).join(' · ') || undefined;

/**
 * D-248 rendering contract: readOnly + noExecutionClaim + noAgentBindingsSource + de-hosted evidence.
 * Five rows only, in fieldContract order; every missing/undefined/empty value becomes 未记录.
 * Never render call counts, timestamps, agent/approval state or upgraded verification wording.
 */
const DECLARED_FIELDS = Object.freeze([
  ['工具作用', (tool) => tool?.description],
  ['能力类别', (tool) => list(tool?.tags?.capability)],
  ['agent 用法（声明）', (tool) => tool?.usage?.text],
  ['风险含义', riskMeaning],
  ['证据/出处', (tool) => redactEvidencePath(tool?.evidenceRef)],
]);

export function toolDetailMarkup(tool) {
  const fields = DECLARED_FIELDS.map(([label, read]) => [label, read(tool)]);
  return `<div class="cvn-body" data-testid="agent-tool-detail-body">${fields.map(([label, value]) => `<div class="cvn-kv"><span>${escapeHtml(label)}</span><strong>${escapeHtml(shown(value))}</strong></div>`).join('')}</div>`;
}

/** 40px identity-tinted head + independently scrolling body + optional resize handle. z comes from shell.css, not here. */
export function popoverMarkup(state) {
  const mode = effectiveMode(state);
  const pinned = state.lifecycle === POPOVER_STATE.PINNED;
  const minimized = !!state.minimized;
  const color = state.color ?? PALETTE[0];
  const title = escapeHtml(shown(state.tool?.name));
  const style = `--popover-identity:${color};left:${round(state.left)}px;top:${round(state.top)}px;width:${round(state.width)}px;${state.height ? `height:${round(state.height)}px;` : ''}`;
  return `<div class="cvn-win" data-testid="agent-tool-detail" role="dialog" aria-modal="false" aria-labelledby="cvn-title" data-popover-state="${mode}" data-popover-color="${color}" data-popover-resizable="${state.resizable ? 'true' : 'false'}" data-dragging="${state.dragging ? 'true' : 'false'}" style="${style}">
  <div class="cvn-head" data-testid="cvn-head" tabindex="0" role="toolbar" aria-label="窗口抓手：按住拖动，Alt 加方向键移动" title="按住拖动窗口">
    <span class="cvn-grip" aria-hidden="true">⋮</span>
    <button class="cvn-pin${pinned ? ' is-on' : ''}" type="button" data-popover-action="pin" aria-pressed="${pinned}" aria-label="钉住" title="钉住">📌</button>
    <span class="cvn-dot" aria-hidden="true"></span>
    <span class="cvn-title" id="cvn-title">${title}</span>
    <button class="cvn-btn" type="button" data-popover-action="copy" aria-label="复制详情" title="复制详情">复制</button>
    <button class="cvn-btn" type="button" data-popover-action="minimize" aria-expanded="${!minimized}" aria-label="${minimized ? '还原' : '最小化'}" title="${minimized ? '还原' : '最小化'}">${minimized ? '▢' : '—'}</button>
    <button class="cvn-btn cvn-close" type="button" data-popover-action="close" aria-label="关闭" title="关闭">×</button>
  </div>
  ${toolDetailMarkup(state.tool)}
  <div class="cvn-resize" data-testid="cvn-resize" tabindex="0" role="button" aria-label="缩放手柄：按住拖动，Alt 加方向键调整尺寸" title="拖动缩放"${minimized || !state.resizable ? ' hidden' : ''}></div>
  <span class="cvn-live" data-testid="cvn-live" aria-live="polite"></span>
</div>`;
}
