/** UI-30 ShellState 身份：tab id 构造/解析与视图规范化。 */
export const MAX_TABS_PER_PANE = 10;
export const PANE_IDS = ['left', 'right'];

export const agentTabId = (agentId) => `agent:${agentId}`;
export const architectureTabId = (workspaceId) => `architecture:${workspaceId}`;
export const fileTabId = (workspaceId, path) => `file:${workspaceId}:${path}`;

export function kindOf(tab) {
  if (!tab) return 'unknown';
  if (['agent', 'architecture', 'file', 'conversation'].includes(tab.kind)) return tab.kind;
  const id = typeof tab.id === 'string' ? tab.id : '';
  if (id === 'architecture') return 'architecture';
  if (id.startsWith('architecture:')) return 'architecture';
  if (id.startsWith('agent:') || id.startsWith('conversation:') || id.startsWith('file:')) return id.slice(0, id.indexOf(':'));
  return 'unknown';
}

function agentIdOf(tab, kind) {
  if (typeof tab.agentId === 'string' && tab.agentId) return tab.agentId;
  const id = typeof tab.id === 'string' ? tab.id : '';
  const prefix = kind === 'conversation' ? 'conversation:' : 'agent:';
  return id.startsWith(prefix) ? id.slice(prefix.length) : '';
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
    const agentId = agentIdOf(input, kind);
    if (!agentId) return null;
    return { ...input, id: agentTabId(agentId), kind, agentId, title: input.title ?? agentId, workspaceId: input.workspaceId ?? null };
  }
  if (kind === 'conversation') {
    const agentId = agentIdOf(input, kind);
    if (!agentId) return null;
    return { ...input, id: `conversation:${agentId}`, kind, agentId, title: input.title ?? agentId, workspaceId: input.workspaceId ?? null };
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
  return tab.id;
}
