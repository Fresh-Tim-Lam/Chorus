import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { planWaves, scheduleReadyTasks, selectRoleForTask, writeScopesOverlap } from '../../src/daemon/commands/task-scheduler.js';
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

describe('D-161 bounded scheduling', () => {
  it('waves only different roles with non-overlapping writeScopes', () => {
    const roles = loadRoles(process.cwd());
    expect(writeScopesOverlap(['src/a'], ['src/a/b'])).toBe(true);
    expect(writeScopesOverlap(['src/a'], ['src/b'])).toBe(false);
    expect(writeScopesOverlap(['src/a'], ['docs/a'])).toBe(false);
    const tasks = [
      { id: 'A', title: 'A', writeScopes: [], assigneeRole: 'lead', evidence: [], status: 'ready' as const, revision: 0, attempts: 0, createdAt: 1 },
      { id: 'B', title: 'B', writeScopes: ['src/'], evidence: [], status: 'ready' as const, revision: 0, attempts: 0, createdAt: 1 },
      { id: 'C', title: 'C', writeScopes: ['src/other'], evidence: [], status: 'ready' as const, revision: 0, attempts: 0, createdAt: 1 },
    ];
    const waves = planWaves(tasks, roles, 2);
    expect(waves[0].map((item) => item.task.id)).toEqual(['A', 'B']);
    expect(waves[1].map((item) => item.task.id)).toEqual(['C']);
  });

  it('runs compatible tasks concurrently and keeps result order', async () => {
    const rootDir = root(); seed(rootDir);
    const store = new TaskStore({ rootDir, now: () => 1 });
    store.create({ id: 'T-1', title: '实现', writeScopes: ['src/'] });
    store.create({ id: 'T-2', title: '设计', writeScopes: ['docs/design/brand/'] });
    let active = 0; let maxActive = 0;
    const concurrentRuntime = (): LeadRuntime => ({
      runLeadTurn: async () => {
        active += 1; maxActive = Math.max(maxActive, active);
        await new Promise((resolve) => setTimeout(resolve, 20));
        active -= 1;
        return { finalResponse: 'OK', finishReason: 'stop', sessionId: 'fake', durationMs: 20, events: 0, notifications: 0, resumed: false, resumeReason: null };
      },
      close: async () => undefined,
    });
    const results = await scheduleReadyTasks({ rootDir, runtimeFactory: concurrentRuntime, now: () => 2, concurrency: 2 });
    expect(maxActive).toBe(2);
    expect(results.map((item) => item.taskId)).toEqual(['T-1', 'T-2']);
    expect(results.every((item) => item.ok)).toBe(true);
  });

  it('rejects invalid concurrency instead of silently clamping', async () => {
    const rootDir = root(); seed(rootDir);
    await expect(scheduleReadyTasks({ rootDir, runtimeFactory: () => runtime(), concurrency: 0 })).rejects.toThrow('concurrency must be 1..4');
    await expect(scheduleReadyTasks({ rootDir, runtimeFactory: () => runtime(), concurrency: 5 })).rejects.toThrow('concurrency must be 1..4');
  });
});
