/** D-160：任务执行的 HTTP 入口；只调用共享 task orchestrator / scheduler，不复制执行语义。 */
import type { IncomingMessage } from 'node:http';
import { createDefaultSliceFactories } from '../../commands/slice-factories.js';
import { runTaskWithRole, type TaskRunResult } from '../../commands/task-orchestrator.js'; import { contextPacketForRole } from '../../commands/task-context.js';
import { MAX_SCHEDULE_CONCURRENCY, scheduleReadyTasks, type ScheduledTaskResult } from '../../commands/task-scheduler.js';
import { isFrozenRoleId, publicRoleViews } from '../../../runtime/pool/roles.js';
import type { SliceRuntimeFactories } from '../../../runtime/slice/runtime-slice.js';
import { readJsonBody } from '../api-http.js';

export interface TaskExecutionRouteResult { status: number; body: unknown }
export interface TaskExecutionRouteOptions {
  pathname: string;
  method: string;
  url: URL;
  request: IncomingMessage;
  rootDir: string;
  now?: () => number;
  draining?: boolean;
  drainReason?: string;
  sliceRuntimeFactory?: () => SliceRuntimeFactories;
}

const error = (status: number, code: string, detail?: string): TaskExecutionRouteResult => ({ status, body: detail ? { error: code, detail } : { error: code } });
const record = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const positiveInt = (value: unknown): number | undefined => typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : undefined;

export async function handleTaskExecutionRoutes(options: TaskExecutionRouteOptions): Promise<TaskExecutionRouteResult | null> {
  const { pathname, method } = options;
  const runMatch = /^\/api\/tasks\/([^/]+)\/run$/.exec(pathname);
  const isSchedule = pathname === '/api/tasks/schedule';
  const isRoles = pathname === '/api/roles';
  if (!runMatch && !isSchedule && !isRoles) return null;
  if (options.draining) return error(503, 'daemon-draining', options.drainReason ?? 'daemon is shutting down');
  if (isRoles) return method === 'GET' ? { status: 200, body: publicRoleViews(options.rootDir) } : error(405, 'method-not-allowed');
  if (method !== 'POST') return error(405, 'method-not-allowed');

  let parsed: unknown;
  try { parsed = await readJsonBody(options.request); } catch { return error(400, 'bad-request'); }
  const payload: Record<string, unknown> = record(parsed) ? parsed : {};
  const timeoutMs = positiveInt(payload.timeoutMs);
  if (payload.timeoutMs !== undefined && timeoutMs === undefined) return error(400, 'invalid-timeout-ms');

  const factories = (options.sliceRuntimeFactory ?? (() => createDefaultSliceFactories(options.rootDir)))();
  const runtimeFactory = factories.roleRuntimeFactory;
  if (!runtimeFactory) return error(500, 'role-runtime-unavailable');

  if (runMatch) {
    let taskId: string;
    try { taskId = decodeURIComponent(runMatch[1] ?? ''); } catch { return error(400, 'bad-request'); }
    const roleId = typeof payload.roleId === 'string' ? payload.roleId : '';
    if (!taskId || !isFrozenRoleId(options.rootDir, roleId)) return error(400, 'invalid-task-or-role', `role must be one of ${publicRoleViews(options.rootDir).map((role) => role.id).join(', ')}`);
    const result: TaskRunResult = await runTaskWithRole({ rootDir: options.rootDir, taskId, roleId, runtimeFactory, now: options.now, timeoutMs, contextPacket: contextPacketForRole(options.rootDir, roleId, taskId) });
    return { status: result.ok ? 200 : 422, body: { ...result, schema: 'chorus/task-run-http-result/v1' } };
  }

  const limit = positiveInt(payload.limit);
  if (payload.limit !== undefined && limit === undefined) return error(400, 'invalid-limit');
  const concurrency = positiveInt(payload.concurrency);
  if (payload.concurrency !== undefined && (concurrency === undefined || concurrency > MAX_SCHEDULE_CONCURRENCY)) return error(400, 'invalid-concurrency', `concurrency must be 1..${MAX_SCHEDULE_CONCURRENCY}`);
  const results: ScheduledTaskResult[] = await scheduleReadyTasks({ rootDir: options.rootDir, runtimeFactory, limit, now: options.now, timeoutMs, concurrency, contextPacketForRole: (roleId, taskId) => contextPacketForRole(options.rootDir, roleId, taskId) });
  return { status: results.some((item) => !item.ok) ? 422 : 200, body: { schema: 'chorus/task-schedule-http-result/v1', results } };
}
