/**
 * D-150 确定性任务角色路由与批量执行：显式 assigneeRole 优先，否则按 writeScopes 唯一匹配。
 * 多匹配/无匹配 fail closed；不按标题或自然语言猜角色。
 */
import { loadRoles, type RoleDefinition } from '../../runtime/pool/roles.js';
import type { LeadRuntime } from '../../runtime/session/dsh-runtime.js';
import { TaskStore, type StoredTask } from '../../tasks/task-store.js';
import { runTaskWithRole, type TaskRunResult } from './task-orchestrator.js';

export type RoleSelection = { ok: true; roleId: string } | { ok: false; reason: string; detail: string };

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

export interface ScheduleOptions {
  rootDir: string;
  runtimeFactory: (roleId: string) => LeadRuntime;
  limit?: number;
  now?: () => number;
  timeoutMs?: number;
}

export interface ScheduledTaskResult extends TaskRunResult {
  taskId: string;
  roleId?: string;
  selectionReason?: string;
}

export async function scheduleReadyTasks(options: ScheduleOptions): Promise<ScheduledTaskResult[]> {
  const rootDir = options.rootDir;
  const roles = loadRoles(rootDir);
  const store = new TaskStore({ rootDir, now: options.now });
  const ready = store.list().filter((task) => task.status === 'ready').slice(0, options.limit ?? 50);
  const results: ScheduledTaskResult[] = [];
  for (const task of ready) {
    const selection = selectRoleForTask(task, roles);
    if (!selection.ok) {
      results.push({ ok: false, taskId: task.id, selectionReason: selection.reason, detail: selection.detail });
      continue;
    }
    const run = await runTaskWithRole({
      rootDir, taskId: task.id, roleId: selection.roleId,
      runtimeFactory: options.runtimeFactory, now: options.now, timeoutMs: options.timeoutMs,
    });
    results.push({ ...run, taskId: task.id, roleId: selection.roleId });
  }
  return results;
}
