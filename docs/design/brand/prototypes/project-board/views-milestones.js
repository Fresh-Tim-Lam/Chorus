/* 项目看板原型 · 里程碑视图（P0–P7 + 其他里程碑视图 + 来源待补）。 */
(function () {
  const CB = (window.ChorusBoard = window.ChorusBoard || {});
  CB.views = CB.views || {};
  const e = CB.util.esc;

  const STATUS_TEXT = { doing: '进行中', done: '已完成', 'not-started': '未开始', unplanned: '未计划' };
  const STATUS_BADGE = { doing: 'badge--amber', done: 'badge--success', 'not-started': '', unplanned: '' };

  CB.views.milestones = function (state) {
    const data = state.data;
    const list = data.milestones || [];
    const selected = state.selection && state.selection.type === 'milestone' ? state.selection.id : null;
    const edit = state.mode === 'edit';

    const pagehead = '<div class="pagehead"><div>' +
      '<p class="eyebrow">里程碑 · 阶段门槛</p><h1>里程碑</h1>' +
      '<p class="pagehead__sub">从 P0 到 P7 的进入条件与风险；没有基线不得进入 active。' + (edit ? '编辑模式下点击里程碑可在右侧改状态、内容、进入条件与风险。' : '') + '</p>' +
      '</div><div class="pagehead__meta">当前 ' + e(data.project.phase) + ' · ' + e(data.project.phaseLabel) + '</div></div>';

    const timeline = list.length ? '<div class="timeline">' + list.map(function (m, index) {
      const badge = STATUS_BADGE[m.status] || '';
      return '<button class="milestone' + (selected === m.id ? ' is-selected' : '') + '" type="button" data-select-milestone="' + e(m.id) + '" data-status="' + e(m.status) + '"' +
        ' data-anno-key="milestone:' + e(m.id) + '" data-anno-name="' + e('里程碑 · ' + m.id + ' ' + m.title) + '" aria-label="' + e(m.id + ' ' + m.title + ' · ' + (STATUS_TEXT[m.status] || m.status)) + '">' +
        '<span class="milestone__rail"><span class="milestone__id">' + e(m.label || m.id) + '</span><span class="milestone__line"></span></span>' +
        '<span class="milestone__body">' +
          '<span class="milestone__top"><span class="milestone__title">' + e(m.title) + '</span><span class="badge ' + badge + '">' + e(STATUS_TEXT[m.status] || m.status) + '</span></span>' +
          '<span class="milestone__content" style="display:block">' + e(m.content || '') + '</span>' +
          '<span class="milestone__grid">' +
            '<span class="milestone__cell"><b>进入下一阶段条件</b><span>' + e(m.enter || '待补') + '</span></span>' +
            '<span class="milestone__cell milestone__cell--risk"><b>风险 / 范围蔓延</b><span>' + e(m.risk || '未记录') + '</span></span>' +
          '</span>' +
        '</span></button>';
    }).join('') + '</div>' : '<div class="empty-state"><span class="empty-state__art">' + CB.util.icon('milestone') + '</span><h3>还没有里程碑</h3><p>在「数据」中导入包含 milestones 数组的 JSON。</p></div>';

    const others = (data.otherViews || []).length ? '<section class="section" data-anno-key="milestones:others" data-anno-name="其他里程碑视图">' +
      '<div class="section__head"><div><h2 class="section__title">其他里程碑视图</h2><p class="section__sub">按 todo-map §6 的既有分组；不替代 P0–P7 主阶段。</p></div></div>' +
      '<div class="other-grid">' + data.otherViews.map(function (view) {
        return '<article class="other-card" data-anno-key="other:' + e(view.id) + '" data-anno-name="' + e('视图 · ' + view.title) + '">' +
          '<div class="other-card__head"><h3 class="other-card__title">' + e(view.title) + '</h3><span class="badge">' + e(view.status || '') + '</span></div>' +
          '<ul class="other-card__points">' + (view.points || []).map(function (p) { return '<li>' + e(p) + '</li>'; }).join('') + '</ul>' +
          (view.risk ? '<p class="other-card__risk"><b>风险：</b>' + e(view.risk) + '</p>' : '') +
        '</article>';
      }).join('') + '</div></section>' : '';

    const gaps = (data.gaps || []).length ? '<section class="gaps-card" data-anno-key="milestones:gaps" data-anno-name="来源待补">' +
      '<h2 class="section__title">来源待补</h2>' +
      '<p class="section__sub">现有文件没有写清日期、owner 或证据的条目，统一保留为待补，不臆造。</p>' +
      '<ul>' + data.gaps.map(function (g) { return '<li>' + e(g) + '</li>'; }).join('') + '</ul></section>' : '';

    return '<div class="view" data-view-root="milestones">' + pagehead +
      '<section class="section" style="margin-top:0" data-anno-key="milestones:timeline" data-anno-name="阶段时间线">' + timeline + '</section>' +
      others + gaps + '</div>';
  };
})();
