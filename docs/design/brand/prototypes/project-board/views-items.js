/* 项目看板原型 · 事项看板（进行中 / 阻塞 / 待认领 / 已确认 / 最近完成）。 */
(function () {
  const CB = (window.ChorusBoard = window.ChorusBoard || {});
  CB.views = CB.views || {};
  const e = CB.util.esc;
  const icon = CB.util.icon;
  const LANES = ['doing', 'blocked', 'unclaimed', 'confirmed', 'done'];

  function matches(item, query) {
    if (!query) return true;
    const haystack = [item.id, item.title, item.owner, item.next, item.depends, item.source, item.reason, item.exit, item.blockType, item.statusNote, item.evidence, item.quote].join(' ').toLowerCase();
    return haystack.indexOf(query) >= 0;
  }

  function laneLabel(lane) { return CB.store.LANE_LABELS[lane] || lane; }
  function short(text, max) { const s = String(text || ''); return s.length > max ? s.slice(0, max) + '…' : s; }

  function footText(item) {
    if (item.lane === 'doing') return ['下一步', item.next || '未填写'];
    if (item.lane === 'blocked') return ['解除', item.exit || item.reason || '解除条件待补'];
    if (item.lane === 'unclaimed') return ['说明', item.statusNote || '待确认'];
    if (item.lane === 'confirmed') return ['拍板', item.quote || item.statusNote || '已确认'];
    return ['证据', item.evidence || '证据位置待补'];
  }

  function tagFor(item) {
    if (item.lane === 'blocked') return '<span class="badge badge--action item-card__tag">' + e(item.blockType || '阻塞') + '</span>';
    if (item.lane === 'confirmed') return '<span class="badge badge--success item-card__tag">已确认</span>';
    if (item.lane === 'done') return '<span class="badge item-card__tag">' + e(CB.util.shortDate(item.date)) + '</span>';
    if (item.lane === 'unclaimed') return '<span class="badge item-card__tag">' + e(item.date === '待确认' ? '待确认' : '未认领') + '</span>';
    return '<span class="badge badge--amber item-card__tag">进行中</span>';
  }

  function card(item, state, edit) {
    const selected = state.selection && state.selection.type === 'item' && state.selection.id === item.id;
    const foot = footText(item);
    const title = edit
      ? '<span class="item-card__title editable" contenteditable="true" spellcheck="false" role="textbox" aria-label="编辑一句话" data-inline-entity="item" data-id="' + e(item.id) + '" data-field="title">' + e(item.title) + '</span>'
      : '<span class="item-card__title">' + e(item.title) + '</span>';
    const owner = edit
      ? '<span class="editable" contenteditable="true" spellcheck="false" role="textbox" aria-label="编辑 owner" data-inline-entity="item" data-id="' + e(item.id) + '" data-field="owner">' + e(item.owner || '未指定') + '</span>'
      : '<span>' + e(item.owner || '未指定') + '</span>';
    const laneSelect = edit ? '<div class="item-card__lane-edit"><label class="sr-only" for="lane-' + e(item.id) + '">更改 ' + e(item.id) + ' 的状态</label>' +
      '<select class="select" id="lane-' + e(item.id) + '" data-quick-lane="' + e(item.id) + '">' + LANES.map(function (lane) {
        return '<option value="' + lane + '"' + (lane === item.lane ? ' selected' : '') + '>状态：' + e(laneLabel(lane)) + '</option>';
      }).join('') + '</select></div>' : '';
    const cardRole = edit ? ' role="group"' : ' tabindex="0" role="button"';
    return '<article class="item-card' + (selected ? ' is-selected' : '') + '" data-select-item="' + e(item.id) + '" data-item-id="' + e(item.id) + '" data-status="' + e(item.lane) + '"' +
      cardRole + ' aria-label="' + e(item.id + ' ' + short(item.title, 40)) + '"' +
      ' data-anno-key="item:' + e(item.id) + '" data-anno-name="' + e(item.id + ' · ' + short(item.title, 26)) + '">' +
      '<div class="item-card__top">' +
        '<span class="item-card__id">' + e(item.id) + '</span>' + tagFor(item) +
        (edit ? '<button class="item-card__grip" type="button" draggable="true" data-drag-item="' + e(item.id) + '" title="拖动到其他状态" aria-label="拖动 ' + e(item.id) + ' 到其他状态">⠿</button>' : '') +
      '</div>' +
      title +
      '<div class="item-card__meta">' + icon('user') + owner + '</div>' +
      '<div class="item-card__foot"><b>' + e(foot[0]) + '：</b>' + e(foot[1]) + '</div>' +
      laneSelect +
    '</article>';
  }

  CB.views.items = function (state) {
    const data = state.data;
    const edit = state.mode === 'edit';
    const query = String(state.query || '').trim().toLowerCase();
    const rawQuery = String(state.query || '').trim();
    const laneFilter = state.laneFilter || 'all';
    const counts = CB.views.parts.counts(data);
    const matched = data.items.filter(function (item) { return matches(item, query); });

    const pagehead = '<div class="pagehead"><div>' +
      '<p class="eyebrow">事项 · todo-map 视图</p><h1>事项</h1>' +
      '<p class="pagehead__sub">按状态查看 IN / BL / WA / CG / DN。' + (edit ? '编辑模式下可直接改卡片字段、用卡片底部状态或拖动 ⠿ 改状态，点击卡片在右侧编辑全部字段。' : '浏览模式点击卡片看详情；切到编辑模式可维护；切到批注模式可选任意元素。') + '</p>' +
      '</div><div class="pagehead__meta">共 ' + data.items.length + ' 条 · 核验 ' + e(data.project.verifiedAt) + '</div></div>';

    if (!data.items.length) {
      return '<div class="view" data-view-root="items">' + pagehead + CB.views.parts.emptyBoard() + '</div>';
    }

    const toolbar = '<div class="board-tools">' +
      '<div class="filter-chips" role="group" aria-label="按状态筛选">' +
        '<button class="chip' + (laneFilter === 'all' ? ' is-active' : '') + '" type="button" data-lane-filter="all">全部 <span class="chip__count">' + data.items.length + '</span></button>' +
        LANES.map(function (lane) {
          return '<button class="chip' + (laneFilter === lane ? ' is-active' : '') + '" type="button" data-lane-filter="' + lane + '">' + e(laneLabel(lane)) + ' <span class="chip__count">' + counts[lane] + '</span></button>';
        }).join('') +
      '</div>' +
      '<div class="board-tools__meta"><span>' + (rawQuery ? '匹配 ' + matched.length + ' 条' : '') + '</span>' +
        (edit ? '<button class="btn btn--amber btn--sm" type="button" data-action="add-item">' + icon('plus') + '新建事项</button>' : '') +
      '</div>' +
    '</div>';

    const summary = rawQuery ? '<div class="search-summary"><span>搜索 <strong>“' + e(rawQuery) + '”</strong>：' + matched.length + ' 条结果' + (laneFilter !== 'all' ? '（限 ' + e(laneLabel(laneFilter)) + '）' : '') + '</span>' +
      '<button class="btn btn--ghost btn--sm" type="button" data-action="clear-search">清除搜索</button></div>' : '';

    let shown = matched;
    if (laneFilter !== 'all') shown = shown.filter(function (item) { return item.lane === laneFilter; });

    if (!shown.length) {
      const scope = rawQuery ? '没有匹配「' + e(rawQuery) + '」的事项' + (laneFilter !== 'all' ? '（当前只看' + e(laneLabel(laneFilter)) + '）' : '') : '「' + e(laneLabel(laneFilter)) + '」里还没有事项';
      const empty = '<div class="empty-state" data-anno-key="items:empty" data-anno-name="筛选无结果">' +
        '<span class="empty-state__art">' + icon('search') + '</span><h3>' + scope + '</h3>' +
        '<p>可以清除搜索或筛选看全部事项；如果这个状态确实还没有事项，切到编辑模式新建，或把卡片拖进来。</p>' +
        '<div class="empty-state__actions">' +
          '<button class="btn btn--primary" type="button" data-action="clear-filters">清除搜索与筛选</button>' +
          (edit ? '<button class="btn" type="button" data-action="add-item">' + icon('plus') + '新建事项</button>' : '') +
        '</div></div>';
      return '<div class="view" data-view-root="items">' + pagehead + toolbar + summary + empty + '</div>';
    }

    const lanesToShow = laneFilter === 'all' ? LANES : [laneFilter];
    const lanesHtml = lanesToShow.map(function (lane) {
      const list = shown.filter(function (item) { return item.lane === lane; });
      const laneMeta = data.lanes.find(function (l) { return l.id === lane; }) || { label: laneLabel(lane), hint: '' };
      const label = laneMeta.label;
      const cards = list.length
        ? list.map(function (item) { return card(item, state, edit); }).join('')
        : '<div class="lane__empty">' + (edit ? '暂无' + e(label) + '事项；可拖动卡片到这里，或用「新建事项」。' : '暂无' + e(label) + '事项。') + '</div>';
      return '<section class="lane" data-lane="' + lane + '" data-drop-lane="' + lane + '" data-anno-key="lane:' + lane + '" data-anno-name="' + e('泳道 · ' + label) + '">' +
        '<header class="lane__head"><span class="lane__dot" aria-hidden="true"></span><h2 class="lane__title">' + e(label) + '</h2><span class="lane__count">' + list.length + '</span></header>' +
        '<p class="lane__hint">' + e(laneMeta.hint || '') + '</p>' +
        '<div class="lane__cards">' + cards + '</div></section>';
    }).join('');

    return '<div class="view" data-view-root="items">' + pagehead + toolbar + summary +
      '<div class="lanes' + (laneFilter !== 'all' ? ' is-single' : '') + '">' + lanesHtml + '</div></div>';
  };
})();
