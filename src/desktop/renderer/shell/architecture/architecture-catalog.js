/**
 * UI-28 P0 Agent family 架构图 catalog：declared 静态声明，固定分层布局。
 * 不是实时注册表/消息流；没有数据时由视图显示“Agent family 目录未接入”，不补造节点。
 */
export const ARCHITECTURE_SOURCE = 'declared';
export const ARCHITECTURE_SOURCE_NOTE = '示意，未接真实注册表';
export const ARCHITECTURE_EMPTY = 'Agent family 目录未接入';

const BASE_NODES = [
  { id: 'user', name: 'User', role: 'trigger', layer: 'external', scope: 'external', status: 'declared', x: 415, y: 12 },
  { id: 'family', name: 'Chorus / Family', role: 'family root', layer: 'family', scope: 'family', status: 'declared', x: 415, y: 76 },
  { id: 'lead', name: 'Lead / Fast Coordinator', role: 'fast coordinator', layer: 'shared', scope: 'shared', status: 'declared', agent: true, x: 218, y: 154 },
  { id: 'slow-leader', name: 'Slow Leader', role: 'review / slow path', layer: 'shared', scope: 'shared', status: 'declared', agent: true, x: 612, y: 154 },
  { id: 'workspace', name: 'Workspace', role: 'data root', layer: 'workspace', scope: 'workspace', status: 'declared', x: 90, y: 270 },
  { id: 'workspace-agent', name: 'Workspace Agent', role: 'workspace coordinator', layer: 'workspace', scope: 'workspace', status: 'declared', agent: true, x: 330, y: 270 },
  { id: 'worker-1', name: 'Worker 1', role: 'worker', layer: 'workspace', scope: 'workspace', status: 'declared', agent: true, x: 570, y: 270 },
  { id: 'runtime', name: 'Session / Run', role: 'P1 未接入', layer: 'runtime', scope: 'runtime', status: 'unknown', x: 330, y: 396, placeholder: true },
];

const BASE_EDGES = [
  { from: 'user', to: 'lead', type: 'command', label: 'command' },
  { from: 'lead', to: 'slow-leader', type: 'review', label: 'review request' },
  { from: 'slow-leader', to: 'lead', type: 'review', label: 'review response' },
  { from: 'lead', to: 'workspace-agent', type: 'delegate', label: 'delegate' },
  { from: 'lead', to: 'user', type: 'decision', label: 'decision' },
  { from: 'workspace', to: 'workspace-agent', type: 'scope', label: 'scope' },
  { from: 'workspace-agent', to: 'worker-1', type: 'delegate', label: 'delegate' },
  { from: 'worker-1', to: 'lead', type: 'result', label: 'result' },
  { from: 'workspace-agent', to: 'workspace', type: 'data', label: 'workspace data' },
  { from: 'workspace-agent', to: 'runtime', type: 'data', label: 'run/session (P1)' },
];

export function loadFamilyCatalog(workspace = {}) {
  if (!workspace || typeof workspace !== 'object') return { nodes: [], edges: [] };
  const workspaceId = workspace.id ?? 'chorus';
  const workspaceName = workspace.name ?? workspaceId;
  const nodes = BASE_NODES.map((node) => {
    if (node.layer !== 'workspace' || node.id === 'workspace') return { ...node, source: 'declared', workspaceId: node.layer === 'workspace' ? workspaceId : null };
    return { ...node, source: 'declared', workspaceId, currentWorkspace: true };
  });
  const shaped = nodes.map((node) => (node.id === 'workspace' ? { ...node, name: `Workspace · ${workspaceName}`, currentWorkspace: true } : node));
  return { nodes: shaped, edges: BASE_EDGES.map((edge) => ({ ...edge })) };
}
