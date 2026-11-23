/** UI-40 MainState 纯身份：PageTab 类型/身份生成；不依赖旧 ShellState。 */
export const PAGE_TYPES = ['file', 'agent', 'architecture', 'decision'];
export const MAX_TABS_PER_PAGE = 10;
export const PAGE_SCENE_VERSION = 'chorus.pageScene.v1';

export const pageTabId = {
  agent: (agentId) => `agent:${agentId}`,
  architecture: (workspaceId) => `architecture:${workspaceId}`,
  decision: (workspaceId, decisionId) => `decision:${workspaceId}:${decisionId}`,
  file: (workspaceId, path) => `file:${workspaceId}:${path}`,
};

export function pageTypeOf(input) {
  if (!input || typeof input !== 'object') return null;
  if (PAGE_TYPES.includes(input.type)) return input.type;
  if (PAGE_TYPES.includes(input.kind)) return input.kind;
  const id = typeof input.id === 'string' ? input.id : '';
  if (id.startsWith('architecture:')) return 'architecture';
  if (id.startsWith('decision:')) return 'decision';
  if (id.startsWith('agent:')) return 'agent';
  if (id.startsWith('file:')) return 'file';
  return null;
}

function tailOf(id, prefix) {
  return typeof id === 'string' && id.startsWith(prefix) ? id.slice(prefix.length) : '';
}

function fileParts(id, workspaceId) {
  const rest = tailOf(id, 'file:');
  if (!rest) return null;
  const separator = rest.indexOf(':');
  if (separator < 0) return { workspaceId: workspaceId ?? '', path: rest };
  return { workspaceId: rest.slice(0, separator) || workspaceId || '', path: rest.slice(separator + 1) };
}

function cleanWorkspace(value) {
  return typeof value === 'string' && value ? value : '';
}

/** 把 UI-25..31 旧 item / UI-40 PageTab 统一为 canonical PageTab（type 字段）。 */
export function normalizePageTab(input, currentWorkspaceId) {
  const type = pageTypeOf(input);
  if (!type) return null;
  if (type === 'agent') {
    const agentId = typeof input.agentId === 'string' && input.agentId
      ? input.agentId
      : tailOf(input.id, 'agent:');
    if (!agentId) return null;
    return {
      id: pageTabId.agent(agentId),
      type,
      agentId,
      workspaceId: cleanWorkspace(input.workspaceId) || null,
      title: input.title ?? agentId,
    };
  }
  if (type === 'architecture') {
    const fromId = tailOf(input.id, 'architecture:');
    const workspaceId = cleanWorkspace(input.workspaceId) || fromId || cleanWorkspace(currentWorkspaceId);
    if (!workspaceId) return null;
    return { id: pageTabId.architecture(workspaceId), type, workspaceId, title: input.title ?? 'Agent Architecture' };
  }
  if (type === 'decision') {
    const fromId = tailOf(input.id, 'decision:');
    const separator = fromId.indexOf(':');
    const workspaceId = cleanWorkspace(input.workspaceId) || (separator > 0 ? fromId.slice(0, separator) : '') || cleanWorkspace(currentWorkspaceId);
    const decisionId = typeof input.decisionId === 'string' && input.decisionId ? input.decisionId : separator >= 0 ? fromId.slice(separator + 1) : '';
    if (!workspaceId || !decisionId) return null;
    return { id: pageTabId.decision(workspaceId, decisionId), type, workspaceId, decisionId, title: input.title ?? decisionId };
  }
  const parts = fileParts(typeof input.id === 'string' ? input.id : '', input.workspaceId);
  const workspaceId = cleanWorkspace(input.workspaceId) || parts?.workspaceId || cleanWorkspace(currentWorkspaceId);
  const path = typeof input.path === 'string' && input.path ? input.path : parts?.path ?? '';
  if (!workspaceId || !path) return null;
  // locate 与顶层 excerpt 合并成一个意图：同 tab 重定位时需要一起带过去。
  const locateIntent = normalizeLocateIntent({
    ...(input.locate && typeof input.locate === 'object' ? input.locate : {}),
    ...(typeof input.excerpt === 'string' && input.excerpt.trim() !== '' ? { excerpt: input.excerpt } : {}),
    ...(typeof input.section === 'string' && input.section.trim() !== '' ? { section: input.section } : {}),
    ...(typeof input.label === 'string' && input.label.trim() !== '' ? { label: input.label } : {}),
    ...(input.binding && typeof input.binding === 'object' ? { binding: input.binding } : {}),
  });
  return {
    id: pageTabId.file(workspaceId, path),
    type,
    workspaceId,
    path,
    title: input.title ?? (path.split('/').pop() || path),
    ...(locateIntent ? { locate: locateIntent } : {}),
  };
}

