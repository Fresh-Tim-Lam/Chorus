/** UI-30 Agent 详情 tab：只读 architecture-catalog 的 declared 字段与关系边，不接 registry/live。 */
import { escapeHtml } from '../../render-utils.js';
import { loadFamilyCatalog } from '../architecture/architecture-catalog.js';

function edgeRows(edges, nodes, direction, targetId) {
  return edges
    .filter((edge) => (direction === 'in' ? edge.to : edge.from) === targetId)
    .map((edge) => {
      const otherId = direction === 'in' ? edge.from : edge.to;
      const other = nodes.find((node) => node.id === otherId);
      return `<li class="detail-edge" data-edge-type="${escapeHtml(edge.type)}" data-direction="${direction}"><span class="detail-edge-type">${escapeHtml(edge.type)}</span><span class="detail-edge-label">${escapeHtml(edge.label ?? '')}</span><span class="detail-edge-other">${direction === 'in' ? '←' : '→'} ${escapeHtml(other?.name ?? otherId)}</span></li>`;
    });
}

export function buildAgentDetail(workspace, agentId) {
  const catalog = loadFamilyCatalog(workspace);
  const node = catalog.nodes.find((candidate) => candidate.id === agentId);
  if (!node) return null;
  return {
    node,
    incoming: edgeRows(catalog.edges, catalog.nodes, 'in', agentId),
    outgoing: edgeRows(catalog.edges, catalog.nodes, 'out', agentId),
  };
}

export function mountAgentDetailContent(tab, { workspace = {} } = {}) {
  const element = document.createElement('section');
  element.className = 'content-pane agent-detail-content';
  element.dataset.testid = 'agent-detail';
  const agentId = tab.agentId ?? tab.id.replace(/^agent:/, '');
  const detail = buildAgentDetail(workspace, agentId);
  if (!detail) {
    element.innerHTML = `<div class="content-state" data-testid="agent-detail-empty"><strong>未找到 declared Agent</strong><span>${escapeHtml(agentId)} 不在当前声明式 family 目录中，不补造节点。</span></div>`;
    return { element, destroy: () => undefined };
  }
  const { node, incoming, outgoing } = detail;
  const scope = node.scope === 'workspace' ? `workspace · ${escapeHtml(node.workspaceId ?? 'current')}` : escapeHtml(node.scope ?? 'unknown');
  element.innerHTML = `<header class="content-header"><div class="content-heading"><span class="content-title">${escapeHtml(node.name)}</span><span class="content-badge">declared · 非实时</span></div><span class="content-meta">${escapeHtml(node.layer)}</span></header>
    <div class="detail-fields" data-testid="agent-detail-fields">
      <div><span>id</span><strong>${escapeHtml(node.id)}</strong></div>
      <div><span>role</span><strong>${escapeHtml(node.role ?? '未知')}</strong></div>
      <div><span>layer</span><strong>${escapeHtml(node.layer)}</strong></div>
      <div><span>scope</span><strong>${scope}</strong></div>
      <div><span>status</span><strong>${escapeHtml(node.status ?? 'unknown')}</strong></div>
      <div><span>source</span><strong>${escapeHtml(node.source ?? 'declared')}</strong></div>
    </div>
    <div class="detail-edges">
      <section><h2>入边 ${incoming.length}</h2><ul data-testid="agent-incoming-edges">${incoming.length ? incoming.join('') : '<li class="detail-edge detail-edge--empty">无</li>'}</ul></section>
      <section><h2>出边 ${outgoing.length}</h2><ul data-testid="agent-outgoing-edges">${outgoing.length ? outgoing.join('') : '<li class="detail-edge detail-edge--empty">无</li>'}</ul></section>
    </div>`;
  return { element, destroy: () => undefined };
}
