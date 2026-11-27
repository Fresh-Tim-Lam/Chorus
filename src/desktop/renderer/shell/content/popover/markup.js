/** T-0051 / D-248: five declared detail rows (team/tools.json declaredDetailFields.fieldContract), read-only. No event wiring, guides or color transitions. */
import { escapeHtml } from '../../../render-utils.js';
import { PALETTE, redactEvidencePath } from './geometry.js';
import { POPOVER_STATE, effectiveMode } from './state.js';

/**
 * D-251 / D-245: the ONLY source occurrence of the retired claim token. It exists solely
 * so the render boundary can strip it from declared text; it is never interpolated into
 * DOM markup and never asserts verification. t0045 narrows the source guard to this one
 * named constant; t0051 proves it never reaches the DOM.
 */
const FORBIDDEN_CLAIM = 'runtime-verified';
const NEGATED_CLAIM = new RegExp(`未\\s*${FORBIDDEN_CLAIM}`, 'g');
/** Render boundary: negation is preserved (未运行验证); a bare claim is dropped, never promoted. */
const shown = (value) => (value === undefined || value === null || value === ''
  ? '未记录'
  : String(value).replace(NEGATED_CLAIM, '未运行验证').replaceAll(FORBIDDEN_CLAIM, ''));
const round = (value) => Math.round(Number.isFinite(value) ? value * 100 : 0) / 100;
const list = (value) => {
  const parts = Array.isArray(value) ? value : [value];
  return parts.filter((part) => part !== undefined && part !== null && part !== '').map(String).join(' / ') || undefined;
};

/**
 * D-251 N2: rendering-time transcription of team/tools.json riskModel.levels.
 * NOT authoritative: t0051 deep-equals every key/value against the registry and probes
 * unknown levels. Upstream propagation of authoritative riskMeaning needs out-of-scope
 * files (agent-tools-ui.js), so the full drift guard is the accepted interim control.
 */
export const RISK_LEVELS = Object.freeze({
  low: 'read-only',
  medium: 'write / targeted-write / audit-visible',
  high: 'shared-state / user-gated',
});
const riskMeaning = (tool) => {
  const level = tool?.riskLevel;
  const meaning = Object.prototype.hasOwnProperty.call(RISK_LEVELS, level) ? RISK_LEVELS[level] : undefined;
  return [meaning, list(tool?.tags?.risk)].filter(Boolean).join(' · ') || undefined;
};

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
