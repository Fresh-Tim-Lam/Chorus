/* 项目看板原型 · 依赖视图（关键路径 / 实现主链 / 等待裁决支链 / 机制长链）。 */
(function () {
  const CB = (window.ChorusBoard = window.ChorusBoard || {});
  CB.views = CB.views || {};
  const e = CB.util.esc;
  const arrowSvg = '<svg viewBox="0 0 22 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 7h18M14 2.5 19 7l-5 4.5"/></svg>';

  function stateLabel(node) {
    const map = { doing: '进行中', blocked: '阻塞', done: '已完成', waiting: '等待', unclaimed: '待认领' };
    return map[node.status] || node.status || '等待';
  }

  function depNode(node, chainId, selectedId) {
    const inner = '<span class="dep-node__state"><span class="dot dot--' +
      (node.status === 'doing' ? 'amber' : node.status === 'blocked' ? 'action' : node.status === 'done' ? 'success' : '') + '"></span>' + e(stateLabel(node)) + '</span>' +
      '<span class="dep-node__title">' + e(node.label) + '</span>' +
      '<span class="dep-node__sub">' + e(node.sub || '') + '</span>';
    const attrs = 'data-status="' + e(node.status || 'waiting') + '" data-anno-key="graph:' + e(chainId) + ':' + e(node.id) + '" data-anno-name="' + e('依赖节点 · ' + node.label) + '"';
    if (node.ref) {
      return '<button class="dep-node' + (selectedId === node.ref ? ' is-selected' : '') + '" type="button" data-select-item="' + e(node.ref) + '" ' + attrs + '>' + inner + '</button>';
    }
    return '<div class="dep-node" ' + attrs + '>' + inner + '</div>';
  }

  function chainHtml(chain, selectedId) {
    return '<section class="chain" data-tone="' + e(chain.tone || '') + '" data-anno-key="graph:' + e(chain.id) + '" data-anno-name="' + e('依赖链 · ' + chain.title) + '">' +
      '<div class="chain__head"><div><h2 class="chain__title">' + e(chain.title) + '</h2>' +
      (chain.note ? '<p class="chain__note">' + e(chain.note) + '</p>' : '') + '</div></div>' +
      '<div class="chain__track">' + (chain.nodes || []).map(function (node, index) {
        return (index ? '<span class="dep-link" aria-hidden="true">' + arrowSvg + '</span>' : '') + depNode(node, chain.id, selectedId);
      }).join('') + '</div></section>';
  }

  CB.views.graph = function (state) {
    const data = state.data;
    const graph = data.graph || { chains: [], keyPaths: [] };
    const chains = Array.isArray(graph.chains) ? graph.chains : [];
    const selectedId = state.selection && state.selection.type === 'item' ? state.selection.id : null;

    const pagehead = '<div class="pagehead"><div>' +
      '<p class="eyebrow">依赖 · 先决与解除条件</p><h1>依赖</h1>' +
      '<p class="pagehead__sub">回答「为什么现在不能做、做完谁解锁」。节点来自 todo-map §5 的依赖图与关键路径；点击带引用的节点可看事项详情。</p>' +
      '</div><div class="pagehead__meta">' + chains.length + ' 条链 · ' + (graph.keyPaths || []).length + ' 条关键路径</div></div>';

    if (!chains.length) {
      return '<div class="view" data-view-root="graph">' + pagehead +
        '<div class="empty-state"><span class="empty-state__art">' + CB.util.icon('graph') + '</span><h3>还没有依赖链</h3><p>在「数据」中导入包含 graph.chains 的 JSON，即可把先决与解除条件画出来。</p></div></div>';
    }

    let blocks = '';
    let compactBuffer = [];
    function flushCompact() {
      if (!compactBuffer.length) return;
      blocks += '<div class="chain-grid">' + compactBuffer.map(function (chain) { return chainHtml(chain, selectedId); }).join('') + '</div>';
      compactBuffer = [];
    }
    chains.forEach(function (chain) {
      if (chain.compact) { compactBuffer.push(chain); return; }
      flushCompact();
      blocks += chainHtml(chain, selectedId);
    });
    flushCompact();

    const keypaths = (graph.keyPaths || []).length ? '<section class="keypaths" data-anno-key="graph:keypaths" data-anno-name="关键路径说明">' +
      '<div class="section__head"><div><h2 class="section__title">关键路径</h2><p class="section__sub">来自 todo-map §5，先看哪条链决定今天先做什么。</p></div></div>' +
      '<ol class="keypath-list">' + graph.keyPaths.map(function (text) {
        const idx = text.indexOf('：');
        const label = idx > 0 ? text.slice(0, idx) : '';
        const rest = idx > 0 ? text.slice(idx + 1) : text;
        return '<li data-anno-key="graph:keypath:' + graph.keyPaths.indexOf(text) + '" data-anno-name="' + e('关键路径 · ' + (label || '说明')) + '">' +
          '<span>' + (label ? '<b>' + e(label) + '：</b>' : '') + e(rest) + '</span></li>';
      }).join('') + '</ol></section>' : '';

    return '<div class="view graph-intro" data-view-root="graph">' + pagehead + '<div class="chain-list">' + blocks + '</div>' + keypaths + '</div>';
  };
})();