function locateOf(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const { startLine, endLine, blockId } = value;
  const location = {
    ...(typeof startLine === 'number' && Number.isInteger(startLine) && startLine >= 1 ? { startLine } : {}),
    ...(typeof endLine === 'number' && Number.isInteger(endLine) && endLine >= 1 ? { endLine } : {}),
    ...(typeof blockId === 'string' && blockId ? { blockId } : {}),
  };
  return Object.keys(location).length ? location : null;
}

/** 只保留可重现的定位意图；tab id 不受 locate 影响（同一文件只有一条 tab）。 */
export function normalizeLocateIntent(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const location = locateOf(value.location ?? value);
  const excerpt = typeof value.excerpt === 'string' && value.excerpt.trim() !== '' ? value.excerpt.trim().slice(0, 1000) : '';
  const section = typeof value.section === 'string' && value.section.trim() !== '' ? value.section.trim().slice(0, 100) : '';
  const label = typeof value.label === 'string' && value.label.trim() !== '' ? value.label.trim().slice(0, 300) : '';
  const rawBinding = value.binding && typeof value.binding === 'object' && !Array.isArray(value.binding) ? value.binding : null;
  const binding = rawBinding ? {
    ...(typeof rawBinding.path === 'string' ? { path: rawBinding.path } : {}),
    ...(locateOf(rawBinding.location) ? { location: locateOf(rawBinding.location) } : {}),
    ...(typeof rawBinding.fileSha256 === 'string' ? { fileSha256: rawBinding.fileSha256 } : {}),
    ...(typeof rawBinding.excerptHash === 'string' ? { excerptHash: rawBinding.excerptHash } : {}),
    ...(typeof rawBinding.excerpt === 'string' ? { excerpt: rawBinding.excerpt } : {}),
    ...(typeof rawBinding.label === 'string' ? { label: rawBinding.label } : {}),
    ...(rawBinding.binding && typeof rawBinding.binding === 'object' ? { binding: rawBinding.binding } : {}),
  } : null;
  if (!location && !excerpt && !section && !binding) return null;
  return { ...(location ? { location } : {}), ...(excerpt ? { excerpt } : {}), ...(section ? { section } : {}), ...(label ? { label } : {}), ...(binding ? { binding } : {}) };
}

export function pageIdentityOf(tab) {
  if (!tab) return '';
  if (tab.type === 'agent') return tab.agentId ?? '';
  if (tab.type === 'architecture') return tab.workspaceId ?? '';
  if (tab.type === 'decision') return tab.workspaceId ?? '';
  if (tab.type === 'file') return `${tab.workspaceId ?? ''}:${tab.path ?? ''}`;
  return '';
}

export function pageIdentity(type, tab) {
  return pageIdentityOf({ ...tab, type: type ?? tab?.type });
}

export function sceneKey(type, identity) {
  return `${PAGE_SCENE_VERSION}:${type}:${identity}`;
}

/** 旧 UI 适配层暂时共用：canonical PageTab → 旧 ViewTab（kind）。 */
export function toLegacyTab(tab) {
  return tab ? { ...tab, kind: tab.type } : null;
}

export function fromLegacyTab(tab) {
  return normalizePageTab(tab);
}
