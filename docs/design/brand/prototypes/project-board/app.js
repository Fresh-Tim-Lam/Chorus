/* 项目看板原型 · 应用编排：状态、视图路由、编辑事件、拖拽、导入导出与双模式同步。 */
(function () {
  const CB = window.ChorusBoard;
  const U = CB.util;
  const e = U.esc;
  const icon = U.icon;
  const VIEWS = ['overview', 'items', 'graph', 'milestones'];
  const state = {
    data: null, source: null, annotations: [],
    view: 'overview', mode: 'browse', selection: { type: null, id: null },
    laneFilter: 'all', query: '', inspectorOpen: false, inspectorTab: 'detail',
    annoFilter: 'open', selectedAnnoId: null, storageMode: CB.store.storageMode(),
    storageSource: 'seed', saveStatus: 'clean', saveError: '', lastSavedAt: null,
    loadError: null, corruptRaw: null, warning: null, pendingExternal: null, dragItemId: null
  };
  let saveTimer = 0;
  const els = {};

  function isTyping(el) {
    return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
  }
  function findItem(id) { return state.data.items.find(function (item) { return item.id === id; }); }
  function findMilestone(id) { return (state.data.milestones || []).find(function (m) { return m.id === id; }); }
  function hashView() { const raw = window.location.hash.replace(/^#/, ''); return VIEWS.indexOf(raw) >= 0 ? raw : 'overview'; }
  function setHash(view) { try { if (window.location.hash.replace(/^#/, '') !== view) window.location.hash = view; } catch (error) { /* file:// 下个别浏览器禁止改 hash，不影响使用 */ } }
  function syncSearchInput() {
    if (!els.searchInput) return;
    if (els.searchInput.value !== state.query) els.searchInput.value = state.query;
    els.searchClear.hidden = !state.query;
  }
  function exportPayload() {
    return { schema: CB.store.SCHEMA, exportedAt: new Date().toISOString(), source: state.source, data: state.data, annotations: state.annotations };
  }
  function exportNow() {
    const name = 'chorus-project-board-' + new Date().toISOString().slice(0, 10) + '.json';
    U.download(name, JSON.stringify(exportPayload(), null, 2));
    U.toast('已导出 ' + name);
  }

  /* ---------- 渲染 ---------- */
  function contextHtml() {
    const project = state.data.project;
    let hint = '';
    if (state.mode === 'browse') hint = '<strong>浏览</strong> · 点击卡片或节点看详情；切到「编辑」维护，切到「批注」选任意元素。';
    else if (state.mode === 'edit') hint = '<strong>编辑</strong> · 虚线字段直接改；卡片底部下拉或拖 ⠿ 改状态；点卡片在右侧编辑全部字段。';
    else hint = '<strong>批注</strong> · 点击任意内容元素，或拖选文字后再点；Esc 退出；顶部栏与侧栏不会被选中。';
    let saveText = '示例数据 · 未改动';
    if (state.saveStatus === 'saving') saveText = '保存中…';
    else if (state.saveStatus === 'saved') saveText = '已保存 ' + U.clock(state.lastSavedAt);
    else if (state.saveStatus === 'error') saveText = '保存失败';
    else if (state.loadError) saveText = '尚未保存';
    else if (state.storageSource === 'storage') saveText = '已载入本地草稿';
    return '<span class="badge badge--amber"><span class="dot dot--amber"></span>' + e(project.phase + ' · ' + project.phaseLabel) + '</span>' +
      '<span class="contextbar__hint">' + hint + '</span><span class="contextbar__spacer"></span>' +
      '<span class="contextbar__meta">' +
        '<span class="save-state" data-state="' + e(state.saveStatus) + '"><span class="dot"></span>' + e(saveText) + '</span>' +
        '<span>来源 ' + e(state.source.document) + ' · 核验 ' + e(state.source.verifiedAt) + '</span>' +
        '<span class="mode-chip" data-storage="' + e(state.storageMode) + '">' + e(CB.store.storageText(state.storageMode)) + '</span>' +
      '</span>';
  }

  function bannerHtml() {
    let html = '';
    if (state.loadError) {
      html += '<div class="banner banner--danger" role="alert">' + icon('warning') + '<span><strong>读取本地草稿失败，已展示示例数据。</strong> ' + e(state.loadError.join(' ')) + '</span>' +
        '<span class="banner__actions"><button class="btn btn--sm" type="button" data-banner-action="download-corrupt">下载损坏草稿</button>' +
        '<button class="btn btn--sm btn--danger" type="button" data-banner-action="reset-draft">重置为示例数据</button>' +
        '<button class="btn btn--sm btn--ghost" type="button" data-banner-action="dismiss-load">知道了</button></span></div>';
    }
    if (state.warning && !state.saveError) {
      html += '<div class="banner banner--warn">' + icon('info') + '<span><strong>提示：</strong>' + e(state.warning) + '</span>' +
        '<span class="banner__actions"><button class="btn btn--sm btn--ghost" type="button" data-banner-action="dismiss-warning">知道了</button></span></div>';
    }
    if (state.saveError) {
      html += '<div class="banner banner--danger" role="alert">' + icon('warning') + '<span><strong>保存失败：' + e(state.saveError) + '。</strong>当前修改只在本次打开有效，请立即导出 JSON 备份。</span>' +
        '<span class="banner__actions"><button class="btn btn--sm btn--primary" type="button" data-banner-action="export-now">' + icon('download') + '导出 JSON</button></span></div>';
    }
    if (state.pendingExternal) {
      html += '<div class="banner banner--warn">' + icon('info') + '<span><strong>另一标签页更新了本地草稿。</strong>你正在输入，未自动覆盖；结束输入后可载入最新。</span>' +
        '<span class="banner__actions"><button class="btn btn--sm btn--amber" type="button" data-banner-action="apply-external">载入最新</button>' +
        '<button class="btn btn--sm btn--ghost" type="button" data-banner-action="dismiss-external">忽略</button></span></div>';
    }
    return html;
  }

  function renderChrome() {
    document.body.dataset.mode = state.mode;
    document.body.dataset.storage = state.storageMode;
    document.body.classList.toggle('has-inspector', state.inspectorOpen);
    els.navButtons.forEach(function (btn) {
      const active = btn.dataset.view === state.view;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
    });
    els.modeButtons.forEach(function (btn) {
      const active = btn.dataset.mode === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const openCount = state.annotations.filter(function (a) { return a.status === 'open'; }).length;
    els.annoBadge.hidden = openCount === 0;
    els.annoBadge.textContent = String(openCount);
    els.contextbar.innerHTML = contextHtml();
    els.bannerSlot.innerHTML = bannerHtml();
    syncSearchInput();
  }
  function renderStage() {
    state.dragItemId = null;
    els.stage.innerHTML = CB.views[state.view](state);
    U.hydrateIcons(els.stage);
    CB.anno.onStageRendered();
  }
  function renderInspector() {
    if (!state.inspectorOpen) { els.inspector.innerHTML = ''; return; }
    els.inspector.innerHTML = CB.inspector.render(state);
    U.hydrateIcons(els.inspector);
  }
  function renderAll() {
    renderChrome();
    renderStage();
    renderInspector();
    window.requestAnimationFrame(function () { CB.anno.scheduleSync(); });
  }

  /* ---------- 持久化 ---------- */
  function persistNow() {
    window.clearTimeout(saveTimer);
    saveTimer = 0;
    state.saveStatus = 'saving';
    renderChrome();
    const result = CB.store.save(exportPayload());
    if (result.ok) {
      state.saveStatus = 'saved';
      state.lastSavedAt = new Date().toISOString();
      state.saveError = '';
      state.storageSource = 'storage';
      if (state.loadError) { state.loadError = null; state.corruptRaw = null; }
      if (state.warning) state.warning = null;
    } else {
      state.saveStatus = 'error';
      state.saveError = result.error || '浏览器拒绝写入';
    }
    renderChrome();
    return result.ok;
  }
  function scheduleSave() {
    window.clearTimeout(saveTimer);
    state.saveStatus = 'saving';
    renderChrome();
    saveTimer = window.setTimeout(persistNow, 160);
  }

  /* ---------- 视图 / 模式 / 检查器 ---------- */
  function setView(view, opts) {
    const o = opts || {};
    if (VIEWS.indexOf(view) < 0) view = 'overview';
    if (o.lane) { state.laneFilter = o.lane; state.query = ''; }
    else if (o.reset || o.locate || o.fromHash || view !== 'items' || state.view !== view) { state.laneFilter = 'all'; state.query = ''; }
    CB.anno.cancelComposer();
    state.view = view;
    if (!o.fromHash) setHash(view);
    renderAll();
  }
  function openInspector(tab) {
    state.inspectorOpen = true;
    if (tab) state.inspectorTab = tab;
    document.body.classList.add('has-inspector');
    renderInspector();
    CB.anno.scheduleSync();
  }
  function closeInspector() {
    state.inspectorOpen = false;
    document.body.classList.remove('has-inspector');
    renderInspector();
    if (state.mode !== 'annotate') renderStage();
    CB.anno.scheduleSync();
  }
  function setMode(next) {
    if (['browse', 'edit', 'annotate'].indexOf(next) < 0 || state.mode === next) return;
    const prev = state.mode;
    state.mode = next;
    if (next === 'annotate') {
      if (window.matchMedia('(min-width: 1041px)').matches) { state.inspectorOpen = true; state.inspectorTab = 'annotations'; }
      else state.inspectorOpen = false;
    }
    CB.anno.onModeChange(prev, next);
    renderAll();
  }
  function selectItem(id) {
    if (state.mode === 'annotate') return;
    if (!findItem(id)) return;
    state.selection = { type: 'item', id: id };
    state.inspectorOpen = true;
    state.inspectorTab = 'detail';
    renderChrome();
    renderStage();
    renderInspector();
    window.requestAnimationFrame(function () { CB.anno.scheduleSync(); });
  }
  function selectMilestone(id) {
    if (state.mode === 'annotate') return;
    if (!findMilestone(id)) return;
    state.selection = { type: 'milestone', id: id };
    state.inspectorOpen = true;
    state.inspectorTab = 'detail';
    renderChrome();
    renderStage();
    renderInspector();
    window.requestAnimationFrame(function () { CB.anno.scheduleSync(); });
  }
  function setLaneFilter(lane) {
    state.laneFilter = CB.store.LANE_IDS.indexOf(lane) >= 0 ? lane : 'all';
    if (state.view !== 'items') { state.view = 'items'; setHash('items'); renderChrome(); }
    renderStage();
  }

  /* ---------- 事项创建 / 移动 / 删除 ---------- */
  function nextId(lane) {
    const laneMeta = state.data.lanes.find(function (l) { return l.id === lane; }) || { prefix: 'IT' };
    const prefix = laneMeta.prefix || 'IT';
    let max = 0, width = prefix === 'CG' ? 3 : 2;
    state.data.items.forEach(function (item) {
      const m = String(item.id).match(new RegExp('^' + prefix + '-(\\d+)$'));
      if (m) { max = Math.max(max, parseInt(m[1], 10)); width = Math.max(width, m[1].length); }
    });
    return prefix + '-' + String(max + 1).padStart(width, '0');
  }
  function createItem(fields) {
    const lane = CB.store.LANE_IDS.indexOf(fields.lane) >= 0 ? fields.lane : 'doing';
    const id = nextId(lane);
    const item = { id: id, lane: lane, title: fields.title, owner: fields.owner || '', source: fields.source || '', date: new Date().toISOString().slice(0, 10) };
    if (fields.detail) {
      if (lane === 'doing') item.next = fields.detail;
      else if (lane === 'blocked') item.reason = fields.detail;
      else if (lane === 'unclaimed' || lane === 'confirmed') item.statusNote = fields.detail;
      else item.evidence = fields.detail;
    }
    state.data.items.push(item);
    state.query = '';
    state.laneFilter = 'all';
    state.view = 'items';
    setHash('items');
    state.selection = { type: 'item', id: id };
    state.inspectorOpen = true;
    state.inspectorTab = 'detail';
    persistNow();
    renderAll();
    U.toast('已新建 ' + id);
    return id;
  }
  function moveItem(id, lane) {
    const item = findItem(id);
    if (!item || CB.store.LANE_IDS.indexOf(lane) < 0 || item.lane === lane) return;
    const old = item.lane;
    item.lane = lane;
    persistNow();
    renderAll();
    U.toast(id + ' 已从「' + CB.store.LANE_LABELS[old] + '」移到「' + CB.store.LANE_LABELS[lane] + '」');
  }
  function confirmDeleteItem(id) {
    const item = findItem(id);
    if (!item) return;
    const index = state.data.items.indexOf(item);
    U.confirmDialog({
      title: '删除事项 ' + id + '？',
      body: '会从本地草稿移除这条事项；挂在该事项上的批注将保留为「失联批注」，可在批注面板单独删除。',
      confirmLabel: '删除事项', danger: true,
      onConfirm: function () {
        state.data.items.splice(index, 1);
        if (state.selection.type === 'item' && state.selection.id === id) state.selection = { type: null, id: null };
        persistNow();
        renderAll();
        U.toast('已删除 ' + id, {
          actionLabel: '撤销', duration: 6000,
          onAction: function () {
            if (findItem(id)) return;
            state.data.items.splice(Math.min(index, state.data.items.length), 0, item);
            persistNow();
            renderAll();
          }
        });
      }
    });
  }
  function confirmReset() {
    U.confirmDialog({
      title: '恢复示例数据？', body: '会用 todo-map 第一版示例替换当前本地草稿和批注；建议先导出 JSON 备份。',
      confirmLabel: '恢复示例数据', danger: true, onConfirm: resetToSeed
    });
  }
  function resetToSeed() {
    CB.anno.cancelComposer();
    const seed = CB.store.seed();
    state.data = seed.data; state.source = seed.source; state.annotations = seed.annotations || [];
    state.selection = { type: null, id: null }; state.query = ''; state.laneFilter = 'all';
    state.inspectorOpen = false; state.inspectorTab = 'detail'; state.selectedAnnoId = null; state.annoFilter = 'open';
    state.loadError = null; state.corruptRaw = null; state.warning = null; state.pendingExternal = null; state.saveError = '';
    state.view = 'overview'; setHash('overview');
    persistNow();
    renderAll();
    U.toast('已恢复示例数据');
  }

  /* ---------- 导入 / 跨标签页同步 ---------- */
  function replacePayload(payload, opts) {
    CB.anno.cancelComposer();
    state.data = payload.data; state.source = payload.source; state.annotations = payload.annotations || [];
    state.selection = { type: null, id: null }; state.selectedAnnoId = null;
    state.inspectorOpen = false; state.inspectorTab = 'detail';
    state.query = ''; state.laneFilter = 'all'; state.annoFilter = 'open';
    state.loadError = null; state.corruptRaw = null; state.warning = null; state.pendingExternal = null; state.saveError = '';
    if (VIEWS.indexOf(state.view) < 0) state.view = 'overview';
    persistNow();
    renderAll();
    U.toast('已导入 ' + state.data.items.length + ' 条事项、' + state.annotations.length + ' 条批注');
  }
  function applyExternal(payload, notify) {
    const prevSelection = state.selection;
    state.data = payload.data; state.source = payload.source; state.annotations = payload.annotations || [];
    if (prevSelection.type === 'item' && !findItem(prevSelection.id)) state.selection = { type: null, id: null };
    if (prevSelection.type === 'milestone' && !findMilestone(prevSelection.id)) state.selection = { type: null, id: null };
    if (state.selectedAnnoId && !state.annotations.some(function (a) { return a.id === state.selectedAnnoId; })) state.selectedAnnoId = null;
    state.pendingExternal = null; state.storageSource = 'storage'; state.saveStatus = 'saved'; state.lastSavedAt = new Date().toISOString(); state.saveError = '';
    renderAll();
    if (notify) U.toast('已同步另一标签页的修改');
  }
  function onStorage(evt) {
    if (state.storageMode !== 'local' || evt.key !== CB.store.KEY || !evt.newValue) return;
    let payload;
    try {
      const result = CB.store.validate(JSON.parse(evt.newValue));
      if (!result.ok) return;
      payload = result.payload;
    } catch (error) { return; }
    if (isTyping(document.activeElement)) {
      state.pendingExternal = payload;
      renderChrome();
    } else applyExternal(payload, true);
  }

  /* ---------- 内联与检查器编辑 ---------- */
  function commitInline(el) {
    const entity = el.dataset.inlineEntity;
    const field = el.dataset.field;
    const text = el.textContent.replace(/\u00a0/g, ' ').replace(/\s*\n\s*/g, ' ').trim();
    const original = el.dataset.original || '';
    if (!text) { el.textContent = original; U.toast('内容不能为空，已恢复原值'); return; }
    if (text === original) return;
    if (entity === 'project') {
      state.data.project[field] = text;
    } else {
      const item = findItem(el.dataset.id);
      if (!item) return;
      item[field] = text;
      if (field === 'title' && state.inspectorOpen && state.inspectorTab === 'detail' && state.selection.type === 'item' && state.selection.id === item.id) renderInspector();
    }
    el.dataset.original = text;
    scheduleSave();
  }
  function setEntityField(entity, id, field, value) {
    if (entity === 'item') {
      const item = findItem(id);
      if (!item) return;
      if (field === 'lane') { if (CB.store.LANE_IDS.indexOf(value) >= 0) item.lane = value; return; }
      item[field] = value;
    } else if (entity === 'milestone') {
      const m = findMilestone(id);
      if (m) m[field] = value;
    }
  }
  function onInspectorInput(evt) {
    const el = evt.target.closest('[data-entity][data-field]');
    if (!el || el.tagName === 'SELECT') return;
    setEntityField(el.dataset.entity, el.dataset.id, el.dataset.field, el.value);
    scheduleSave();
  }
  function onInspectorChange(evt) {
    const el = evt.target.closest('[data-entity][data-field]');
    if (!el) return;
    const field = el.dataset.field;
    let value = el.value;
    if ((field === 'title') && !value.trim()) {
      value = el.dataset.original || '';
      el.value = value;
      U.toast('标题不能为空，已恢复原值');
    }
    setEntityField(el.dataset.entity, el.dataset.id, field, value);
    persistNow();
    renderStage();
    if (field === 'lane') renderInspector();
    CB.anno.scheduleSync();
  }

  /* ---------- 事件绑定 ---------- */
  function onAppClick(evt) {
    const target = evt.target;
    if (!(target instanceof Element)) return;
    const viewBtn = target.closest('[data-view]');
    if (viewBtn && els.topbar.contains(viewBtn)) { setView(viewBtn.dataset.view, { reset: true }); return; }
    const brand = target.closest('[data-goto-view]');
    if (brand) { setView(brand.dataset.gotoView, { reset: true }); return; }
    const modeBtn = target.closest('[data-mode]');
    if (modeBtn && els.topbar.contains(modeBtn)) { setMode(modeBtn.dataset.mode); return; }
    if (target.closest('[data-open-data]')) { CB.dialogs.openData(); return; }
    if (target.closest('[data-open-annotations]')) {
      if (state.inspectorOpen && state.inspectorTab === 'annotations') closeInspector(); else openInspector('annotations');
      return;
    }
    if (target.closest('#searchClear')) { evt.preventDefault(); state.query = ''; syncSearchInput(); renderStage(); return; }
    const laneBtn = target.closest('[data-goto-lane]');
    if (laneBtn) { setView('items', { lane: laneBtn.dataset.gotoLane }); return; }
    const filterBtn = target.closest('[data-lane-filter]');
    if (filterBtn) { setLaneFilter(filterBtn.dataset.laneFilter); return; }
    const tabBtn = target.closest('[data-inspector-tab]');
    if (tabBtn) { state.inspectorTab = tabBtn.dataset.inspectorTab; renderInspector(); CB.anno.scheduleSync(); return; }
    if (target.closest('[data-close-inspector]')) { closeInspector(); return; }
    const actionBtn = target.closest('[data-action]');
    if (actionBtn) {
      const action = actionBtn.dataset.action;
      if (action === 'add-item') { CB.dialogs.openNewItem(); return; }
      if (action === 'reset-demo') { confirmReset(); return; }
      if (action === 'clear-search') { state.query = ''; syncSearchInput(); renderChrome(); renderStage(); return; }
      if (action === 'clear-filters') { state.query = ''; state.laneFilter = 'all'; syncSearchInput(); renderChrome(); renderStage(); return; }
      if (action === 'delete-item') { confirmDeleteItem(actionBtn.dataset.id); return; }
      if (action === 'show-annotations') { openInspector('annotations'); return; }
    }
  }

  function onStageClick(evt) {
    const target = evt.target;
    if (!(target instanceof Element) || state.mode === 'annotate') return;
    if (target.closest('select, option, [contenteditable="true"], [data-drag-item], input, textarea')) return;
    const itemBtn = target.closest('[data-select-item]');
    if (itemBtn) { selectItem(itemBtn.dataset.selectItem); return; }
    const msBtn = target.closest('[data-select-milestone]');
    if (msBtn) { selectMilestone(msBtn.dataset.selectMilestone); }
  }
  function onStageFocusIn(evt) {
    const el = evt.target.closest('[data-inline-entity]');
    if (el) el.dataset.original = el.textContent.replace(/\u00a0/g, ' ').replace(/\s*\n\s*/g, ' ').trim();
  }
  function onStageFocusOut(evt) {
    const el = evt.target.closest('[data-inline-entity]');
    if (el) commitInline(el);
  }
  function onStageKeyDown(evt) {
    const el = evt.target.closest('[contenteditable="true"]');
    if (!el) return;
    if (evt.key === 'Enter') { evt.preventDefault(); evt.stopPropagation(); el.blur(); }
    else if (evt.key === 'Escape') {
      evt.preventDefault(); evt.stopPropagation();
      el.textContent = el.dataset.original || el.textContent;
      el.blur();
    }
  }
  function onStagePaste(evt) {
    const el = evt.target.closest('[contenteditable="true"]');
    if (!el) return;
    evt.preventDefault();
    const text = (evt.clipboardData && evt.clipboardData.getData('text/plain') || '').replace(/\s+/g, ' ');
    if (!text) return;
    if (!document.execCommand('insertText', false, text)) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount) { sel.deleteFromDocument(); sel.getRangeAt(0).insertNode(document.createTextNode(text)); sel.collapseToEnd(); }
    }
  }
  function onStageChange(evt) {
    const sel = evt.target.closest('[data-quick-lane]');
    if (sel) moveItem(sel.dataset.quickLane, sel.value);
  }
  function clearDragClasses() {
    els.stage.querySelectorAll('.is-dragging, .is-dragover').forEach(function (el) { el.classList.remove('is-dragging', 'is-dragover'); });
  }
  function onDragStart(evt) {
    const grip = evt.target.closest('[data-drag-item]');
    if (!grip) return;
    const id = grip.dataset.dragItem;
    state.dragItemId = id;
    if (evt.dataTransfer) { evt.dataTransfer.effectAllowed = 'move'; evt.dataTransfer.setData('text/plain', id); }
    const card = grip.closest('.item-card');
    if (card) card.classList.add('is-dragging');
  }
  function onDragOver(evt) {
    if (!state.dragItemId) return;
    const lane = evt.target.closest('[data-drop-lane]');
    if (!lane) return;
    evt.preventDefault();
    if (evt.dataTransfer) evt.dataTransfer.dropEffect = 'move';
    els.stage.querySelectorAll('.lane.is-dragover').forEach(function (l) { if (l !== lane) l.classList.remove('is-dragover'); });
    lane.classList.add('is-dragover');
  }
  function onDrop(evt) {
    const lane = evt.target.closest('[data-drop-lane]');
    if (!lane) return;
    const id = (evt.dataTransfer && evt.dataTransfer.getData('text/plain')) || state.dragItemId;
    evt.preventDefault();
    clearDragClasses();
    state.dragItemId = null;
    if (id) moveItem(id, lane.dataset.dropLane);
  }
  function onBannerClick(evt) {
    const btn = evt.target.closest('[data-banner-action]');
    if (!btn) return;
    const action = btn.dataset.bannerAction;
    if (action === 'download-corrupt') U.download('chorus-project-board-corrupt.json', state.corruptRaw || '', 'application/json');
    else if (action === 'dismiss-load') { state.loadError = null; state.corruptRaw = null; renderChrome(); }
    else if (action === 'reset-draft') confirmReset();
    else if (action === 'dismiss-warning') { state.warning = null; renderChrome(); }
    else if (action === 'export-now') exportNow();
    else if (action === 'apply-external' && state.pendingExternal) applyExternal(state.pendingExternal, true);
    else if (action === 'dismiss-external') { state.pendingExternal = null; renderChrome(); }
  }
  function onSearchInput() {
    state.query = els.searchInput.value;
    els.searchClear.hidden = !state.query;
    if (state.view !== 'items') {
      CB.anno.cancelComposer();
      state.view = 'items';
      setHash('items');
      renderChrome();
    }
    renderStage();
    renderInspector();
  }
  function onGlobalKeyDown(evt) {
    if (document.querySelector('dialog[open]')) return;
    const active = document.activeElement;
    if (evt.key === '/' && !isTyping(active)) {
      evt.preventDefault();
      els.searchInput.focus();
      return;
    }
    if (evt.key === 'Escape') {
      if (state.mode === 'annotate') { evt.preventDefault(); setMode('browse'); return; }
      if (state.inspectorOpen) { evt.preventDefault(); closeInspector(); }
    }
  }
  function bind() {
    els.app.addEventListener('click', onAppClick);
    els.stage.addEventListener('click', onStageClick);
    els.stage.addEventListener('focusin', onStageFocusIn);
    els.stage.addEventListener('focusout', onStageFocusOut);
    els.stage.addEventListener('keydown', onStageKeyDown);
    els.stage.addEventListener('paste', onStagePaste);
    els.stage.addEventListener('change', onStageChange);
    els.stage.addEventListener('dragstart', onDragStart);
    els.stage.addEventListener('dragover', onDragOver);
    els.stage.addEventListener('dragleave', function (evt) { const lane = evt.target.closest && evt.target.closest('[data-drop-lane]'); if (lane && !(evt.relatedTarget && lane.contains(evt.relatedTarget))) lane.classList.remove('is-dragover'); });
    els.stage.addEventListener('drop', onDrop);
    els.stage.addEventListener('dragend', function () { state.dragItemId = null; clearDragClasses(); });
    els.bannerSlot.addEventListener('click', onBannerClick);
    els.searchInput.addEventListener('input', onSearchInput);
    els.searchInput.addEventListener('keydown', function (evt) {
      if (evt.key === 'Escape' && state.query) { evt.preventDefault(); evt.stopPropagation(); state.query = ''; syncSearchInput(); renderStage(); els.searchInput.blur(); }
    });
    els.inspector.addEventListener('input', onInspectorInput);
    els.inspector.addEventListener('change', onInspectorChange);
    els.inspector.addEventListener('focusin', function (evt) { const el = evt.target.closest('[data-entity][data-field]'); if (el) el.dataset.original = el.value; });
    document.addEventListener('keydown', onGlobalKeyDown);
    window.addEventListener('hashchange', function () {
      const view = hashView();
      if (view === state.view) return;
      setView(view, { fromHash: true });
    });
    window.addEventListener('storage', onStorage);
    window.addEventListener('beforeunload', function () { if (saveTimer) persistNow(); });
  }

  const app = {
    state: state, setView: setView, setMode: setMode, openInspector: openInspector, closeInspector: closeInspector,
    renderAll: renderAll, renderChrome: renderChrome, renderStage: renderStage, renderInspector: renderInspector,
    persistNow: persistNow, replacePayload: replacePayload, confirmReset: confirmReset, exportNow: exportNow,
    nextId: nextId, createItem: createItem
  };

  function boot() {
    const loaded = CB.store.load();
    state.data = loaded.payload.data; state.source = loaded.payload.source;
    state.annotations = loaded.payload.annotations || [];
    state.storageSource = loaded.source;
    if (loaded.ok) state.warning = loaded.warning || null;
    else { state.loadError = loaded.error; state.corruptRaw = loaded.raw; state.warning = null; }
    state.view = hashView();
    els.app = document.getElementById('app');
    els.topbar = els.app.querySelector('.topbar');
    els.stage = document.getElementById('stage');
    els.inspector = document.getElementById('inspector');
    els.contextbar = document.getElementById('contextbar');
    els.bannerSlot = document.getElementById('bannerSlot');
    els.searchInput = document.getElementById('searchInput');
    els.searchClear = document.getElementById('searchClear');
    els.annoBadge = document.getElementById('annoBadge');
    els.navButtons = Array.prototype.slice.call(document.querySelectorAll('.mainnav__btn'));
    els.modeButtons = Array.prototype.slice.call(document.querySelectorAll('.mode-btn'));
    U.hydrateIcons(document);
    CB.app = app;
    CB.dialogs.init(app);
    CB.anno.init(app);
    bind();
    renderAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
