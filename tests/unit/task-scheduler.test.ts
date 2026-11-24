import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { scheduleReadyTasks, selectRoleForTask } from '../../src/daemon/commands/task-scheduler.js';
import { loadRoles } from '../../src/runtime/pool/roles.js';
import type { LeadRuntime } from '../../src/runtime/session/dsh-runtime.js';
import { TaskStore } from '../../src/tasks/task-store.js';

const dirs: string[] = [];
const root = (): string => { const dir = mkdtempSync(path.join(os.tmpdir(), 'task-scheduler-')); dirs.push(dir); return dir; };
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }); });
const runtime = (): LeadRuntime => ({
  runLeadTurn: async () => ({ finalResponse: 'OK', finishReason: 'stop', sessionId: 'fake', durationMs: 1, events: 0, notifications: 0, resumed: false, resumeReason: null }),
  close: async () => undefined,
});
function seed(rootDir: string): void {
  const frozen = path.join(rootDir, 'docs', 'migration', 'dsh-transition-2026-11-18');
  mkdirSync(frozen, { recursive: true });
  for (const name of ['roster.json', 'manifest.json']) copyFileSync(path.join(process.cwd(), 'docs', 'migration', 'dsh-transition-2026-11-18', name), path.join(frozen, name));
  mkdirSync(path.join(rootDir, '.chorus', 'runtime'), { recursive: true });
  writeFileSync(path.join(rootDir, '.chorus', 'runtime.json'), '{}');
}

describe('D-150 deterministic task routing', () => {
  it('selects explicit role or unique writeScope role and fails closed on ambiguity', () => {
    const roles = loadRoles(process.cwd());
    expect(selectRoleForTask({ assigneeRole: 'dev-reviewer', writeScopes: ['src/'] }, roles)).toMatchObject({ ok: true, roleId: 'dev-reviewer' });
    expect(selectRoleForTask({ writeScopes: ['src/a.ts'] }, roles)).toMatchObject({ ok: true, roleId: 'dev-implementer' });
    expect(selectRoleForTask({ writeScopes: ['src/', 'docs/'] }, roles)).toMatchObject({ ok: false, reason: 'ambiguous-role' });
    expect(selectRoleForTask({ writeScopes: ['unknown/'] }, roles)).toMatchObject({ ok: false, reason: 'no-role-matched' });
  });

  it('schedules ready tasks to unique roles and leaves ambiguous tasks ready', async () => {
    const rootDir = root(); seed(rootDir);
    const store = new TaskStore({ rootDir, now: () => 1 });
    store.create({ id: 'T-A', title: '实现', writeScopes: ['src/'] });
    store.create({ id: 'T-B', title: '设计', writeScopes: ['docs/design/brand/'] });
    store.create({ id: 'T-C', title: '歧义', writeScopes: ['src/', 'docs/'] });
    const results = await scheduleReadyTasks({ rootDir, runtimeFactory: () => runtime(), now: () => 2 });
    expect(results).toHaveLength(3);
    expect(results.find((item) => item.taskId === 'T-A')).toMatchObject({ ok: true, roleId: 'dev-implementer' });
    expect(results.find((item) => item.taskId === 'T-B')).toMatchObject({ ok: true, roleId: 'design-lead' });
    expect(results.find((item) => item.taskId === 'T-C')).toMatchObject({ ok: false, selectionReason: 'ambiguous-role' });
    const after = new TaskStore({ rootDir, now: () => 3 });
    expect(after.get('T-C')?.status).toBe('ready');
  });
});
