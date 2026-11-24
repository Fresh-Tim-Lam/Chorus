import { createServer } from 'node:http';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createDaemonApi } from '../../src/daemon/http/api.js';
import { TaskStore } from '../../src/tasks/task-store.js';
import type { LeadRuntime } from '../../src/runtime/session/dsh-runtime.js';
import type { SliceRuntimeFactories } from '../../src/runtime/slice/runtime-slice.js';

const servers: ReturnType<typeof createServer>[] = [];
const dirs: string[] = [];
const root = (): string => { const dir = mkdtempSync(path.join(os.tmpdir(), 'task-exec-api-')); dirs.push(dir); return dir; };
afterEach(async () => { while (servers.length) await new Promise<void>((resolve) => servers.pop()!.close(() => resolve())); while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }); });
function seed(rootDir: string): void {
  const frozen = path.join(rootDir, 'docs', 'migration', 'dsh-transition-2026-11-18');
  mkdirSync(frozen, { recursive: true });
  for (const name of ['roster.json', 'manifest.json']) copyFileSync(path.join(process.cwd(), 'docs', 'migration', 'dsh-transition-2026-11-18', name), path.join(frozen, name));
}
const fakeRuntime = (): LeadRuntime => ({
  runLeadTurn: async () => ({ finalResponse: 'OK', finishReason: 'stop', sessionId: 'fake', durationMs: 1, events: 0, notifications: 0, resumed: false, resumeReason: null }),
  close: async () => undefined,
});
async function start(rootDir: string): Promise<string> {
  const api = createDaemonApi({ rootDir, sliceRuntimeFactory: () => ({ roleRuntimeFactory: fakeRuntime }) as SliceRuntimeFactories });
  const server = createServer((req, res) => { void api.handle(req, res); });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  return `http://127.0.0.1:${(server.address() as { port: number }).port}`;
}
const post = (url: string, body: unknown) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

describe('D-160 task execution HTTP entry', () => {
  it('lists roles and runs an explicit role task', async () => {
    const rootDir = root(); seed(rootDir);
    new TaskStore({ rootDir, now: () => 1 }).create({ id: 'T-HTTP-1', title: '执行任务' });
    const base = await start(rootDir);
    const roles = await (await fetch(`${base}/api/roles`)).json();
    expect(roles).toHaveLength(6);
    const response = await post(`${base}/api/tasks/T-HTTP-1/run`, { roleId: 'lead' });
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body).toMatchObject({ ok: true, task: { id: 'T-HTTP-1', status: 'completed', ownerId: 'lead' } });
  });

  it('schedules ready tasks through the shared scheduler', async () => {
    const rootDir = root(); seed(rootDir);
    new TaskStore({ rootDir, now: () => 1 }).create({ id: 'T-HTTP-2', title: '调度任务', writeScopes: ['src/'] });
    const base = await start(rootDir);
    const response = await post(`${base}/api/tasks/schedule`, { limit: 1 });
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.results[0]).toMatchObject({ ok: true, roleId: 'dev-implementer' });
  });

  it('rejects concurrency above the bounded maximum', async () => {
    const rootDir = root(); seed(rootDir);
    const base = await start(rootDir);
    const response = await post(`${base}/api/tasks/schedule`, { concurrency: 5 });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: 'invalid-concurrency' });
  });
});
