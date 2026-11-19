/**
 * L2 反馈/状态组合件（S3-3f / UI-2）：加载/空/错误/离线状态 + banner。
 * 保留旧 testid（loading-state/error-state/empty-state）与旧 class 别名。
 */
import { escapeHtml, raw } from './html.js';
import { button, spinner } from './primitives.js';

const TONES = new Set(['info', 'warn', 'ok', 'bad']);

/** 静态插画（P0-B）；name 来自 visual-designer 交付的 assets/ui 白名单。 */
export function illustration(name, size = 'md') {
  const safeName = /^[a-z][a-z0-9-]*$/.test(name) ? name : 'empty-decisions';
  return `<img class="${size === 'lg' ? 'c-illustration c-illustration--lg' : 'c-illustration'}" src="/assets/ui/${safeName}.svg" alt="" aria-hidden="true" />`;
}

export function stateBlock({ kind = 'empty', title = '', message = '', action = '', testid, role } = {}) {
  const safeKind = ['loading', 'empty', 'error', 'offline', 'permission'].includes(kind) ? kind : 'empty';
  const body = message ? `<p>${escapeHtml(message)}</p>` : '';
  return `<div class="c-state c-state--${safeKind} state state-${safeKind}" data-state="${safeKind}"${testid ? ` data-testid="${escapeHtml(testid)}"` : ''}${role ? ` role="${escapeHtml(role)}"` : ''}>${safeKind === 'loading' ? spinner() : ''}<strong>${escapeHtml(title)}</strong>${body}${action ? raw(action) : ''}</div>`;
}

export function loadingState(label = '加载中…') {
  return stateBlock({ kind: 'loading', title: label, testid: 'loading-state', role: 'status' });
}

export function errorState(message, { testid = 'error-state', retryAttr = 'data-retry' } = {}) {
  return stateBlock({
    kind: 'error',
    title: '加载失败',
    message,
    testid,
    role: 'alert',
    action: button({ label: '重试', variant: 'secondary', size: 'sm', attrs: { [retryAttr]: true } }),
  });
}

export function emptyState(title, hint) {
  return stateBlock({ kind: 'empty', title, message: hint, testid: 'empty-state' });
}

export function banner({ tone = 'info', title = '', message = '', testid, role = 'status' } = {}) {
  const safeTone = TONES.has(tone) ? tone : 'info';
  return `<div class="c-banner banner banner-${safeTone}" data-tone="${safeTone}" role="${escapeHtml(role)}"${testid ? ` data-testid="${escapeHtml(testid)}"` : ''}>${title ? `<strong>${escapeHtml(title)}</strong>` : ''}<span>${escapeHtml(message)}</span></div>`;
}
