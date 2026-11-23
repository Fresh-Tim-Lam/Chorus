/**
 * FilePage reader toolbar：源码 | 预览 | 分栏。
 * 三按钮始终存在；toolbar 固定在内容顶部，TOC/文章在 body 内。
 */
export const READER_VIEWS = [
  { id: 'source', label: '源码', aria: '源码视图' },
  { id: 'preview', label: '预览', aria: 'Markdown 预览' },
  { id: 'split', label: '分栏', aria: '分栏（源码与预览）' },
];

export function readerToolbarMarkup({ lines, size } = {}) {
  const buttons = READER_VIEWS.map((view) => {
    const active = view.id === 'preview';
    return `<button type="button" class="file-view-button${active ? ' is-active' : ''}" data-file-view="${view.id}" aria-label="${view.aria}" aria-pressed="${active}" tabindex="${active ? '0' : '-1'}" data-tooltip="${view.label}">${view.label}</button>`;
  }).join('');
  return `<div class="file-reader-toolbar" data-file-reader-toolbar><div class="file-reader-meta"><span data-testid="file-lines">${lines ?? 0} 行</span><span>${size ?? ''}</span><span>只读</span></div><div class="file-view-switch" role="group" aria-label="阅读视图" data-file-view-switch>${buttons}</div><span class="visually-hidden" data-view-live aria-live="polite"></span></div>`;
}

/** >256KiB Markdown 只看源码：三控件仍渲染，预览/分栏禁用并说明原因。 */
export function mountLargeFileView({ element, content = '', lines = 0, size = '' } = {}) {
  const rows = String(content).split('\n').map((line, index) => `<div class="file-source-line" data-src-line="${index + 1}"><span class="file-source-gutter">${index + 1}</span><span class="file-source-text">${line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span></div>`).join('');
  element.innerHTML = `${readerToolbarMarkup({ lines, size })}<div class="file-reader-body" data-file-reader-body><div class="file-view" data-view-mode="source" data-testid="file-view"><div class="file-source-pane" data-source-pane data-testid="file-source-pane" data-rendered="true"><pre class="file-source-lines" data-testid="file-source" aria-label="源码">${rows}</pre></div></div></div>`;
  element.dataset.viewMode = 'source';
  const buttons = Array.from(element.querySelectorAll('[data-file-view]'));
  for (const button of buttons) {
    const active = button.getAttribute('data-file-view') === 'source';
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('tabindex', active ? '0' : '-1');
    if (!active) {
      button.setAttribute('aria-disabled', 'true');
      button.setAttribute('data-tooltip', '大文件只支持源码');
      button.classList.add('is-disabled');
    }
  }
  return { mode: 'source', buttons };
}

export function mountReaderToolbar({ element, onChange = () => undefined }) {
  const group = element?.querySelector('[data-file-view-switch]');
  if (!group) return null;
  const buttons = Array.from(group.querySelectorAll('[data-file-view]'));
  const live = element.querySelector('[data-view-live]');
  let mode = 'preview';
  let splitDisabled = false;
  let splitReason = '';

  const update = (next = {}) => {
    if (next.mode) mode = next.mode;
    splitDisabled = Boolean(next.splitDisabled);
    splitReason = next.splitReason ?? '';
    for (const button of buttons) {
      const id = button.getAttribute('data-file-view');
      const active = id === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('tabindex', active ? '0' : '-1');
      if (id === 'split') {
        button.setAttribute('aria-disabled', String(splitDisabled));
        button.setAttribute('data-tooltip', splitDisabled ? splitReason : '分栏');
        button.classList.toggle('is-disabled', splitDisabled);
      }
    }
    if (live && next.announce !== false) {
      const label = READER_VIEWS.find((view) => view.id === mode)?.label ?? mode;
      live.textContent = `已切换到${label}`;
    }
  };

  const activate = (button, event) => {
    event?.preventDefault();
    const id = button?.getAttribute('data-file-view');
    if (!id) return;
    if (id === 'split' && splitDisabled) {
      onChange(id, { blocked: true, reason: splitReason });
      return;
    }
    onChange(id, { user: true });
  };

  const onClick = (event) => {
    const button = event.target instanceof Element ? event.target.closest('[data-file-view]') : null;
    if (button && group.contains(button)) activate(button, event);
  };
  const onKeyDown = (event) => {
    const current = buttons.findIndex((button) => button.getAttribute('data-file-view') === mode);
    const target = event.target instanceof Element ? event.target.closest('[data-file-view]') : null;
    const from = buttons.indexOf(target) >= 0 ? buttons.indexOf(target) : current;
    let index = from;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') index = (from + 1) % buttons.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') index = (from - 1 + buttons.length) % buttons.length;
    else if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = buttons.length - 1;
    else return;
    event.preventDefault();
    const next = buttons[index];
    next.focus();
    activate(next, event);
  };
  group.addEventListener('click', onClick);
  group.addEventListener('keydown', onKeyDown);
  update();
  return {
    buttons,
    update,
    destroy() {
      group.removeEventListener('click', onClick);
      group.removeEventListener('keydown', onKeyDown);
    },
  };
}
