/* 项目看板原型 · 全景视图（哪一拍 / 关键路径 / 正在推进 / 等用户 / 最近落定）。 */
(function () {
  const CB = (window.ChorusBoard = window.ChorusBoard || {});
  CB.views = CB.views || {};
  const e = CB.util.esc;
  const icon = CB.util.icon;

  function counts(data) {
    const out = { doing: 0, blocked: 0, unclaimed: 0, confirmed: 0, done: 0 };
    data.items.forEach(function (item) { if (Object.prototype.hasOwnProperty.call(out, item.lane)) out[item.lane] += 1; });
    return out;
  }

  function ownerShort(owner) {
    const text = String(owner || '未指定');
    return text.replace(/（[^）]*）/g, '').replace(/\s*\/\s*/g, ' / ').slice(0, 28);
  }

  function emptyBoard() {
    return '<div class="empty-state" data-anno-key="overview:empty" data-anno-name="空看板">' +
      '<span class="empty-state__art">' + icon('items') + '</span>' +
      '<h3>还没有事项</h3>' +
      '<p>这张看板是空的。切换到编辑模式新建第一条事项，或恢复 todo-map 示例数据；也可以从「数据」导入自己的 JSON。</p>' +
      '<div class="empty-state__actions">' +
        '<button class="btn btn--primary" type="button" data-action="add-item">' + icon('plus') + '新建第一条事项</button>' +
        '<button class="btn" type="button" data-open-data>导入 JSON</button>' +
        '<button class="btn btn--ghost" type="button" data-action="reset-demo">恢复示例数据</button>' +
      '</div></div>';
  }
  CB.views.parts = { counts: counts, ownerShort: ownerShort, emptyBoard: emptyBoard };

  function pathNode(node, selectedId) {
    const inner = '<span class="path-node__state"><span class="dot dot--' +
      (node.status === 'doing' ? 'amber' : node.status === 'blocked' ? 'action' : '') + '"></span>' +
      (node.status === 'doing' ? '进行中' : node.status === 'blocked' ? '阻塞' : '等待') + '</span>' +
      '<span class="path-node__title">' + e(node.label) + '</span>' +
      '<span class="path-node__sub">' + e(node.sub || '') + '</span>';
    const attrs = 'data-status="' + e(node.status) + '" data-anno-key="overview:path:' + e(node.id) + '" data-anno-name="' + e('关键路径 · ' + node.label) + '"';
    if (node.ref) {
      return '<button class="path-node' + (selectedId === node.ref ? ' is-selected' : '') + '" type="button" data-select-item="' + e(node.ref) + '" ' + attrs + '>' + inner + '</button>';
    }
    return '<div class="path-node" ' + attrs + '>' + inner + '</div>';
  }

  CB.views.overview = function (state) {
    const data = state.data;
    const project = data.project;
    const c = counts(data);
    const selectedId = state.selection && state.selection.type === 'item' ? state.selection.id : null;
    const edit = state.mode === 'edit';
    const critical = (data.graph.chains || []).find(function (chain) { return chain.id === 'critical'; });
    const focus = data.items.filter(function (item) { return item.lane === 'doing'; });
    const askIds = ['BL-01', 'BL-03', 'BL-14', 'BL-09'];
    const asks = askIds.map(function (id) { return data.items.find(function (item) { return item.id === id; }); }).filter(Boolean);
    const recent = data.items.filter(function (item) { return item.lane === 'done'; }).slice(0, 5);
    const milestones = data.milestones || [];

    const editable = function (field, cls, value, label) {
      if (!edit) return '<span class="' + cls + '">' + e(value) + '</span>';
      return '<span class="' + cls + ' editable" contenteditable="true" spellcheck="false" role="textbox" aria-label="' + e(label) + '" data-inline-entity="project" data-field="' + field + '">' + e(value) + '</span>';
    };

    const hero = '<section class="hero" data-anno-key="overview:hero" data-anno-name="项目标题与当前阶段">' +
      '<div>' +
        '<p class="eyebrow">' + e(project.kicker + ' · 核验于 ' + project.verifiedAt) + '</p>' +
        editable('title', 'hero__title', project.title, '项目当前焦点标题') +
        editable('summary', 'hero__summary', project.summary, '项目摘要') +
        '<div class="hero__meta">' +
          '<span><span class="dot dot--amber"></span>' + e(project.phase + ' · ' + project.phaseLabel) + '</span>' +
          '<span>' + icon('clock') + '来源 ' + e(state.source.document) + '（' + e(state.source.revision) + '）</span>' +
          '<span>' + icon('annotate') + '点击「批注」后可选任意元素</span>' +
        '</div>' +
      '</div>' +
      '<aside class="phase-card" data-anno-key="overview:phase" data-anno-name="当前阶段卡">' +
        '<div class="phase-card__top"><span class="phase-card__label">当前阶段</span><span class="badge badge--amber">' + e(project.phase) + '</span></div>' +
        '<div class="phase-card__name">' + e(project.phase + ' · ' + ((milestones.find(function (m) { return m.id === project.phase; }) || {}).title || '当前阶段')) + '</div>' +
        '<div class="phase-card__cond"><b>进入下一阶段的条件</b>' + e(project.phaseCondition) + '</div>' +
        '<div class="phase-card__cond"><b>已知风险</b>' + e(project.phaseRisk) + '</div>' +
        '<div class="phase-rail" aria-label="阶段顺序">' + milestones.map(function (m) {
          const cls = m.status === 'doing' ? ' is-current' : (m.status === 'done' ? ' is-done' : '');
          return '<span class="phase-rail__step' + cls + '" title="' + e(m.id + ' ' + m.title + ' · ' + m.status) + '">' + e(m.label) + '</span>';
        }).join('') + '</div>' +
      '</aside>' +
    '</section>';

    if (!data.items.length) {
      return '<div class="view">' + hero + '<div class="section">' + emptyBoard() + '</div></div>';
    }

    const criticalHtml = critical ? '<section class="critical" data-anno-key="overview:critical" data-anno-name="当前关键路径">' +
      '<div class="critical__head"><span class="critical__title"><span class="dot dot--action"></span>' + e(critical.title) + '</span>' +
      '<span class="critical__note">' + e(critical.note) + ' · <button class="linkbtn" type="button" data-goto-view="graph">看全部依赖</button></span></div>' +
      '<div class="pathflow-wrap"><div class="pathflow">' + critical.nodes.map(function (node, i) {
        return (i ? '<span class="path-arrow" aria-hidden="true"><svg viewBox="0 0 26 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1 8h22M17 3l6 5-6 5"/></svg></span>' : '') + pathNode(node, selectedId);
      }).join('') + '</div></div></section>' : '';

    const stats = '<div class="stat-row" aria-label="事项统计">' +
      [['doing', '进行中', '正在推进', 'amber', focusSummary(focus)], ['blocked', '阻塞', '等依赖 / 决策 / 证据', 'action', c.blocked ? '硬阻塞链：control 通信语义' : '没有阻塞项'], ['unclaimed', '待认领', '没有 owner', '', data.items.filter(function (i) { return i.lane === 'unclaimed' && /^WA-0[1-9]$/.test(i.id); }).length + ' 条来自用户草稿'], ['done', '最近完成', '附证据位置', 'success', '最新：T-0097 复检通过']].map(function (s) {
        return '<button class="stat" type="button" data-goto-lane="' + s[0] + '" data-tone="' + s[0] + '" data-anno-key="stat:' + s[0] + '" data-anno-name="指标 · ' + e(s[1]) + '">' +
          '<span class="stat__label"><span class="dot dot--' + s[3] + '"></span>' + e(s[1]) + '</span>' +
          '<span class="stat__value">' + c[s[0]] + '</span>' +
          '<span class="stat__hint">' + e(s[4]) + ' · 点击查看</span></button>';
      }).join('') + '</div>';

    function focusSummary(list) {
      const active = list.filter(function (i) { return i.id !== 'IN-01'; }).length;
      return active ? 'P0 阶段 + ' + active + ' 项活跃工作' : '当前没有进行中事项';
    }

    const focusHtml = '<section class="panel" data-anno-key="overview:focus" data-anno-name="正在推进">' +
      '<div class="panel__head" style="padding:18px 18px 0;margin-bottom:8px"><h2 class="panel__title">正在推进</h2>' +
      '<button class="linkbtn" type="button" data-goto-lane="doing">在事项中查看 →</button></div>' +
      (focus.length ? '<div class="focus-list">' + focus.map(function (item, index) {
        return '<button class="focus-row' + (selectedId === item.id ? ' is-selected' : '') + '" type="button" data-select-item="' + e(item.id) + '" data-anno-key="overview:focus:' + e(item.id) + '" data-anno-name="' + e('进行中 · ' + item.id) + '">' +
          '<span class="focus-row__idx">' + String(index + 1).padStart(2, '0') + '</span>' +
          '<span><span class="focus-row__title">' + e(item.title) + '</span><span class="focus-row__next">下一步：' + e(item.next || '未填写') + '</span></span>' +
          '<span class="focus-row__meta"><span>' + e(ownerShort(item.owner)) + '</span><span>' + e(item.id) + '</span></span></button>';
      }).join('') + '</div>' : '<div style="padding:0 18px 18px"><div class="empty-inline">暂无进行中事项。</div></div>') +
    '</section>';

    const asksHtml = '<section class="panel panel--pad" data-anno-key="overview:asks" data-anno-name="要留意的阻塞">' +
      '<div class="panel__head"><h2 class="panel__title">要留意的阻塞</h2><button class="linkbtn" type="button" data-goto-lane="blocked">全部 ' + c.blocked + ' 条 →</button></div>' +
      (asks.length ? '<div class="ask-list">' + asks.map(function (item) {
        return '<button class="ask-card' + (selectedId === item.id ? ' is-selected' : '') + '" type="button" data-select-item="' + e(item.id) + '" data-anno-key="overview:ask:' + e(item.id) + '" data-anno-name="' + e('阻塞 · ' + item.id) + '">' +
          '<span class="ask-card__top"><span class="item-card__id">' + e(item.id) + '</span><span class="badge badge--action">' + e(item.blockType || '阻塞') + '</span></span>' +
          '<span class="ask-card__title">' + e(item.title) + '</span>' +
          '<span class="ask-card__reason">' + e(item.reason || '') + '</span>' +
          '<span class="ask-card__foot"><span>升级：' + e(ownerShort(item.escalate || '待确认')) + '</span><span>看解除条件 →</span></span></button>';
      }).join('') + '</div>' : '<div class="empty-inline">暂无阻塞项。</div>') +
    '</section>';

    const recentHtml = '<section class="panel panel--pad" data-anno-key="overview:recent" data-anno-name="最近落定">' +
      '<div class="panel__head"><h2 class="panel__title">最近落定</h2><button class="linkbtn" type="button" data-goto-lane="done">全部 ' + c.done + ' 条 →</button></div>' +
      (recent.length ? '<div class="timeline-mini">' + recent.map(function (item) {
        return '<div class="timeline-mini__row"><span class="timeline-mini__date">' + e(CB.util.shortDate(item.date)) + '</span>' +
          '<span class="timeline-mini__title"><b>' + e(item.id) + '</b>' + e(item.title) + '</span></div>';
      }).join('') + '</div>' : '<div class="empty-inline">暂无已完成事项。</div>') +
    '</section>';

    const unclaimedCount = c.unclaimed;
    const draftCount = data.items.filter(function (i) { return i.lane === 'unclaimed' && /^WA-0[1-9]$/.test(i.id); }).length;
    const strip = '<div class="unclaimed-strip" data-anno-key="overview:unclaimed" data-anno-name="待认领提示">' +
      '<span class="dot"></span><span><strong>' + unclaimedCount + ' 件待认领</strong>，其中 ' + draftCount + ' 条来自用户草稿，仍没有 owner。</span>' +
      '<button type="button" data-goto-lane="unclaimed">去认领或标「待确认」→</button></div>';

    const sourceNote = '<p class="muted" style="margin-top:26px;font-size:12px">只做视图，不新增事实源；与 todo/plan.md、todo/decisions.md 冲突时以原文件为准。数据来源：' + e(state.source.note) + '</p>';

    return '<div class="view" data-view-root="overview">' + hero + criticalHtml + stats + '<div class="section">' + strip + '</div>' +
      '<div class="section overview-grid"><div>' + focusHtml + '</div><div style="display:flex;flex-direction:column;gap:18px">' + asksHtml + recentHtml + '</div></div>' +
      sourceNote + '</div>';
  };
})();
