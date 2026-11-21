/** UI-35 ShellState 身份：region/tab id 构造/解析与视图规范化。 */
export const MAX_TABS_PER_REGION = 10;
export const REGION_IDS = ['A', 'B'];

export const agentTabId = (agentId) => `agent:${agentId}`;
export const architectureTabId = (workspaceId) => `architecture:${workspaceId}`;
export const decisionTabId = (workspaceId, decisionId) => `decision:${workspaceId}:${decisionId}`;
export const fileTabId = (workspaceId, path) => `file:${workspaceId}:${path}`;

export function kindOf(tab) {
  if (!tab) return 'unknown';
  if (['agent', 'architecture', 'decision', 'file'].includes(tab.kind)) return tab.kind;
  const id = typeof tab.id === 'string' ? tab.id : '';
  if (id === 'architecture') return 'architecture';
  if (id.startsWith('architecture:')) return 'architecture';
  if (id.startsWith('decision:')) return 'decision';
  if (id.startsWith('agent:') || id.startsWith('file:')) return id.slice(0, id.indexOf(':'));
  return 'unknown';
}

function agentIdOf(tab) {
  if (typeof tab.agentId === 'string' && tab.agentId) return tab.agentId;
  const id = typeof tab.id === 'string' ? tab.id : '';
  return id.startsWith('agent:') ? id.slice(6) : '';
}

function pathOf(tab) {
  if (typeof tab.path === 'string' && tab.path) return tab.path;
  const id = typeof tab.id === 'string' ? tab.id : '';
  if (!id.startsWith('file:')) return '';
  const rest = id.slice(5);
  const slash = rest.indexOf(':');
  return slash >= 0 ? rest.slice(slash + 1) : rest;
}

/** 接受 UI-25..31 旧 item，统一成 UI-30 canonical ViewTab。 */
export function normalizeTab(input, currentWorkspaceId) {
  if (!input || typeof input !== 'object') return null;
  const kind = kindOf(input);
  if (kind === 'architecture') {
    const workspaceId = String(input.workspaceId ?? currentWorkspaceId ?? '');
    if (!workspaceId) return null;
    const id = typeof input.id === 'string' && input.id.startsWith('architecture:') ? input.id : architectureTabId(workspaceId);
    return { id, kind, title: input.title ?? 'Agent Architecture', workspaceId };
  }
  if (kind === 'agent') {
    const agentId = agentIdOf(input);
    if (!agentId) return null;
    return { ...input, id: agentTabId(agentId), kind, agentId, title: input.title ?? agentId, workspaceId: input.workspaceId ?? null };
  }
  if (kind === 'decision') {
    const workspaceId = String(input.workspaceId ?? currentWorkspaceId ?? '');
    const decisionId = String(input.decisionId ?? (typeof input.id === 'string' ? input.id.split(':').slice(2).join(':') : ''));
    if (!workspaceId || !decisionId) return null;
    return { ...input, id: decisionTabId(workspaceId, decisionId), kind, workspaceId, decisionId, title: input.title ?? decisionId };
  }
  if (kind === 'file') {
    const path = pathOf(input);
    if (!path) return null;
    const workspaceId = String(input.workspaceId ?? currentWorkspaceId ?? '');
    if (!workspaceId) return null;
    return { ...input, id: fileTabId(workspaceId, path), kind, path, title: input.title ?? (path.split('/').pop() || path), workspaceId };
  }
  return null;
}

/** 同一身份全局唯一；architecture 以 workspace 为身份，file 以 workspace+path。 */
export function tabIdentity(tab) {
  if (!tab) return '';
  if (tab.kind === 'architecture') return `architecture:${tab.workspaceId ?? ''}`;
  if (tab.kind === 'decision') return tab.id;
  return tab.id;
}
