/** UI-26 Workspace Agent 左栏列表：declared catalog、两组、选中/键盘/加载/空/错误。 */
import { icon } from '../ui/primitives.js';
import { escapeHtml } from '../render-utils.js';
import { groupAgents, loadDeclaredAgentCatalog, loadRuntimeAgentCatalog } from './agent-catalog.js'; import { applyRuntimeStatus, loadRuntimeStatus, runtimeStatusLabel } from './agent-runtime-status.js';

const statusLabel = (agent) => agent.source === 'runtime' ? 'runtime（active taskTeam）' : 'declared（声明式，非实时）';

export function mountAgentList(container, { api = null, workspace = {}, workspaceList = [], onOpen = () => undefined, onStatus = () => undefined, onSelect = () => undefined, selectedId = () => '' } = {}) {
  if (!container) return null;
  const workspaceName = workspace.name ?? workspace.id ?? 'Chorus';
  const state = { status: 'loading', agents: [], runtimeStatuses: [], error: '', focusedId: '', collapsed: new Set() }; let statusTimer = null;

  const badge = (agent) => (agent.scope === 'team' ? `team:${agent.teamId ?? 'chorus-dev'}` : agent.scope === 'shared' ? 'shared' : `ws:${agent.workspaceId ?? workspaceName}`);

  const rowMarkup = (agent) => {
    const selected = agent.id === selectedId();
    const focused = agent.id === (state.focusedId || selectedId());
    return `<button class="agent-row${selected ? ' is-selected' : ''}" type="button" role="treeitem" data-agent-id="${escapeHtml(agent.id)}" data-agent-scope="${escapeHtml(agent.scope)}" aria-selected="${selected}" tabindex="${focused ? '0' : '-1'}" title="${escapeHtml(agent.role)}">
      <span class="agent-status-dot is-${escapeHtml(agent.runtimeStatus ?? 'unknown')}" data-runtime-status="${escapeHtml(agent.runtimeStatus ?? 'unknown')}" title="${escapeHtml(runtimeStatusLabel(agent))}" aria-label="${escapeHtml(runtimeStatusLabel(agent))}"></span>
      <span class="agent-name">${escapeHtml(agent.name)}</span>
      <span class="agent-badge">${escapeHtml(badge(agent))}</span>
    </button>`;
  };

  const groupsMarkup = () => groupAgents(state.agents, workspaceName, { workspaceList, currentWorkspaceId: workspace.id }).map((group) => {
    const collapsed = state.collapsed.has(group.id);
    const rows = group.items.length > 0
      ? `<div class="agent-rows" role="group">${group.items.map(rowMarkup).join('')}</div>`
      : `<div class="agent-group-empty" data-testid="agent-group-empty">${escapeHtml(group.empty)}</div>`;
    return `<section class="agent-group" data-agent-group="${escapeHtml(group.id)}" data-agent-group-workspace="${escapeHtml(group.workspaceId ?? '')}">
      <button class="agent-group-toggle" type="button" data-agent-group-toggle="${escapeHtml(group.id)}" aria-expanded="${!collapsed}">
        <span class="agent-group-folder" aria-hidden="true">${icon(collapsed ? 'folder' : 'folder-open', 16)}</span>
        <span class="agent-group-title">${escapeHtml(group.title)}</span>
      </button>
      ${collapsed ? '' : rows}
    </section>`;
  }).join('');

  const render = () => {
    if (state.status === 'loading') {
      container.innerHTML = '<div class="agent-list-state" data-testid="agent-list-loading"><span class="c-spinner c-spinner--sm" aria-hidden="true"></span> 正在加载 Agent 目录…</div>';
      return;
    }
    if (state.status === 'error') {
      container.innerHTML = `<div class="agent-list-state agent-list-state--error" data-testid="agent-list-error"><span>${escapeHtml(state.error || 'Agent 目录读取失败')}</span><button class="c-button c-button--ghost c-button--sm" type="button" data-agent-retry>重试</button></div>`;
      return;
    }
    container.innerHTML = `<div class="agent-groups" data-testid="agent-list" role="tree" aria-label="Workspace Agent 列表">${groupsMarkup()}</div>`;
    const focusRow = container.querySelector(`[data-agent-id="${CSS.escape(state.focusedId || selectedId())}"]`);
    if (focusRow && container.contains(document.activeElement)) focusRow.focus({ preventScroll: true });
  };

  const refreshStatus = async () => {
    if (!api) return;
    try { state.runtimeStatuses = await loadRuntimeStatus(api); state.agents = applyRuntimeStatus(state.agents, state.runtimeStatuses); render(); }
    catch { /* 保留上次状态，不伪造新状态 */ }
  };

  const load = async () => {
    state.status = 'loading';
    state.error = '';
    render();
    onStatus('loading');
    try {
      state.agents = api ? await loadRuntimeAgentCatalog(api, workspace) : await loadDeclaredAgentCatalog(workspace);
      state.status = 'ready';
      state.focusedId = state.agents[0]?.id ?? '';
      render();
      onStatus('ready');
      void refreshStatus();
    } catch (error) {
      state.status = 'error';
      state.error = error instanceof Error ? error.message : 'Agent 目录读取失败';
      render();
      onStatus('error');
    }
  };

  const choose = (agent, open) => {
    state.focusedId = agent.id;
    onSelect(agent);
    render();
    const row = container.querySelector(`[data-agent-id="${CSS.escape(agent.id)}"]`);
    row?.focus({ preventScroll: true });
    if (open) onOpen({ kind: 'agent', id: `agent:${agent.id}`, agentId: agent.id, title: agent.name, scope: agent.scope, workspaceId: agent.workspaceId });
  };

  const rows = () => Array.from(container.querySelectorAll('[data-agent-id]'));

  container.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const retry = target.closest('[data-agent-retry]');
    if (retry) {
      void load();
      return;
    }
    const toggle = target.closest('[data-agent-group-toggle]');
    if (toggle) {
      const id = toggle.getAttribute('data-agent-group-toggle') ?? '';
      if (state.collapsed.has(id)) state.collapsed.delete(id);
      else state.collapsed.add(id);
      render();
      container.querySelector(`[data-agent-group-toggle="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
      return;
    }
    const row = target.closest('[data-agent-id]');
    if (!row) return;
    const agent = state.agents.find((item) => item.id === row.getAttribute('data-agent-id'));
    if (agent) choose(agent, true);
  });

  container.addEventListener('keydown', (event) => {
    const row = event.target instanceof Element ? event.target.closest('[data-agent-id]') : null;
    if (!row) return;
    const list = rows();
    const index = list.indexOf(row);
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const agent = state.agents.find((item) => item.id === row.getAttribute('data-agent-id'));
      if (agent) choose(agent, true);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? list.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
    const target = list[next];
    if (!target) return;
    const agent = state.agents.find((item) => item.id === target.getAttribute('data-agent-id'));
    if (agent) choose(agent, false);
    const focused = container.querySelector(`[data-agent-id="${CSS.escape(agent?.id ?? '')}"]`);
    focused?.focus({ preventScroll: true });
  });

  render();
  void load();
  if (api?.getRuntimeStatus) statusTimer = window.setInterval(() => void refreshStatus(), 2000);

  return {
    destroy() {
      if (statusTimer !== null) window.clearInterval(statusTimer);
      container.innerHTML = '';
    },
    reload: load,
    refresh: render,
    selected: selectedId,
  };
}
