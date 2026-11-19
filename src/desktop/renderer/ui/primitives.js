/**
 * L1 基础控件工厂（S3-3f / UI-2）：纯函数 props → HTML 字符串；无 DOM/无 fetch/无状态。
 * 输出同时保留旧 class 别名（迁移期零视觉破坏），新屏幕只通过本工厂生成控件。
 */
import { attrs, classNames, escapeAttr, escapeHtml, raw } from './html.js';
import { getIcon } from './icons.js';

const BUTTON_VARIANTS = new Set(['primary', 'secondary', 'ghost', 'danger', 'quiet']);
const BUTTON_SIZES = new Set(['sm', 'md', 'lg']);
const BADGE_TONES = new Set(['neutral', 'info', 'warn', 'ok', 'bad']);
const BADGE_SIZES = new Set(['xs', 'sm']);

function enumValue(value, allowed, fallback) {
  return typeof value === 'string' && allowed.has(value) ? value : fallback;
}

function dataAttrs({ action, testid, attrs: extra } = {}) {
  return attrs({
    ...(extra ?? {}),
    ...(action ? { 'data-action': action } : {}),
    ...(testid ? { 'data-testid': testid } : {}),
  });
}

/** 内联图标：来自 visual-designer manifest；缺图标回退占位并 console.warn。 */
export function icon(name, size = 16, title = '') {
  const sizeValue = size === 16 || size === 20 || size === 24 ? size : 16;
  const variant = getIcon(name, sizeValue);
  if (!variant) {
    if (typeof console !== 'undefined') console.warn(`[chorus-ui] missing icon: ${name}`);
    return `<span class="c-icon c-icon--${sizeValue} is-missing" data-icon="${escapeAttr(name ?? 'unknown')}" aria-hidden="true"${title ? ` title="${escapeAttr(title)}"` : ''}></span>`;
  }
  return `<svg class="c-icon c-icon--${sizeValue}" data-icon="${escapeAttr(name)}" width="${sizeValue}" height="${sizeValue}" viewBox="0 0 ${variant.viewBox} ${variant.viewBox}" fill="none" stroke="currentColor" aria-hidden="true" focusable="false"${title ? ` role="img" aria-label="${escapeAttr(title)}"` : ''}>${variant.elements.join('')}</svg>`;
}

export function button(props = {}) {
  const {
    label = '',
    variant = 'secondary',
    size = 'md',
    type = 'button',
    iconName,
    iconPos = 'left',
    disabled = false,
    busy = false,
    ariaLabel,
    action,
    testid,
    attrs: extra,
  } = props;
  const safeVariant = enumValue(variant, BUTTON_VARIANTS, 'secondary');
  const safeSize = enumValue(size, BUTTON_SIZES, 'md');
  const safeType = type === 'submit' || type === 'reset' ? type : 'button';
  const legacy = classNames('btn', safeVariant === 'primary' && 'btn-primary', safeSize === 'sm' && 'btn-small');
  const classes = classNames('c-button', `c-button--${safeVariant}`, `c-button--${safeSize}`, busy && 'is-busy', disabled && 'is-disabled', legacy);
  const iconHtml = iconName ? icon(iconName, 16) : '';
  const content = iconPos === 'right' ? `${escapeHtml(label)}${iconHtml}` : `${iconHtml}${escapeHtml(label)}`;
  return `<button type="${safeType}" class="${classes}"${disabled || busy ? ' disabled' : ''}${busy ? ' aria-busy="true"' : ''}${ariaLabel ? ` aria-label="${escapeAttr(ariaLabel)}"` : ''}${dataAttrs({ action, testid, attrs: extra })}>${content}</button>`;
}

export function badge({ label = '', tone = 'neutral', size = 'sm', testid, attrs: extra } = {}) {
  const safeTone = enumValue(tone, BADGE_TONES, 'neutral');
  const safeSize = enumValue(size, BADGE_SIZES, 'sm');
  return `<span class="${classNames('c-badge', `c-badge--${safeTone}`, `c-badge--${safeSize}`, 'badge', `badge-${safeTone}`)}"${dataAttrs({ testid, attrs: extra })}>${escapeHtml(label)}</span>`;
}

export function spinner(size = 'sm', label = '加载中') {
  const safeSize = size === 'md' ? 'md' : 'sm';
  return `<span class="${classNames('c-spinner', `c-spinner--${safeSize}`, 'spinner')}" role="progressbar" aria-label="${escapeAttr(label)}"></span>`;
}

export function textInput({ name = '', value = '', placeholder = '', label = '', disabled = false, invalid = false, testid, type = 'text', required = false, attrs: extra } = {}) {
  const id = name ? `field-${name}` : undefined;
  const safeType = type === 'password' || type === 'search' || type === 'email' ? type : 'text';
  return `<label class="c-field field"${id ? ` for="${escapeAttr(id)}"` : ''}><span>${escapeHtml(label)}</span><input id="${escapeAttr(id ?? '')}" name="${escapeAttr(name)}" type="${safeType}" class="c-input" value="${escapeAttr(value)}"${placeholder ? ` placeholder="${escapeAttr(placeholder)}"` : ''}${disabled ? ' disabled' : ''}${required ? ' required' : ''}${invalid ? ' aria-invalid="true"' : ''}${dataAttrs({ testid, attrs: extra })} /></label>`;
}

export function textArea({ name = '', value = '', rows = 4, placeholder = '', label = '', disabled = false, invalid = false, maxlength, testid, required = false, attrs: extra } = {}) {
  const id = name ? `field-${name}` : undefined;
  return `<label class="c-field field"${id ? ` for="${escapeAttr(id)}"` : ''}><span>${escapeHtml(label)}</span><textarea id="${escapeAttr(id ?? '')}" name="${escapeAttr(name)}" rows="${Math.max(2, Math.min(6, Number(rows) || 4))}" class="c-textarea"${maxlength ? ` maxlength="${Number(maxlength)}"` : ''}${placeholder ? ` placeholder="${escapeAttr(placeholder)}"` : ''}${disabled ? ' disabled' : ''}${required ? ' required' : ''}${invalid ? ' aria-invalid="true"' : ''}${dataAttrs({ testid, attrs: extra })}>${escapeHtml(value)}</textarea></label>`;
}

export function select({ name = '', value = '', options = [], label = '', disabled = false, testid } = {}) {
  const id = name ? `field-${name}` : undefined;
  const optionHtml = options
    .map((option) => `<option value="${escapeAttr(option.value)}"${option.value === value ? ' selected' : ''}>${escapeHtml(option.label)}</option>`)
    .join('');
  return `<label class="c-field field"${id ? ` for="${escapeAttr(id)}"` : ''}><span>${escapeHtml(label)}</span><select id="${escapeAttr(id ?? '')}" name="${escapeAttr(name)}" class="c-select"${disabled ? ' disabled' : ''}${dataAttrs({ testid })}>${optionHtml}</select></label>`;
}

export function chip({ label = '', active = false, count, action, testid, attrs: extra } = {}) {
  const classes = classNames('c-chip', 'chip', active && 'is-active', active && 'is-selected');
  const countHtml = count === undefined ? '' : `<span class="c-chip__count">${escapeHtml(count)}</span>`;
  return `<button type="button" class="${classes}" aria-pressed="${active ? 'true' : 'false'}"${dataAttrs({ action, testid, attrs: extra })}>${escapeHtml(label)}${countHtml}</button>`;
}

/** 供自定义组合件嵌入可信工厂输出；调用方必须自行确保内容来自工厂而非原始 API。 */
export function trusted(value) {
  return raw(value);
}
