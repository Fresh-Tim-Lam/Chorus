/* 项目看板原型 · 批注态：选任意内容元素（或拖选文字）→ 高亮/图钉/浮动编辑器/侧栏列表。 */
(function () {
  const CB = (window.ChorusBoard = window.ChorusBoard || {});
  const A = CB.anchor;
  const e = CB.util.esc;
  const icon = CB.util.icon;
  const KINDS = [{ id: 'suggest', label: '建议' }, { id: 'issue', label: '问题' }, { id: 'question', label: '待确认' }, { id: 'copy', label: '文案' }];
  const KIND_LABEL = { suggest: '建议', issue: '问题', question: '待确认', copy: '文案' };
  const VIEW_LABEL = { overview: '全景', items: '事项', graph: '依赖', milestones: '里程碑' };
  let app = null;
  let els = {};
  let hoverEl = null;
  let targetEl = null;
  let targetLabel = '';
  let syncQueued = false;
  let lastTextSelection = null;
  const composer = { open: false, editingId: null, kind: 'suggest' };
  const flashTimers = {};

  function stage() { return els.stage; }
  function findAnn(id) { return app.state.annotations.find(function (a) { return a.id === id; }); }
  function sorted(list) {
    return (list || []).slice().sort(function (a, b) {
      const ta = new Date(a.createdAt).getTime() || 0, tb = new Date(b.createdAt).getTime() || 0;
      return ta - tb || String(a.id).localeCompare(String(b.id));
    });
  }
  function numberOf(id) { const list = sorted(app.state.annotations); return list.findIndex(function (a) { return a.id === id; }) + 1 || 1; }
  function isOrphan(ann) { return A.knownOrphan(ann, app.state) || (ann.anchor.view === app.state.view && !A.resolve(ann.anchor, stage())); }

  function setBox(box, el, label, isHover) {
    if (!el || !el.isConnected) { box.hidden = true; return; }
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) { box.hidden = true; return; }
    box.hidden = false;
    box.style.left = Math.round(r.left - 4) + 'px';
    box.style.top = Math.round(r.top - 4) + 'px';
    box.style.width = Math.round(r.width + 8) + 'px';
    box.style.height = Math.round(r.height + 8) + 'px';
    box.classList.toggle('is-flipped', r.top < 34);
    const lab = box.querySelector('.anno-box__label');
    if (lab) lab.textContent = label || (isHover ? '选择元素' : '已选中');
  }
  function hideHover() { hoverEl = null; els.hoverBox.hidden = true; }

  function syncPins() {
    if (!els.pins) return;
    const list = app.state.annotations.filter(function (ann) {
      return ann.anchor.view === app.state.view && (ann.status === 'open' || ann.id === app.state.selectedAnnoId) && !isOrphan(ann);
    });
    const ids = new Set(list.map(function (a) { return a.id; }));
    Array.prototype.slice.call(els.pins.children).forEach(function (btn) {
      if (!ids.has(btn.dataset.annoId)) btn.hidden = true;
    });
    list.forEach(function (ann) {
      let btn = els.pins.querySelector('[data-anno-id="' + A.cssEscape(ann.id) + '"]');
      const target = A.resolve(ann.anchor, stage());
      if (!target) { if (btn) btn.hidden = true; return; }
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'anno-pin';
        btn.dataset.annoId = ann.id;
        btn.dataset.ui = '';
        btn.textContent = String(numberOf(ann.id));
        els.pins.appendChild(btn);
      }
      btn.hidden = false;
      btn.title = (ann.anchor.label || '批注') + ' · ' + String(ann.note || '').slice(0, 60);
      btn.setAttribute('aria-label', '打开第 ' + numberOf(ann.id) + ' 条批注：' + (ann.anchor.label || '元素'));
      btn.classList.toggle('is-selected', app.state.selectedAnnoId === ann.id);
      btn.classList.toggle('is-resolved', ann.status === 'resolved');
      btn.classList.toggle('is-quote', !!ann.anchor.quote);
      const r = target.getBoundingClientRect();
      const x = r.left + r.width * (ann.anchor.rx == null ? 0.85 : ann.anchor.rx);
      const y = r.top + r.height * (ann.anchor.ry == null ? 0.15 : ann.anchor.ry);
      const off = r.bottom < 4 || r.top > window.innerHeight - 4 || r.right < 4 || r.left > window.innerWidth - 4;
      if (off) { btn.hidden = true; return; }
      btn.style.left = Math.round(x) + 'px';
      btn.style.top = Math.round(y) + 'px';
    });
  }

  function sync() {
    syncQueued = false;
    if (app.state.mode === 'annotate' && !composer.open) {
      if (hoverEl && hoverEl.isConnected) setBox(els.hoverBox, hoverEl, A.labelFor(hoverEl, stage()), true);
      else hideHover();
    } else hideHover();
    if (targetEl && targetEl.isConnected && (composer.open || app.state.selectedAnnoId)) setBox(els.targetBox, targetEl, targetLabel, false);
    else els.targetBox.hidden = true;
    syncPins();
    if (composer.open && targetEl) positionComposer();
  }
  function scheduleSync() { if (syncQueued) return; syncQueued = true; window.requestAnimationFrame(sync); }

  function positionComposer() {
    if (!els.composer || els.composer.hidden) return;
    const cw = els.composer.offsetWidth || 336;
    const ch = els.composer.offsetHeight || 280;
    const overlayInspector = window.matchMedia('(max-width: 1040px)').matches;
    const inspectorOpen = document.body.classList.contains('has-inspector') && !overlayInspector;
    const availableRight = window.innerWidth - (inspectorOpen ? (els.inspector.offsetWidth || 352) : 0);
    let rect = targetEl && targetEl.isConnected ? targetEl.getBoundingClientRect() : { left: availableRight / 2, top: window.innerHeight / 3, width: 0, height: 0, bottom: window.innerHeight / 3 };
    let left = rect.left + rect.width / 2 - cw / 2;
    left = A.clamp(left, 12, Math.max(12, availableRight - cw - 12));
    const minTop = window.matchMedia('(max-width: 900px)').matches ? 12 : 76;
    let top = rect.bottom + 12;
    if (top + ch > window.innerHeight - 12) top = rect.top - ch - 12;
    top = A.clamp(top, minTop, Math.max(minTop, window.innerHeight - ch - 12));
    els.composer.style.left = Math.round(left) + 'px';
    els.composer.style.top = Math.round(top) + 'px';
  }

  function renderKinds() {
    els.kinds.innerHTML = KINDS.map(function (k) {
      return '<button class="anno-kind' + (composer.kind === k.id ? ' is-active' : '') + '" type="button" data-anno-kind="' + k.id + '" aria-pressed="' + (composer.kind === k.id) + '">' + e(k.label) + '</button>';
    }).join('');
  }

  const TAG_LABEL = { span: '文本', p: '段落', div: '区块', section: '区块', article: '卡片', button: '按钮', a: '链接', h1: '标题', h2: '标题', h3: '标题', h4: '标题', li: '列表项', blockquote: '引文', dl: '字段列表', dt: '字段名', dd: '字段值', strong: '强调文本', b: '强调文本', code: '代码' };

  function fillComposerTarget(anchor) {
    const rawTag = anchor.rel ? anchor.rel.split(' > ').pop().replace(/:nth-of-type\(\d+\)/, '') : (anchor.selector ? anchor.selector.split(' > ').pop().split(':')[0] : 'section');
    const tag = TAG_LABEL[rawTag] || '内容元素';
    els.composerTarget.innerHTML = '<b>' + e(anchor.label || '页面元素') + '</b><span>' + e((VIEW_LABEL[anchor.view] || anchor.view) + ' · ' + tag) + '</span>' +
      (anchor.quote ? '<q>“' + e(anchor.quote) + '”</q>' : (anchor.text ? '<q>' + e(anchor.text) + '</q>' : ''));
  }

  function openComposer(opts) {
    composer.open = true;
    composer.editingId = opts.editingId || null;
    composer.kind = opts.kind || 'suggest';
    targetEl = opts.targetEl || null;
    targetLabel = opts.label || '已选中';
    els.composer.hidden = false;
    els.kicker.textContent = opts.editingId ? '编辑批注 · #' + numberOf(opts.editingId) : '新批注';
    els.submit.textContent = opts.editingId ? '保存修改' : '保存批注';
    els.note.value = opts.note || '';
    els.note.removeAttribute('aria-invalid');
    els.error.hidden = true;
    fillComposerTarget(opts.anchor);
    renderKinds();
    app.state.selectedAnnoId = opts.editingId || null;
    app.renderInspector();
    scheduleSync();
    window.setTimeout(function () { positionComposer(); if (els.note) els.note.focus(); }, 0);
  }

  function closeComposer(opts) {
    const editId = composer.editingId;
    composer.open = false;
    composer.editingId = null;
    els.composer.hidden = true;
    targetEl = null;
    targetLabel = '';
    els.targetBox.hidden = true;
    if (!opts || !opts.keepSelection) app.state.selectedAnnoId = null;
    if (editId && (!opts || !opts.keepSelection)) app.renderInspector();
    syncPins();
  }

  function cancelComposer() {
    closeComposer();
    scheduleSync();
  }

  function showError(message) {
    els.error.textContent = message;
    els.error.hidden = false;
  }

  function saveComposer() {
    const note = els.note.value.trim();
    if (!note) {
      els.note.setAttribute('aria-invalid', 'true');
      showError('请先写下批注内容，再保存。');
      els.note.focus();
      return;
    }
    const state = app.state;
    let savedId = null;
    if (composer.editingId) {
      const ann = findAnn(composer.editingId);
      if (!ann) { showError('这条批注已不存在，可能已在另一标签页删除。'); return; }
      ann.note = note;
      ann.kind = composer.kind;
      ann.updatedAt = new Date().toISOString();
      savedId = ann.id;
    } else {
      const pending = composer.pendingAnchor;
      if (!pending) return;
      savedId = 'AN-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
      state.annotations.push({
        id: savedId, kind: composer.kind, status: 'open', author: '本地用户', demo: false,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        anchor: JSON.parse(JSON.stringify(pending)), note: note
      });
    }
    app.persistNow();
    closeComposer({ keepSelection: true });
    state.selectedAnnoId = savedId;
    app.renderChrome();
    app.renderInspector();
    renderPins();
    sync();
    CB.util.toast('批注已保存');
  }

  function renderPins() {
    if (!els.pins) return;
    els.pins.innerHTML = '';
    sync();
  }

  function knownOrphan(ann) { return A.knownOrphan(ann, app.state); }

  function locate(id, edit) {
    const ann = findAnn(id);
    if (!ann) { CB.util.toast('这条批注已不存在'); return; }
    if (knownOrphan(ann)) {
      app.state.selectedAnnoId = id;
      app.openInspector('annotations', true);
      renderPins();
      app.renderInspector();
      CB.util.toast('这条批注已失联：目标事项或里程碑不存在');
      return;
    }
    if (ann.anchor.view !== app.state.view) app.setView(ann.anchor.view, { locate: true, keepInspector: true });
    const el = A.resolve(ann.anchor, stage());
    if (!el) {
      app.state.selectedAnnoId = id;
      app.openInspector('annotations', true);
      app.renderInspector();
      renderPins();
      CB.util.toast('未能定位目标元素，批注可能已失联');
      return;
    }
    app.state.selectedAnnoId = id;
    if (!edit) {
      targetEl = el;
      targetLabel = ann.anchor.label || '批注目标';
      el.scrollIntoView({ block: 'center', inline: 'nearest' });
      app.openInspector('annotations', true);
      app.renderInspector();
      sync();
      clearTimeout(flashTimers[id]);
      flashTimers[id] = setTimeout(function () {
        if (!composer.open && app.state.selectedAnnoId === id) { targetEl = null; scheduleSync(); }
      }, 2400);
    } else {
      el.scrollIntoView({ block: 'center', inline: 'nearest' });
      app.openInspector('annotations', true);
      openComposer({ editingId: id, targetEl: el, label: ann.anchor.label || '批注目标', kind: ann.kind, note: ann.note, anchor: ann.anchor });
    }
  }

  function toggleResolve(id) {
    const ann = findAnn(id);
    if (!ann) return;
    ann.status = ann.status === 'resolved' ? 'open' : 'resolved';
    ann.updatedAt = new Date().toISOString();
    app.persistNow();
    if (ann.status === 'resolved' && app.state.selectedAnnoId === id) {
      targetEl = null;
      if (composer.open && composer.editingId === id) closeComposer();
    }
    app.renderChrome();
    app.renderInspector();
    renderPins();
    sync();
    CB.util.toast(ann.status === 'resolved' ? '已标为已解决' : '已重新打开');
  }

  function removeAnn(id) {
    const index = app.state.annotations.findIndex(function (a) { return a.id === id; });
    if (index < 0) return;
    const removed = app.state.annotations.splice(index, 1)[0];
    if (composer.open && composer.editingId === id) closeComposer();
    if (app.state.selectedAnnoId === id) { app.state.selectedAnnoId = null; targetEl = null; }
    app.persistNow();
    app.renderChrome();
    app.renderInspector();
    renderPins();
    sync();
    CB.util.toast('批注已删除', {
      actionLabel: '撤销',
      onAction: function () {
        app.state.annotations.splice(Math.min(index, app.state.annotations.length), 0, removed);
        app.persistNow();
        app.renderChrome();
        app.renderInspector();
        renderPins();
      }
    });
  }

  function renderCard(ann, orphan) {
    const selected = app.state.selectedAnnoId === ann.id;
    const status = ann.status === 'resolved' ? '<span class="badge badge--success anno-card__status">已解决</span>' : '<span class="badge badge--amber anno-card__status">未解决</span>';
    const context = (VIEW_LABEL[ann.anchor.view] || ann.anchor.view || '页面') + ' · ' + (ann.anchor.label || '元素');
    return '<article class="anno-card' + (selected ? ' is-selected' : '') + (ann.status === 'resolved' ? ' is-resolved' : '') + (orphan ? ' is-orphan' : '') + '" data-anno-card="' + e(ann.id) + '" data-anno-key="anno-card:' + e(ann.id) + '" data-anno-name="' + e('批注 #' + numberOf(ann.id)) + '">' +
      '<div class="anno-card__top"><span class="anno-num">' + numberOf(ann.id) + '</span><span class="anno-card__kind">' + e(KIND_LABEL[ann.kind] || '批注') + '</span>' + (ann.demo ? '<span class="badge">示例</span>' : '') + status + '</div>' +
      '<div class="anno-card__context">' + e(context) + '</div>' +
      (ann.anchor.quote ? '<blockquote class="anno-card__quote">“' + e(ann.anchor.quote) + '”</blockquote>' : '') +
      '<p class="anno-card__note">' + e(ann.note) + '</p>' +
      '<div class="anno-card__foot">' +
        (orphan ? '' : '<button type="button" data-anno-action="locate" data-anno-id="' + e(ann.id) + '">定位</button><button type="button" data-anno-action="edit" data-anno-id="' + e(ann.id) + '">编辑</button>') +
        '<button type="button" data-anno-action="resolve" data-anno-id="' + e(ann.id) + '">' + (ann.status === 'resolved' ? '重新打开' : '标为已解决') + '</button>' +
        '<button type="button" data-anno-action="delete" data-anno-id="' + e(ann.id) + '">删除</button>' +
        '<span class="anno-card__meta">' + e(String(ann.author || '')) + ' · ' + e(CB.util.shortDate(ann.updatedAt)) + '</span>' +
      '</div></article>';
  }

  function renderPanel(state) {
    const all = sorted(state.annotations);
    const open = all.filter(function (a) { return a.status === 'open'; });
    const resolved = all.filter(function (a) { return a.status === 'resolved'; });
    const filter = state.annoFilter || 'open';
    const filtered = filter === 'all' ? all : (filter === 'resolved' ? resolved : open);
    const orphans = filtered.filter(knownOrphan);
    const normal = filtered.filter(function (a) { return !knownOrphan(a); });
    const intro = '<div class="anno-panel__intro"><p>' +
      (state.mode === 'annotate'
        ? '批注模式已开启：点击页面任意内容元素，或拖选文字后再点击，写下批注。按 Esc 退出；顶部栏与侧栏不会被选中。'
        : '批注挂在具体元素上，数据改动后按 key 重新定位；目标消失时保留为「失联批注」，不会静默删除。') +
      '</p>' + (state.mode === 'annotate' ? '' : '<button class="btn btn--amber btn--sm" type="button" data-anno-enter>' + icon('annotate') + '进入批注模式</button>') + '</div>';
    const filters = '<div class="anno-filter" role="group" aria-label="筛选批注">' +
      '<button type="button" class="' + (filter === 'open' ? 'is-active' : '') + '" data-anno-filter="open">未解决 ' + open.length + '</button>' +
      '<button type="button" class="' + (filter === 'resolved' ? 'is-active' : '') + '" data-anno-filter="resolved">已解决 ' + resolved.length + '</button>' +
      '<button type="button" class="' + (filter === 'all' ? 'is-active' : '') + '" data-anno-filter="all">全部 ' + all.length + '</button></div>';
    let body = '';
    if (!filtered.length) {
      const title = !all.length ? '还没有批注' : (filter === 'resolved' ? '还没有已解决的批注' : '这里暂时是空的');
      body = '<div class="empty-state" style="min-height:200px" data-anno-key="anno:empty" data-anno-name="批注空态">' +
        '<span class="empty-state__art">' + icon('annotate') + '</span><h3>' + title + '</h3>' +
        '<p>' + (all.length ? '切换筛选查看其他批注。' : '切到批注模式，点选页面任意元素即可开始；也可以直接点已有示例批注。') + '</p>' +
        (state.mode === 'annotate' ? '' : '<div class="empty-state__actions"><button class="btn btn--amber btn--sm" type="button" data-anno-enter>进入批注模式</button></div>') + '</div>';
    } else {
      if (normal.length) body += '<div class="anno-list">' + normal.map(function (a) { return renderCard(a, false); }).join('') + '</div>';
      if (orphans.length) body += '<div class="anno-group-title">失联批注 · ' + orphans.length + '</div><div class="anno-list">' + orphans.map(function (a) { return renderCard(a, true); }).join('') + '</div>';
    }
    return intro + filters + body;
  }

  function onPickClick(evt) {
    const state = app.state;
    if (state.mode !== 'annotate' || evt.button !== 0) return;
    const t = evt.target instanceof Element ? evt.target : null;
    if (!t || A.isUiTarget(t) || !stage().contains(t)) return;
    evt.preventDefault();
    evt.stopPropagation();
    if (composer.open) {
      els.composer.animate ? els.composer.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: 160 }) : null;
      CB.util.toast('先保存或取消当前批注，再选新的元素');
      els.note.focus();
      return;
    }
    let target = t;
    let quoteInfo = null;
    if (lastTextSelection && lastTextSelection.text) {
      const selEl = lastTextSelection.targetEl;
      const selRoot = selEl.closest('[data-anno-key]');
      const clickRoot = t.closest('[data-anno-key]');
      if ((selRoot && clickRoot && selRoot === clickRoot) || t.contains(selEl) || selEl.contains(t)) {
        target = selEl;
        quoteInfo = lastTextSelection;
      }
    }
    lastTextSelection = null;
    hideHover();
    const anchor = A.capture(target, evt, stage(), state.view, quoteInfo);
    targetEl = target;
    targetLabel = anchor.label;
    els.targetBox.hidden = false;
    setBox(els.targetBox, target, anchor.label, false);
    composer.pendingAnchor = anchor;
    const overlayInspector = window.matchMedia('(max-width: 1040px)').matches;
    if (!overlayInspector) app.openInspector('annotations', true);
    openComposer({ targetEl: target, label: anchor.label, anchor: anchor, kind: 'suggest', note: '' });
  }

  function onPickKey(evt) {
    if (app.state.mode !== 'annotate' || evt.key !== 'Enter' || composer.open) return;
    const t = document.activeElement instanceof Element ? document.activeElement : null;
    if (!t || A.isUiTarget(t) || !stage().contains(t) || !t.closest('[data-anno-key]')) return;
    evt.preventDefault();
    evt.stopPropagation();
    // 键盘激活与指针点击共用同一套选取逻辑，坐标交给 capture() 取元素中心。
    onPickClick({ target: t, button: 0, clientX: 0, clientY: 0, preventDefault: function () {}, stopPropagation: function () {} });
  }

  function onMove(evt) {
    if (app.state.mode !== 'annotate' || composer.open) { if (hoverEl) hideHover(); return; }
    const t = evt.target instanceof Element ? evt.target : null;
    if (!t || A.isUiTarget(t) || !stage().contains(t)) { if (hoverEl) hideHover(); return; }
    if (t === hoverEl) return;
    hoverEl = t;
    setBox(els.hoverBox, t, A.labelFor(t, stage()), true);
  }

  function readSelection() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const node = sel.anchorNode;
    const el = node && (node.nodeType === 1 ? node : node.parentElement);
    if (!el || !stage().contains(el) || A.isUiTarget(el)) return null;
    const text = A.cleanText(sel.toString()).slice(0, 240);
    if (!text) return null;
    return { text: text, rect: sel.getRangeAt(0).getBoundingClientRect(), targetEl: el };
  }

  function onMouseDown(evt) {
    if (app.state.mode !== 'annotate' || composer.open) return;
    const t = evt.target instanceof Element ? evt.target : null;
    if (!t || A.isUiTarget(t) || !stage().contains(t)) return;
    // 浏览器会在默认动作里折叠选区；必须在 mousedown 阶段先记住用户拖选的文字。
    lastTextSelection = readSelection();
  }

  function onMouseUp() {
    if (app.state.mode !== 'annotate' || composer.open) return;
    const current = readSelection();
    if (current) lastTextSelection = current;
  }

  function onComposerKey(evt) {
    if (evt.key === 'Escape') { evt.preventDefault(); evt.stopPropagation(); cancelComposer(); return; }
    if (evt.key === 'Enter' && (evt.ctrlKey || evt.metaKey)) { evt.preventDefault(); saveComposer(); }
  }

  function bind() {
    document.addEventListener('click', onPickClick, true);
    document.addEventListener('keydown', onPickKey, true);
    document.addEventListener('pointermove', onMove, true);
    document.addEventListener('mousedown', onMouseDown, true);
    document.addEventListener('mouseup', onMouseUp, true);
    window.addEventListener('scroll', scheduleSync, true);
    window.addEventListener('resize', scheduleSync);
    els.pins.addEventListener('click', function (evt) {
      const btn = evt.target.closest('[data-anno-id]');
      if (!btn) return;
      const ann = findAnn(btn.dataset.annoId);
      if (!ann) return;
      if (ann.anchor.view !== app.state.view) { locate(ann.id, true); return; }
      const target = A.resolve(ann.anchor, stage());
      if (!target) { locate(ann.id, true); return; }
      if (composer.open && composer.editingId !== ann.id) { CB.util.toast('先保存或取消当前批注'); return; }
      app.state.selectedAnnoId = ann.id;
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (!window.matchMedia('(max-width: 1040px)').matches) app.openInspector('annotations');
      openComposer({ editingId: ann.id, targetEl: target, label: ann.anchor.label || '批注目标', kind: ann.kind, note: ann.note, anchor: ann.anchor });
    });
    els.inspector.addEventListener('click', function (evt) {
      const enter = evt.target.closest('[data-anno-enter]');
      if (enter) { app.setMode('annotate'); return; }
      const filter = evt.target.closest('[data-anno-filter]');
      if (filter) { app.state.annoFilter = filter.dataset.annoFilter; app.renderInspector(); return; }
      const action = evt.target.closest('[data-anno-action]');
      if (!action) return;
      const id = action.dataset.annoId;
      if (action.dataset.annoAction === 'locate') locate(id, false);
      else if (action.dataset.annoAction === 'edit') locate(id, true);
      else if (action.dataset.annoAction === 'resolve') toggleResolve(id);
      else if (action.dataset.annoAction === 'delete') removeAnn(id);
    });
    els.composer.addEventListener('submit', function (evt) { evt.preventDefault(); saveComposer(); });
    els.composer.addEventListener('click', function (evt) {
      if (evt.target.closest('[data-anno-cancel]')) { cancelComposer(); return; }
      const kind = evt.target.closest('[data-anno-kind]');
      if (kind) { composer.kind = kind.dataset.annoKind; renderKinds(); return; }
    });
    els.composer.addEventListener('keydown', onComposerKey);
    els.composer.addEventListener('input', function () {
      els.error.hidden = true;
      els.note.removeAttribute('aria-invalid');
    });
  }

  function init(appInstance) {
    app = appInstance;
    els = {
      stage: document.getElementById('stage'), inspector: document.getElementById('inspector'),
      pins: document.getElementById('annoPins'), hoverBox: document.getElementById('annoHoverBox'),
      targetBox: document.getElementById('annoTargetBox'), composer: document.getElementById('annoComposer'),
      composerTarget: document.getElementById('annoComposerTarget'), kinds: document.getElementById('annoKinds'),
      note: document.getElementById('annoNote'), error: document.getElementById('annoError'),
      submit: document.getElementById('annoSubmit'), kicker: document.getElementById('annoComposerKicker')
    };
    bind();
  }

  function onModeChange(prev, next) {
    if (prev === 'annotate' && next !== 'annotate') {
      cancelComposer();
      hideHover();
      targetEl = null;
      els.targetBox.hidden = true;
      app.state.selectedAnnoId = null;
    }
    if (next !== 'annotate' && composer.open) cancelComposer();
  }

  function onStageRendered() {
    targetEl = null;
    els.targetBox.hidden = true;
    hideHover();
    sync();
  }

  CB.anno = { init, renderPins, sync, renderPanel, cancelComposer, onModeChange, onStageRendered, locate, scheduleSync };
})();
