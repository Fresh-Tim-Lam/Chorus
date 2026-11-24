import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runTaskWithRole } from '../../src/daemon/commands/task-orchestrator.js';
import { TaskStore } from '../../src/tasks/task-store.js';
import type { LeadRuntime } from '../../src/runtime/session/dsh-runtime.js';

const dirs: string[] = [];
const root = (): string => { const dir = mkdtempSync(path.join(os.tmpdir(), 'task-orchestrator-')); dirs.push(dir); return dir; };
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }); });

const runtime = (finalResponse: string): LeadRuntime => ({
  runLeadTurn: async () => ({ finalResponse, finishReason: 'stop', sessionId: 'fake', durationMs: 1, events: 0, notifications: 0, resumed: false, resumeReason: null }),
  close: async () => undefined,
});

describe('D-149 explicit role task execution', () => {
  it('claims, runs, writes evidence and completes a task', async () => {
    const rootDir = root();
    const store = new TaskStore({ rootDir, now: () => 1 });
    const task = store.create({ id: 'T-ROLE-1', title: '整理验收清单', acceptance: '列出 3 条', writeScopes: ['docs/'] });
    const result = await runTaskWithRole({
      rootDir, taskId: task.id, roleId: 'dev-implementer',
      runtimeFactory: () => runtime('1. 第一条\n2. 第二条\n3. 第三条'), now: () => 2,
    });
    expect(result.ok).toBe(true);
    expect(result.task?.status).toBe('completed');
    expect(result.task?.ownerId).toBe('dev-implementer');
    expect(result.evidencePath).toBe('artifacts/runtime-tasks/T-ROLE-1.json');
    expect(readFileSync(path.join(rootDir, result.evidencePath!), 'utf8')).toContain('第一条');
  });

  it('does not complete the task when runtime output is empty', async () => {
    const rootDir = root();
    const store = new TaskStore({ rootDir, now: () => 1 });
    const task = store.create({ id: 'T-ROLE-2', title: '失败任务' });
    const result = await runTaskWithRole({
      rootDir, taskId: task.id, roleId: 'dev-reviewer',
      runtimeFactory: () => runtime(''), now: () => 2,
    });
    expect(result).toMatchObject({ ok: false, code: 'incomplete-runtime-result' });
    expect(new TaskStore({ rootDir, now: () => 1 }).get(task.id)?.status).toBe('in_progress');
  });

  it('retries an incomplete result once before completing', async () => {
    const rootDir = root();
    const store = new TaskStore({ rootDir, now: () => 1 });
    const task = store.create({ id: 'T-ROLE-3', title: '截断任务' });
    let calls = 0;
    const result = await runTaskWithRole({
      rootDir, taskId: task.id, roleId: 'lead', now: () => 2,
      runtimeFactory: () => ({
        runLeadTurn: async () => {
          calls += 1;
          return calls === 1
            ? { finalResponse: '', finishReason: 'max-tokens', sessionId: 'fake', durationMs: 1, events: 0, notifications: 0, resumed: false, resumeReason: null }
            : { finalResponse: 'OK', finishReason: 'stop', sessionId: 'fake', durationMs: 1, events: 0, notifications: 0, resumed: false, resumeReason: null };
        },
        close: async () => undefined,
      }),
    });
    expect(result).toMatchObject({ ok: true, retried: true });
    expect(calls).toBe(2);
  });
});
