/* 项目看板原型 · 无依赖 UI 工具：转义、图标、提示、确认框、时间格式。 */
(function () {
  const CB = (window.ChorusBoard = window.ChorusBoard || {});

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  const ICON_PATHS = {
    overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    items: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="10" rx="1.5"/><rect x="17" y="4" width="4" height="13" rx="1.5"/>',
    graph: '<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M7.5 11 16.6 7M7.5 13l9.1 4"/>',
    milestone: '<path d="M5 21V4m0 0h11l-1.6 4L16 12H5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    data: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3ZM13.5 6.5l3 3"/>',
    annotate: '<path d="M4 5.5h16v11H10l-4.5 3.5v-3.5H4z"/><path d="M8.5 10h7M8.5 13h4"/>',
    eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7m-8 0 1 13h8l1-13M10 11v5.5M14 11v5.5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    undo: '<path d="M8 5 4 9l4 4M4 9h9a6 6 0 0 1 0 12h-2"/>',
    warning: '<path d="M12 3.5 22 20H2L12 3.5ZM12 9.5v5M12 17.2v.3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.2v.3"/>',
    download: '<path d="M12 3.5v12M7.5 11l4.5 4.5 4.5-4.5M4 20h16"/>',
    upload: '<path d="M12 16V4M7.5 8.5 12 4l4.5 4.5M4 20h16"/>',
    reset: '<path d="M4 4v6h6M4.8 10A8 8 0 1 1 4 14.5"/>',
    pin: '<path d="M9 3.5h6l-1 6 3 3v2H7v-2l3-3-1-6ZM12 14.5V21"/>',
    arrow: '<path d="M4 12h15M14 7l5 5-5 5"/>',
    chevron: '<path d="m7 9 5 5 5-5"/>',
    locate: '<circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.7-3.6 3.5-5.5 7-5.5s6.3 1.9 7 5.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>'
  };

  function icon(name, extra) {
    const body = ICON_PATHS[name] || ICON_PATHS.info;
    return '<svg class="icon ' + (extra || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (el) {
      el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
      el.removeAttribute('data-icon');
    });
  }

  function pad(value) { return String(value).padStart(2, '0'); }

  function clock(iso) {
    const d = iso ? new Date(iso) : new Date();
    if (isNaN(d.getTime())) return String(iso || '');
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function shortDate(iso) {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? m[1] + '.' + m[2] + '.' + m[3] : String(iso || '未记录');
  }

  function toast(message, options) {
    const root = document.getElementById('toastRoot');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast';
    const text = document.createElement('span');
    text.textContent = message;
    el.appendChild(text);
    let timer = 0;
    const close = function () { clearTimeout(timer); el.remove(); };
    if (options && options.actionLabel && typeof options.onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = options.actionLabel;
      btn.addEventListener('click', function () { close(); options.onAction(); });
      el.appendChild(btn);
    }
    root.appendChild(el);
    while (root.children.length > 3) root.firstElementChild.remove();
    timer = setTimeout(close, (options && options.duration) || 4800);
  }

  function confirmDialog(opts) {
    const dialog = document.getElementById('confirmDialog');
    const confirmLabel = opts.confirmLabel || '确认';
    dialog.innerHTML =
      '<div class="c-dialog__body">' +
        '<div class="c-dialog__head"><div><h2>' + esc(opts.title || '请确认') + '</h2>' +
        (opts.body ? '<p>' + esc(opts.body) + '</p>' : '') + '</div>' +
        '<button class="iconbtn" type="button" data-confirm-cancel aria-label="关闭">' + icon('close') + '</button></div>' +
        '<div class="c-dialog__actions">' +
          '<button class="btn btn--ghost" type="button" data-confirm-cancel>' + esc(opts.cancelLabel || '取消') + '</button>' +
          '<button class="btn ' + (opts.danger ? 'btn--danger' : 'btn--primary') + '" type="button" data-confirm-ok>' + esc(confirmLabel) + '</button>' +
        '</div>' +
      '</div>';
    const done = function (ok) {
      if (dialog.open) dialog.close();
      if (ok && typeof opts.onConfirm === 'function') opts.onConfirm();
    };
    dialog.querySelectorAll('[data-confirm-cancel]').forEach(function (b) { b.addEventListener('click', function () { done(false); }); });
    dialog.querySelector('[data-confirm-ok]').addEventListener('click', function () { done(true); });
    dialog.oncancel = function (e) { e.preventDefault(); done(false); };
    dialog.showModal();
    const okBtn = dialog.querySelector('[data-confirm-ok]');
    if (okBtn) okBtn.focus();
  }

  function download(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  CB.util = { esc, icon, hydrateIcons, clock, shortDate, toast, confirmDialog, download, pad };
  CB.ui = { toast, confirmDialog };
})();
