/**
 * D-150/D-161 确定性任务角色路由与有界批量执行。
 * 显式 assigneeRole 优先，否则按 writeScopes 最长唯一匹配；多匹配/无匹配 fail closed。
 * 并发仅在角色不同且 writeScopes 不相交时发生，结果按原顺序返回。
 */
import { loadRoles, type RoleDefinition } from '../../runtime/pool/roles.js';
import type { LeadRuntime } from '../../runtime/session/dsh-runtime.js';
import { TaskStore, type StoredTask } from '../../tasks/task-store.js';
import { runTaskWithRole, type TaskRunResult } from './task-orchestrator.js';

export type RoleSelection = { ok: true; roleId: string } | { ok: false; reason: string; detail: string };
export const MAX_SCHEDULE_CONCURRENCY = 4;

const SCOPE_RULES: Array<{ prefix: string; roleId: string }> = [
  { prefix: '.chorus/reviews', roleId: 'dev-reviewer' },
  { prefix: 'evidence', roleId: 'dev-reviewer' },
  { prefix: 'docs/design/brand', roleId: 'design-lead' },
  { prefix: 'artifacts/brand', roleId: 'visual-designer' },
  { prefix: 'src', roleId: 'dev-implementer' },
  { prefix: 'tests', roleId: 'dev-implementer' },
  { prefix: 'docs', roleId: 'docs-curator' },
  { prefix: 'todo', roleId: 'docs-curator' },
];

export function selectRoleForTask(task: Pick<StoredTask, 'assigneeRole' | 'writeScopes'>, roles: readonly RoleDefinition[]): RoleSelection {
  const ids = new Set(roles.map((role) => role.id));
  if (task.assigneeRole) {
    return ids.has(task.assigneeRole)
      ? { ok: true, roleId: task.assigneeRole }
      : { ok: false, reason: 'unknown-assignee-role', detail: `assigneeRole ${task.assigneeRole} is not in frozen roster` };
  }
  const matched = new Set<string>();
  for (const rawScope of task.writeScopes ?? []) {
    const scope = rawScope.replace(/\\/g, '/');
    const candidates = SCOPE_RULES
      .filter((rule) => scope === rule.prefix || scope.startsWith(`${rule.prefix}/`))
      .filter((rule) => ids.has(rule.roleId))
      .sort((left, right) => right.prefix.length - left.prefix.length);
    if (candidates[0]) matched.add(candidates[0].roleId);
  }
  const matchedIds = [...matched];
  if (matchedIds.length === 0) return { ok: false, reason: 'no-role-matched', detail: 'no writeScope matched a frozen-roster role' };
  if (matchedIds.length > 1) return { ok: false, reason: 'ambiguous-role', detail: `writeScopes matched ${matchedIds.join(', ')}` };
  return { ok: true, roleId: matchedIds[0]! };
}

const normalizeScope = (value: string) => value.replace(/\\/g, '/').replace(/\/+$/, '');
export function writeScopesOverlap(left: readonly string[], right: readonly string[]): boolean {
  for (const a of left) for (const b of right) {
    const x = normalizeScope(a); const y = normalizeScope(b);
    if (x === y || x.startsWith(`${y}/`) || y.startsWith(`${x}/`)) return true;
  }
  return false;
}

export interface PlannedTask { task: StoredTask; selection: RoleSelection }
const canRunTogether = (left: PlannedTask, right: PlannedTask): boolean => {
  if (!left.selection.ok || !right.selection.ok) return false;
  return left.selection.roleId !== right.selection.roleId
    && !writeScopesOverlap(left.task.writeScopes ?? [], right.task.writeScopes ?? []);
};
export function planWaves(tasks: readonly StoredTask[], roles: readonly RoleDefinition[], concurrency: number): PlannedTask[][] {
  let pending: PlannedTask[] = tasks.map((task) => ({ task, selection: selectRoleForTask(task, roles) }));
  const waves: PlannedTask[][] = [];
  while (pending.length > 0) {
    const wave: PlannedTask[] = [];
    const rest: PlannedTask[] = [];
    for (const item of pending) {
      const compatible = item.selection.ok && wave.every((other) => canRunTogether(other, item));
      if (wave.length < concurrency && compatible) wave.push(item);
      else rest.push(item);
    }
    if (wave.length === 0) wave.push(rest.shift()!);
    waves.push(wave);
    pending = rest;
  }
  return waves;
}

export interface ScheduleOptions {
  rootDir: string;
  runtimeFactory: (roleId: string) => LeadRuntime;
  limit?: number;
  now?: () => number;
  timeoutMs?: number;
  concurrency?: number;
  contextPacketForRole?: (roleId: string, taskId: string) => string;
}

export interface ScheduledTaskResult extends TaskRunResult {
  taskId: string;
  roleId?: string;
  selectionReason?: string;
}

export async function scheduleReadyTasks(options: ScheduleOptions): Promise<ScheduledTaskResult[]> {
  const rootDir = options.rootDir;
  const concurrency = options.concurrency ?? 1;
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > MAX_SCHEDULE_CONCURRENCY) throw new Error(`concurrency must be 1..${MAX_SCHEDULE_CONCURRENCY}`);
  const roles = loadRoles(rootDir);
  const store = new TaskStore({ rootDir, now: options.now });
  const ready = store.list().filter((task) => task.status === 'ready').slice(0, options.limit ?? 50);
  const indexById = new Map(ready.map((task, index) => [task.id, index]));
  const results = new Map<number, ScheduledTaskResult>();
  for (const wave of planWaves(ready, roles, concurrency)) {
    await Promise.all(wave.map(async ({ task, selection }) => {
      const index = indexById.get(task.id) ?? 0;
      if (!selection.ok) {
        results.set(index, { ok: false, taskId: task.id, selectionReason: selection.reason, detail: selection.detail });
        return;
      }
      const run = await runTaskWithRole({
        rootDir, taskId: task.id, roleId: selection.roleId,
        runtimeFactory: options.runtimeFactory, now: options.now, timeoutMs: options.timeoutMs,
        contextPacket: options.contextPacketForRole?.(selection.roleId, task.id),
      });
      results.set(index, { ...run, taskId: task.id, roleId: selection.roleId });
    }));
  }
  return ready.map((_, index) => results.get(index)!);
}
