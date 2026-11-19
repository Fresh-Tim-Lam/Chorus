/**
 * daemon 只读 HTTP 路由（S3-3d 从 api.ts 抽出，为 decisions 路由腾行数/保持 files≤300）。
 * workspace/tasks/task detail/team/timeline 保持原有 200/400/404/405 语义。
 */
import { DEFAULT_EVENT_LIMIT, MAX_EVENT_LIMIT, type WorkspaceStore } from './workspace-store.js';

export interface ReadRouteResult {
  status: number;
  body: unknown;
}

export interface ReadRouteOptions {
  pathname: string;
  method: string;
  url: URL;
  store: WorkspaceStore;
}

function error(status: number, code: string, detail?: string): ReadRouteResult {
  return { status, body: detail === undefined ? { error: code } : { error: code, detail } };
}

function isReadMethod(method: string): boolean {
  return method === 'GET' || method === 'HEAD';
}

export function handleReadRoutes(options: ReadRouteOptions): ReadRouteResult | null {
  const { pathname, method, url, store } = options;
  const isWorkspace = pathname === '/api/workspace';
  const isTasks = pathname === '/api/tasks';
  const isTaskDetail = pathname.startsWith('/api/tasks/');
  const isTeam = pathname === '/api/team';
  const isTimeline = pathname === '/api/timeline';
  if (!isWorkspace && !isTasks && !isTaskDetail && !isTeam && !isTimeline) return null;
  if (!isReadMethod(method)) return error(405, 'method-not-allowed');
  if (isWorkspace) return { status: 200, body: store.getSnapshot() };
  if (isTasks) return { status: 200, body: store.listTasks() };
  if (isTaskDetail) {
    let taskId: string;
    try {
      taskId = decodeURIComponent(pathname.slice('/api/tasks/'.length));
    } catch {
      return error(400, 'bad-request');
    }
    const task = store.getTask(taskId);
    return task ? { status: 200, body: task } : error(404, 'task-not-found');
  }
  if (isTeam) return { status: 200, body: store.getTeam() };
  const rawLimit = url.searchParams.get('limit');
  let limit = DEFAULT_EVENT_LIMIT;
  if (rawLimit !== null) {
    const parsed = Number(rawLimit);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_EVENT_LIMIT) {
      return error(400, 'invalid-limit', `limit must be an integer in 1..${MAX_EVENT_LIMIT}`);
    }
    limit = parsed;
  }
  return { status: 200, body: store.listEvents(limit) };
}
