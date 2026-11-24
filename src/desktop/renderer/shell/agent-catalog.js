/**
 * UI-26 P0 Agent family catalog：声明式 declared，不接运行态/注册表。
 * 不消费 /api/team（开发团队 roster 与 Agent family 语义不同）。
 */
export const AGENT_SOURCE = 'declared';
export const AGENT_RUNTIME_SOURCE = 'runtime';
let runtimeAgents = [];

const SHARED_AGENTS = [
  { id: 'lead', name: 'Lead / Fast Coordinator', role: 'fast coordinator', scope: 'shared', layer: 'shared', workspaceId: null },
  { id: 'slow-leader', name: 'Slow Leader', role: 'review / slow path', scope: 'shared', layer: 'shared', workspaceId: null },
];

const WORKSPACE_AGENTS = [
  { id: 'workspace-agent', name: 'Workspace Agent', role: 'workspace coordinator', scope: 'workspace', layer: 'workspace' },
  { id: 'worker-1', name: 'Worker 1', role: 'worker', scope: 'workspace', layer: 'workspace' },
  { id: 'atlas-agent', name: 'Atlas Agent', role: 'atlas workspace coordinator', scope: 'workspace', layer: 'workspace', workspaceId: 'atlas' },
];

export function declaredAgentCatalog(workspace = {}) {
  const workspaceId = workspace.id ?? 'chorus';
  return [...SHARED_AGENTS, ...WORKSPACE_AGENTS].map((agent) => ({
    ...agent,
    workspaceId: agent.scope === 'workspace' ? (agent.workspaceId ?? workspaceId) : null,
    status: 'declared',
    source: AGENT_SOURCE,
  }));
}

/** tab 恢复只有 id 时用于显示标题；未知 id 返回 null。 */
export function declaredAgentName(agentId) {
  return [...SHARED_AGENTS, ...WORKSPACE_AGENTS].find((agent) => agent.id === agentId)?.name ?? null;
}

const titleCase = (value) => String(value ?? '').replace(/(^|[-_ ])([a-z])/g, (_match, separator, letter) => `${separator}${letter.toUpperCase()}`) || 'workspace';

export async function loadRuntimeAgentCatalog(apiClient, workspace = {}) {
  const team = await apiClient.getTeam();
  const active = team?.taskTeams?.find((candidate) => candidate.id === 'chorus-dev' && candidate.status === 'active') ?? team?.taskTeams?.[0];
  if (!active?.members?.length) return declaredAgentCatalog(workspace);
  runtimeAgents = active.members.map((id) => ({ id, name: id, role: `${active.id} member`, scope: 'team', teamId: active.id, workspaceId: null, status: active.status, source: AGENT_RUNTIME_SOURCE }));
  return runtimeAgents;
}

export function findAgent(agentId, workspace = {}) {
  return runtimeAgents.find((agent) => agent.id === agentId) ?? declaredAgentCatalog(workspace).find((agent) => agent.id === agentId) ?? null;
}

/** 按 agent.workspaceId 分组：team/shared 独立；每个 workspace 一组，当前工作区排第一。 */
export function groupAgents(agents, workspaceName, options = {}) {
  const items = Array.isArray(agents) ? agents : [];
  const workspaceList = Array.isArray(options.workspaceList) ? options.workspaceList : [];
  const workspaceAgents = items.filter((agent) => agent.scope === 'workspace');
  const ids = [...new Set(workspaceAgents.map((agent) => agent.workspaceId).filter(Boolean))];
  const currentId = options.currentWorkspaceId
    ?? workspaceList.find((workspace) => workspace.name === workspaceName)?.id
    ?? ids.find((id) => id.toLowerCase() === String(workspaceName).toLowerCase())
    ?? ids[0]
    ?? 'workspace';
  if (!ids.includes(currentId)) ids.unshift(currentId);
  const orderedIds = [currentId, ...ids.filter((id) => id !== currentId).sort((left, right) => left.localeCompare(right, 'en'))];
  const displayName = (id) => workspaceList.find((workspace) => workspace.id === id)?.name ?? (id === currentId ? workspaceName : titleCase(id));
  const teamItems = items.filter((agent) => agent.scope === 'team');
  const teamId = teamItems[0]?.teamId ?? 'chorus-dev';
  return [
    ...(teamItems.length ? [{ id: 'team', title: `任务团队 · ${teamId}`, empty: '暂无任务团队成员', items: teamItems }] : []),
    { id: 'shared', title: '上层共享 Agent · 全族', empty: '暂无共享 Agent', items: items.filter((agent) => agent.scope === 'shared') },
    ...orderedIds.map((id) => {
      const current = id === currentId;
      const name = displayName(id);
      return {
        id: current ? 'workspace' : id,
        workspaceId: id,
        title: current ? `当前工作区 · ${name}` : `工作区 · ${name}`,
        empty: current ? '当前工作区暂无 Agent' : `${name} 暂无 Agent`,
        items: workspaceAgents.filter((agent) => (agent.workspaceId ?? currentId) === id),
      };
    }),
  ];
}

/** 保持异步接口，给 loading/error 状态留位置；P0 数据来自静态声明。 */
export async function loadDeclaredAgentCatalog(workspace) {
  await new Promise((resolve) => setTimeout(resolve, 0));
  return declaredAgentCatalog(workspace);
}
