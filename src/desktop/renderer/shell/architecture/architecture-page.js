/** UI-28/31 Agent family 架构占位页：declared catalog、固定分层自动适配、节点悬浮入口。 */
import { escapeHtml } from '../../render-utils.js';
import { ARCHITECTURE_EMPTY, ARCHITECTURE_SOURCE, ARCHITECTURE_SOURCE_NOTE, loadFamilyCatalog } from './architecture-catalog.js';

const BASE_WIDTH = 960;
const BASE_HEIGHT = 470;
const NODE_WIDTH = 164;
const NODE_HEIGHT = 46;
const POPOVER_WIDTH = 252;
const AGENT_LAYER_ORDER = ['external', 'family', 'shared', 'workspace', 'runtime'];

export function mountArchitecturePage(container, {
  workspace = {},
  onOpenDetail = () => undefined,
  onOpenConversation = () => undefined,
} = {}) {
  if (!container) return { destroy: () => undefined };
  const catalog = loadFamilyCatalog(workspace);
  if (!catalog.nodes.length) {
    container.innerHTML = `<div class="empty-state" data-testid="architecture-empty">${ARCHITECTURE_EMPTY}</div>`;
    return { destroy: () => undefined };
  }
  const nodeById = new Map(catalog.nodes.map((node) => [node.id, node]));
  const center = (node) => ({ x: node.x + NODE_WIDTH / 2, y: node.y + NODE_HEIGHT / 2 });
  const reviewEdges = catalog.edges.filter((edge) => edge.type === 'review');
  const edgePath = (edge) => {
    const from = center(nodeById.get(edge.from));
    const to = center(nodeById.get(edge.to));
    const isReverse = reviewEdges.some((other) => other.from === edge.to && other.to === edge.from);
    const midX = (from.x + to.x) / 2;
    const midY = (from.y + to.y) / 2;
    const bend = isReverse ? (edge.from < edge.to ? 26 : -26) : 0;
    return `M ${from.x} ${from.y} Q ${midX + bend} ${midY - 18} ${to.x} ${to.y}`;
  };
  const edges = catalog.edges.map((edge) => `<path class="arch-edge arch-edge--${escapeHtml(edge.type)}" data-edge-type="${escapeHtml(edge.type)}" d="${edgePath(edge)}" marker-end="url(#arch-arrow)"><title>${escapeHtml(`${edge.type}: ${edge.label}`)}</title></path>`).join('');
  const nodeMarkup = (node) => {
    const classes = ['arch-node', `arch-node--${node.layer}`, node.currentWorkspace ? 'is-current' : '', node.placeholder ? 'is-placeholder' : ''].filter(Boolean).join(' ');
    const badge = node.scope === 'shared' ? 'shared' : node.scope === 'workspace' ? `ws:${escapeHtml(workspace.name ?? workspace.id ?? 'workspace')}` : escapeHtml(node.scope);
    const inner = `<span class="arch-node-name">${escapeHtml(node.name)}</span><span class="arch-node-role">${escapeHtml(node.role)}</span><span class="arch-node-badge">${badge}</span>`;
    if (node.agent) return `<button class="${classes}" type="button" data-node-id="${escapeHtml(node.id)}" data-agent-id="${escapeHtml(node.id)}" style="left:${node.x}px;top:${node.y}px" aria-label="打开 ${escapeHtml(node.name)} 悬浮入口">${inner}</button>`;
    return `<div class="${classes}" data-node-id="${escapeHtml(node.id)}" style="left:${node.x}px;top:${node.y}px">${inner}</div>`;
  };
  const layerLabels = AGENT_LAYER_ORDER.map((layer) => `<span class="arch-layer-label" data-layer="${layer}">${escapeHtml(layer)}</span>`).join('');
  container.innerHTML = `<div class="architecture-page" data-testid="architecture-page" data-source="${ARCHITECTURE_SOURCE}">
    <header class="architecture-header">
      <div class="architecture-heading"><span class="architecture-title">Agent Architecture</span><span class="architecture-source" data-testid="architecture-source">source: ${ARCHITECTURE_SOURCE} · ${ARCHITECTURE_SOURCE_NOTE}</span></div>
    </header>
    <div class="architecture-viewport" data-testid="architecture-viewport">
      <div class="architecture-scaler" data-testid="architecture-scaler">
        <div class="architecture-canvas" data-testid="architecture-canvas">
          <div class="architecture-layers" aria-hidden="true">${layerLabels}</div>
          <svg class="architecture-edges" width="${BASE_WIDTH}" height="${BASE_HEIGHT}" viewBox="0 0 ${BASE_WIDTH} ${BASE_HEIGHT}" aria-label="Agent family 关系边"><defs><marker id="arch-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="currentColor"/></marker></defs>${edges}</svg>
          ${catalog.nodes.map(nodeMarkup).join('')}
        </div>
      </div>
    </div>
    <footer class="architecture-legend" data-testid="architecture-legend"><span class="arch-key arch-key--command">— command/delegate</span><span class="arch-key arch-key--review">--- review/decision</span><span class="arch-key arch-key--data">·· scope/data</span><span class="arch-key arch-key--declared">declared · 非实时</span></footer>
  </div>`;

  const page = container.querySelector('[data-testid="architecture-page"]');
  const viewport = container.querySelector('[data-testid="architecture-viewport"]');
  const scaler = container.querySelector('[data-testid="architecture-scaler"]');
  const canvas = container.querySelector('[data-testid="architecture-canvas"]');
  let popover = null;

  const applyScale = (scale) => {
    if (!canvas) return;
    canvas.style.transform = `scale(${scale})`;
    canvas.style.transformOrigin = 'top left';
    if (scaler) {
      scaler.style.width = `${BASE_WIDTH * scale}px`;
      scaler.style.height = `${BASE_HEIGHT * scale}px`;
    }
  };
  const fit = () => {
    if (!viewport || !canvas) return;
    const width = Math.max(320, viewport.clientWidth - 24);
    const height = Math.max(220, viewport.clientHeight - 24);
    applyScale(Math.min(width / BASE_WIDTH, height / BASE_HEIGHT, 1));
  };
  window.addEventListener('resize', fit);
  const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
  if (resizeObserver && viewport) resizeObserver.observe(viewport);
  fit();
  window.requestAnimationFrame(fit);

  const closePopover = () => {
    popover?.remove();
    popover = null;
  };
  const showPopover = (node, anchor) => {
    closePopover();
    if (!page) return;
    const pageRect = page.getBoundingClientRect();
    const nodeRect = anchor.getBoundingClientRect();
    const workspaceText = node.scope === 'workspace' ? (node.workspaceId ?? workspace.name ?? '—') : node.scope === 'shared' ? 'shared（全族）' : node.scope ?? '—';
    popover = document.createElement('div');
    popover.className = 'arch-popover';
    popover.dataset.testid = 'arch-node-popover';
    popover.dataset.nodeId = node.id;
    popover.setAttribute('role', 'dialog');
    popover.setAttribute('aria-label', `${node.name} 悬浮入口`);
    popover.innerHTML = `<div class="arch-popover-head"><strong>${escapeHtml(node.name)}</strong><span class="arch-popover-source">declared</span></div>
      <div class="arch-popover-meta"><span>layer</span><b>${escapeHtml(node.layer)}</b><span>scope</span><b>${escapeHtml(node.scope ?? '—')}</b><span>workspace</span><b>${escapeHtml(String(workspaceText))}</b></div>
      <div class="arch-popover-actions"><button type="button" data-popover-action="detail" data-testid="arch-node-detail">详情</button><button type="button" data-popover-action="conversation" data-testid="arch-node-conversation">会话</button></div>`;
    page.append(popover);
    const left = Math.max(8, Math.min(nodeRect.left - pageRect.left, pageRect.width - POPOVER_WIDTH - 8));
    const top = Math.max(8, Math.min(nodeRect.bottom - pageRect.top + 6, pageRect.height - 176));
    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
    popover.querySelector('[data-popover-action="detail"]')?.focus({ preventScroll: true });
  };

  const onClick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const action = target.closest('[data-popover-action]');
    if (action && popover) {
      const node = nodeById.get(popover.dataset.nodeId ?? '');
      const kind = action.getAttribute('data-popover-action');
      closePopover();
      if (node && kind === 'detail') onOpenDetail({ kind: 'agent', id: `agent:${node.id}`, agentId: node.id, title: node.name });
      if (node && kind === 'conversation') onOpenConversation({ kind: 'conversation', id: `conversation:${node.id}`, agentId: node.id, title: node.name, scope: node.scope, workspaceId: node.workspaceId ?? null });
      return;
    }
    const nodeEl = target.closest('[data-agent-id]');
    if (nodeEl) {
      event.stopPropagation();
      const node = nodeById.get(nodeEl.getAttribute('data-agent-id') ?? '');
      if (node?.agent) showPopover(node, nodeEl);
    }
  };
  const onDocumentPointerDown = (event) => {
    if (!popover) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (popover.contains(target) || target.closest('[data-agent-id]')) return;
    closePopover();
  };
  const onDocumentKeydown = (event) => {
    if (!popover) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closePopover();
    }
  };
  container.addEventListener('click', onClick);
  document.addEventListener('pointerdown', onDocumentPointerDown, true);
  document.addEventListener('keydown', onDocumentKeydown, true);

  return {
    fit,
    closePopover,
    destroy() {
      window.removeEventListener('resize', fit);
      resizeObserver?.disconnect();
      container.removeEventListener('click', onClick);
      document.removeEventListener('pointerdown', onDocumentPointerDown, true);
      document.removeEventListener('keydown', onDocumentKeydown, true);
      closePopover();
    },
  };
}
