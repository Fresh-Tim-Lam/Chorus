/** UI-35 Agent 页：declared 详情 + session 同页；session 文件引用来自真实 workspace tree。 */
import { api } from '../../api.js';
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

const sessionMarkup = (files) => {
  const items = files.length
    ? files.map((file) => `<li><button class="agent-file-link" type="button" data-agent-file-path="${escapeHtml(file)}">${escapeHtml(file)}</button></li>`).join('')
    : '<li class="agent-session-empty" data-testid="agent-session-files-empty">暂无可打开的工作区文件</li>';
  return `<section class="agent-session" data-testid="agent-session">
    <header class="detail-subhead"><h2>Session</h2><span class="content-note">declared · P0 未接入实时会话</span></header>
    <div class="agent-session-state" data-testid="agent-session-state">当前仅展示 declared 关系与该 Agent workspace 的文件引用；不伪造消息/运行态。</div>
    <h3>文件引用</h3>
    <ul class="agent-file-list" data-testid="agent-session-files">${items}</ul>
  </section>`;
};

export function mountAgentDetailContent(tab, { workspace = {}, onOpenFile = () => undefined } = {}) {
  const element = document.createElement('section');
  element.className = 'content-pane agent-detail-content';
  element.dataset.testid = 'agent-detail';
  let disposed = false;
  const agentId = tab.agentId ?? tab.id.replace(/^agent:/, '');
  const detail = buildAgentDetail(workspace, agentId);
  if (!detail) {
    element.innerHTML = `<div class="content-state" data-testid="agent-detail-empty"><strong>未找到 declared Agent</strong><span>${escapeHtml(agentId)} 不在当前声明式 family 目录中，不补造节点。</span></div>`;
    return { element, destroy: () => { disposed = true; } };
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
    </div>
    ${sessionMarkup([])}`;
  const workspaceId = tab.workspaceId ?? workspace.id ?? 'chorus';
  void api.getWorkspaceTree('', 1).then((data) => {
    if (disposed) return;
    const files = (Array.isArray(data?.entries) ? data.entries : []).filter((entry) => entry?.type === 'file' && typeof entry.path === 'string').slice(0, 8).map((entry) => entry.path);
    const host = element.querySelector('[data-testid="agent-session"]');
    if (!host) return;
    host.outerHTML = sessionMarkup(files);
    element.querySelectorAll('[data-agent-file-path]').forEach((button) => {
      button.addEventListener('click', () => onOpenFile({ kind: 'file', workspaceId, path: button.getAttribute('data-agent-file-path') ?? '', title: button.textContent ?? '' }));
    });
  }).catch(() => {
    if (disposed) return;
    const host = element.querySelector('[data-testid="agent-session"]');
    if (host) host.insertAdjacentHTML('beforeend', '<div class="agent-session-error" data-testid="agent-session-error">工作区文件引用读取失败；不伪造文件列表。</div>');
  });
  return { element, destroy: () => { disposed = true; } };
}
