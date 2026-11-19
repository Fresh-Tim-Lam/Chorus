/**
 * L2 组合件工厂（S3-3f / UI-2）：Panel/Card/StatTile/KVList/ListRow/Toolbar/SectionHeader。
 * body/content 参数是可信工厂 HTML（本模块/其他 ui 工厂输出）；用户数据必须先经 escapeHtml。
 */
import { attrs, classNames, escapeHtml, raw } from './html.js';

export function panel({ title = '', body = '', extraClass = '', testid, titleLevel = 2, tag = 'section', id, attrs: extra } = {}) {
  const level = titleLevel === 3 ? 3 : 2;
  const safeTag = tag === 'aside' || tag === 'div' ? tag : 'section';
  return `<${safeTag} class="${classNames('c-panel', 'panel', extraClass)}"${id ? ` id="${escapeHtml(id)}"` : ''}${data(extra)}${testid ? ` data-testid="${escapeHtml(testid)}"` : ''}>
    ${title ? `<h${level} class="c-panel__title panel-title">${escapeHtml(title)}</h${level}>` : ''}
    <div class="c-panel__body">${raw(body)}</div>
  </${safeTag}>`;
}

export function card({ body = '', extraClass = '', testid, attrs: extra } = {}) {
  return `<article class="${classNames('c-card', extraClass)}"${data(extra)}${testid ? ` data-testid="${escapeHtml(testid)}"` : ''}>${raw(body)}</article>`;
}

export function statTile({ label = '', value = 0, hint = '', tone = 'neutral', testid } = {}) {
  const safeTone = ['neutral', 'info', 'warn', 'ok', 'bad'].includes(tone) ? tone : 'neutral';
  return `<article class="c-stat-tile c-stat-tile--${safeTone} count-card"${testid ? ` data-testid="${escapeHtml(testid)}"` : ''}>
    <span class="c-stat-tile__label count-label">${escapeHtml(label)}</span>
    <strong class="c-stat-tile__value count-value">${escapeHtml(value)}</strong>
    <span class="c-stat-tile__hint count-hint">${escapeHtml(hint)}</span>
  </article>`;
}

export function kvList(rows) {
  const items = (Array.isArray(rows) ? rows : [])
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `<div class="c-kv__row kv-row"><dt>${escapeHtml(key)}</dt><dd>${escapeHtml(value)}</dd></div>`)
    .join('');
  return `<dl class="c-kv kv">${items}</dl>`;
}

export function listRow({ tag = 'button', content = '', extraClass = '', selected = false, attrs: extra, testid } = {}) {
  const safeTag = tag === 'div' || tag === 'li' || tag === 'a' ? tag : 'button';
  const type = safeTag === 'button' ? ' type="button"' : '';
  return `<${safeTag}${type} class="${classNames('c-list-row', selected && 'is-selected', extraClass)}"${data(extra)}${testid ? ` data-testid="${escapeHtml(testid)}"` : ''}>${raw(content)}</${safeTag}>`;
}

export function toolbar({ content = '', meta = '', extraClass = '' } = {}) {
  return `<div class="${classNames('c-toolbar', 'toolbar', extraClass)}">${raw(content)}${meta ? `<span class="c-toolbar__meta muted">${escapeHtml(meta)}</span>` : ''}</div>`;
}

export function sectionHeader({ eyebrow = '', title = '', meta = '', level = 1 } = {}) {
  const safeLevel = level === 2 ? 2 : 1;
  return `<header class="c-section-header">
    ${eyebrow ? `<p class="c-section-header__eyebrow">${escapeHtml(eyebrow)}</p>` : ''}
    <h${safeLevel} class="c-section-header__title">${escapeHtml(title)}</h${safeLevel}>
    ${meta ? `<p class="c-section-header__meta muted">${escapeHtml(meta)}</p>` : ''}
  </header>`;
}

/** 分栏：两侧 pane + resizer；比例由 layout-ui 写入 --split-a。 */
export function splitPane({ start = '', end = '', extraClass = '', testid } = {}) {
  return `<div class="${classNames('c-split', extraClass)}" data-split${testid ? ` data-testid="${escapeHtml(testid)}"` : ''}>
    ${raw(start)}
    <button class="c-resizer c-resizer--split" type="button" data-resizer="split" role="separator" aria-orientation="vertical" aria-label="调整分栏宽度" aria-valuemin="30" aria-valuemax="70" aria-valuenow="50"></button>
    ${raw(end)}
  </div>`;
}

function data(extra) {
  if (!extra) return '';
  return attrs(extra);
}
