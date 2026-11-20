/**
 * UI-26 P0 Agent family catalog：声明式 declared，不接运行态/注册表。
 * 不消费 /api/team（开发团队 roster 与 Agent family 语义不同）。
 */
export const AGENT_SOURCE = 'declared';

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

export function groupAgents(agents, workspaceName) {
  return [
    { id: 'shared', title: '上层共享 Agent · 全族', empty: '暂无共享 Agent', items: agents.filter((agent) => agent.scope === 'shared') },
    { id: 'workspace', title: `当前工作区 · ${workspaceName}`, empty: '当前工作区暂无 Agent', items: agents.filter((agent) => agent.scope === 'workspace') },
  ];
}

/** 保持异步接口，给 loading/error 状态留位置；P0 数据来自静态声明。 */
export async function loadDeclaredAgentCatalog(workspace) {
  await new Promise((resolve) => setTimeout(resolve, 0));
  return declaredAgentCatalog(workspace);
}
