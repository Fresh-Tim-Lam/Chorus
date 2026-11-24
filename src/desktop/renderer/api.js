/**
 * Chorus renderer API 客户端（S2-2）。
 *
 * 只做同源 `/api/*` 的 fetch 封装与错误归一化；接口契约见 `src/daemon/README.md`。
 * 失败一律抛 Error（页面显示 error 三态），不吞异常、不白屏。
 */
const REQUEST_TIMEOUT_MS = 8000;

async function request(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(path, {
      ...options,
      signal: controller.signal,
      headers: { accept: 'application/json', ...(options.headers ?? {}) },
    });
    const text = await response.text();
    let payload = null;
    if (text.trim() !== '') {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }
    if (!response.ok) {
      const detail = payload && typeof payload.error === 'string' ? payload.error : `HTTP ${response.status}`;
      const error = new Error(detail);
      error.status = response.status;
      error.code = payload && typeof payload.error === 'string' ? payload.error : undefined;
      throw error;
    }
    return payload;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('请求超时：本地 daemon 未响应');
    }
    throw error instanceof Error ? error : new Error('请求失败');
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  getWorkspace: () => request('/api/workspace'),
  getWorkspaceTree: (path = '', depth = 1) =>
    request(`/api/workspace/tree?path=${encodeURIComponent(path)}&depth=${encodeURIComponent(String(depth))}`),
  getWorkspaceFile: (path) => request(`/api/workspace/file?path=${encodeURIComponent(path)}`),
  getTasks: () => request('/api/tasks'), getTask: (id) => request(`/api/tasks/${encodeURIComponent(id)}`), getRoles: () => request('/api/roles'),
  runTask: (id, payload) => request(`/api/tasks/${encodeURIComponent(id)}/run`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }),
  scheduleTasks: (payload) => request('/api/tasks/schedule', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }),
  getTeam: () => request('/api/team'),
  getTimeline: (limit = 50) => request(`/api/timeline?limit=${encodeURIComponent(String(limit))}`),
  getCommands: () => request('/api/commands'),
  dispatchCommand: (id) =>
    request(`/api/commands/${encodeURIComponent(id)}/dispatch`, { method: 'POST' }),
  postCommand: (text, actor) => request('/api/commands', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, actor }) }),
  postRuntimeMessage: (text, actor) =>
    request('/api/runtime/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, actor }),
    }),
  getRuntimeQueue: () => request('/api/runtime/queue'),
  getRuntimeStatus: () => request('/api/runtime/status'),
  getRuntimeEvents: (commandId) => request(`/api/runtime/events/${encodeURIComponent(commandId)}`),
  getDecisions: (status) => request(`/api/decisions${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  resolveDecision: (id, payload) =>
    request(`/api/decisions/${encodeURIComponent(id)}/resolve`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }),
};
