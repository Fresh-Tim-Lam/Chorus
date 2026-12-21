/* 项目看板原型 · 右侧检查器：事项/里程碑详情（含编辑表单）+ 批注列表壳。 */
(function () {
  const CB = (window.ChorusBoard = window.ChorusBoard || {});
  const e = CB.util.esc;
  const icon = CB.util.icon;
  const LANE_LABEL = { doing: '进行中', blocked: '阻塞', unclaimed: '待认领', confirmed: '已确认', done: '最近完成' };
  const LANE_BADGE = { doing: 'badge--amber', blocked: 'badge--action', unclaimed: '', confirmed: 'badge--success', done: 'badge--success' };
  const M_STATUS = { doing: '进行中', done: '已完成', 'not-started': '未开始', unplanned: '未计划' };
  const FIELDS = {
    doing: [['owner', '负责人'], ['next', '下一步动作', 'textarea'], ['depends', '依赖'], ['source', '来源'], ['date', '日期']],
    blocked: [['blockType', '阻塞类型'], ['reason', '阻塞原因', 'textarea'], ['owner', '责任人'], ['exit', '解除条件', 'textarea'], ['escalate', '升级对象'], ['reviewAt', '下次复核日期'], ['source', '来源']],
    unclaimed: [['owner', '建议归属'], ['statusNote', '状态 / 说明', 'textarea'], ['source', '来源'], ['date', '日期']],
    confirmed: [['owner', '负责人'], ['statusNote', '状态', 'textarea'], ['reviewAt', '下次复核日期'], ['source', '来源'], ['date', '日期']],
    done: [['evidence', '证据位置', 'textarea'], ['source', '来源'], ['date', '日期']]
  };

  function fieldControl(attrs, label, value, type) {
    const id = 'f-' + Math.random().toString(36).slice(2, 8);
    const v = value == null ? '' : String(value);
    const control = type === 'textarea'
      ? '<textarea class="textarea" id="' + id + '" rows="3" ' + attrs + '>' + e(v) + '</textarea>'
      : '<input class="input" id="' + id + '" type="text" ' + attrs + ' value="' + e(v) + '">';
    return '<div class="form-field"><label for="' + id + '">' + e(label) + '</label>' + control + '</div>';
  }

  function itemRead(item) {
    const rows = [];
    if (item.lane === 'doing') rows.push(['负责人', item.owner], ['下一步动作', item.next], ['依赖', item.depends], ['来源', item.source], ['日期', item.date]);
    else if (item.lane === 'blocked') rows.push(['阻塞类型', item.blockType], ['阻塞原因', item.reason], ['责任人', item.owner], ['解除条件', item.exit], ['升级对象', item.escalate], ['下次复核日期', item.reviewAt], ['来源', item.source]);
    else if (item.lane === 'unclaimed') rows.push(['建议归属', item.owner], ['状态 / 说明', item.statusNote], ['来源', item.source], ['日期', item.date]);
    else if (item.lane === 'confirmed') rows.push(['状态', item.statusNote], ['负责人', item.owner], ['下次复核日期', item.reviewAt], ['来源', item.source], ['日期', item.date], ['原阻塞编号', item.formerId]);
    else rows.push(['完成日期', item.date], ['证据位置', item.evidence], ['来源', item.source]);
    return '<dl class="kv">' + rows.filter(function (r) { return r[1]; }).map(function (r) {
      return '<div class="kv__row"><dt>' + e(r[0]) + '</dt><dd>' + e(r[1]) + '</dd></div>';
    }).join('') + '</dl>' + (item.quote ? '<blockquote class="detail-quote"><b>用户原话</b><br>' + e(item.quote) + '</blockquote>' : '');
  }

  function itemForm(item, project) {
    const laneOptions = CB.store.LANE_IDS.map(function (lane) {
      return '<option value="' + lane + '"' + (lane === item.lane ? ' selected' : '') + '>' + e(LANE_LABEL[lane]) + '</option>';
    }).join('');
    const controls = (FIELDS[item.lane] || []).map(function (def) {
      const attrs = 'data-entity="item" data-id="' + e(item.id) + '" data-field="' + def[0] + '"';
      return fieldControl(attrs, def[1], item[def[0]], def[2]);
    }).join('');
    return '<form class="insp-form" id="inspectorForm" autocomplete="off">' +
      '<div class="form-grid">' +
        fieldControl('data-entity="item" data-id="' + e(item.id) + '" data-field="title"', '一句话', item.title) +
        '<div class="form-field"><label for="inspLane">状态</label><select class="select" id="inspLane" data-entity="item" data-id="' + e(item.id) + '" data-field="lane">' + laneOptions + '</select></div>' +
      '</div>' + controls +
      (item.lane === 'confirmed' ? fieldControl('data-entity="item" data-id="' + e(item.id) + '" data-field="quote"', '用户原话（逐字）', item.quote, 'textarea') : '') +
      '<p class="hint" style="margin-top:12px;color:var(--color-text-tertiary);font-size:11px">修改即时写入浏览器本地草稿；拖拽卡片或用状态选择可改归属泳道。</p>' +
      '<div class="form-actions"><button class="btn btn--danger btn--sm is-right" type="button" data-action="delete-item" data-id="' + e(item.id) + '">' + icon('trash') + '删除事项</button></div>' +
    '</form>';
  }

  function milestoneRead(m) {
    return '<dl class="kv">' +
      '<div class="kv__row"><dt>状态</dt><dd>' + e(M_STATUS[m.status] || m.status) + '</dd></div>' +
      '<div class="kv__row"><dt>阶段内容</dt><dd>' + e(m.content || '') + '</dd></div>' +
      '<div class="kv__row"><dt>进入条件</dt><dd>' + e(m.enter || '待补') + '</dd></div>' +
      '<div class="kv__row"><dt>风险</dt><dd>' + e(m.risk || '未记录') + '</dd></div></dl>';
  }

  function milestoneForm(m) {
    const statusOpts = ['doing', 'not-started', 'done', 'unplanned'].map(function (s) {
      return '<option value="' + s + '"' + (s === m.status ? ' selected' : '') + '>' + e(M_STATUS[s]) + '</option>';
    }).join('');
    return '<form class="insp-form" id="inspectorForm" autocomplete="off">' +
      '<div class="form-grid">' +
        fieldControl('data-entity="milestone" data-id="' + e(m.id) + '" data-field="title"', '标题', m.title) +
        '<div class="form-field"><label for="mStatus">状态</label><select class="select" id="mStatus" data-entity="milestone" data-id="' + e(m.id) + '" data-field="status">' + statusOpts + '</select></div>' +
      '</div>' +
      fieldControl('data-entity="milestone" data-id="' + e(m.id) + '" data-field="content"', '阶段内容', m.content, 'textarea') +
      fieldControl('data-entity="milestone" data-id="' + e(m.id) + '" data-field="enter"', '进入下一阶段条件', m.enter, 'textarea') +
      fieldControl('data-entity="milestone" data-id="' + e(m.id) + '" data-field="risk"', '风险 / 范围蔓延', m.risk, 'textarea') +
      '<p class="hint" style="margin-top:12px;color:var(--color-text-tertiary);font-size:11px">里程碑修改即时保存到本地草稿。</p>' +
    '</form>';
  }

  function detailBody(state) {
    const sel = state.selection;
    if (!sel || !sel.type) {
      return '<div class="insp-empty"><span class="insp-empty__art">' + icon('pin') + '</span><h3>选一个事项查看详情</h3>' +
        '<p>' + (state.mode === 'annotate' ? '当前是批注模式：直接点击左侧页面里的任意内容元素。' : '在浏览或编辑模式点击卡片、路径节点或里程碑；编辑模式下这里会变成可编辑表单。') + '</p></div>';
    }
    if (sel.type === 'item') {
      const item = state.data.items.find(function (i) { return i.id === sel.id; });
      if (!item) return '<div class="insp-empty"><span class="insp-empty__art">' + icon('info') + '</span><h3>事项已不存在</h3><p>它可能已被删除或导入的数据替换。</p></div>';
      const edit = state.mode === 'edit';
      const annCount = state.annotations.filter(function (a) { return a.anchor.key === 'item:' + item.id; }).length;
      return '<div class="detail-head"><span class="detail-head__id">' + e(item.id) + '</span><span class="badge ' + LANE_BADGE[item.lane] + '">' + e(LANE_LABEL[item.lane]) + '</span>' +
        (item.formerId ? '<span class="badge">原 ' + e(item.formerId) + '</span>' : '') + (edit ? '<span class="badge badge--amber">编辑中</span>' : '') + '</div>' +
        (edit ? itemForm(item, state.data.project) : '<h2 class="detail-title">' + e(item.title) + '</h2>' + itemRead(item) +
          '<button class="detail-anno-link" type="button" data-action="show-annotations"><span>' + icon('annotate') + ' 关联批注 ' + annCount + ' 条</span><span>打开批注面板 →</span></button>');
    }
    if (sel.type === 'milestone') {
      const m = (state.data.milestones || []).find(function (x) { return x.id === sel.id; });
      if (!m) return '<div class="insp-empty"><span class="insp-empty__art">' + icon('info') + '</span><h3>里程碑已不存在</h3></div>';
      const edit = state.mode === 'edit';
      return '<div class="detail-head"><span class="detail-head__id">' + e(m.id) + '</span><span class="badge badge--amber">里程碑</span>' + (edit ? '<span class="badge badge--amber">编辑中</span>' : '') + '</div>' +
        (edit ? milestoneForm(m) : '<h2 class="detail-title">' + e(m.title) + '</h2>' + milestoneRead(m));
    }
    return '';
  }

  function render(state) {
    if (!state.inspectorOpen) return '';
    const openCount = state.annotations.filter(function (a) { return a.status === 'open'; }).length;
    const all = state.annotations.length;
    const tab = state.inspectorTab || 'detail';
    return '<div class="inspector__head">' +
      '<div class="inspector__tabs" role="tablist" aria-label="侧栏内容">' +
        '<button class="insp-tab' + (tab === 'detail' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'detail') + '" data-inspector-tab="detail">' + icon('pin') + '详情</button>' +
        '<button class="insp-tab' + (tab === 'annotations' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'annotations') + '" data-inspector-tab="annotations">' + icon('annotate') + '批注 <span class="insp-tab__count">' + openCount + '/' + all + '</span></button>' +
      '</div>' +
      '<button class="iconbtn" type="button" data-close-inspector aria-label="关闭侧栏" title="关闭侧栏">' + icon('close') + '</button>' +
    '</div>' +
    '<div class="inspector__body">' + (tab === 'annotations' ? CB.anno.renderPanel(state) : detailBody(state)) + '</div>';
  }

  CB.inspector = { render };
})();
