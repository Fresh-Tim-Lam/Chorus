import { afterEach, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:http';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createDaemonApi } from '../../src/daemon/http/api';
import { CommandStore } from '../../src/runtime/dispatch/command-store';
import { CommandResultStore } from '../../src/runtime/dispatch/command-results';
import { beginDraining, endDraining } from '../../src/daemon/lifecycle/drain-state';
import type { LeadRuntime, LeadTurnResult } from '../../src/runtime/session/dsh-runtime';

const roots: string[] = [];
const servers: Server[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-queue-api-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus', 'runtime'), { recursive: true });
  mkdirSync(path.join(root, '.chorus', 'tasks'), { recursive: true });
  mkdirSync(path.join(root, '.chorus', 'metrics'), { recursive: true });
  return root;
}

function turn(finalResponse: string): LeadTurnResult {
  return { finalResponse, finishReason: 'completed', sessionId: 'session-controllable', durationMs: 1, events: 0, notifications: 0, resumed: false, resumeReason: null };
}

/** 受控快 leader：测试手动 resolve，模拟长任务以观察 queued/串行。 */
class ControlledRuntime implements LeadRuntime {
  private resolveTurn: ((value: LeadTurnResult) => void) | null = null;
  readonly prompts: string[] = [];
  closed = 0;
  started: Promise<void>;
  private markStarted!: () => void;

  constructor() {
    this.started = new Promise<void>((resolve) => {
      this.markStarted = resolve;
    });
  }

  runLeadTurn(prompt: string): Promise<LeadTurnResult> {
    this.prompts.push(prompt);
    this.markStarted();
    return new Promise((resolve) => {
      this.resolveTurn = resolve;
    });
  }

  respond(reply: string): void {
    const resolve = this.resolveTurn;
    if (!resolve) throw new Error('runtime not running');
    this.resolveTurn = null;
    resolve(turn(reply));
  }

  async close(): Promise<void> {
    this.closed += 1;
  }
}

class LeadSpy implements LeadRuntime {
  calls = 0;

  async runLeadTurn(): Promise<LeadTurnResult> {
    this.calls += 1;
    return turn('LEGACY');
  }

  async close(): Promise<void> {
    /* noop */
  }
}

async function startApi(options: Parameters<typeof createDaemonApi>[0]): Promise<string> {
  const api = createDaemonApi(options);
  const server = createServer((request, response) => {
    void api.handle(request, response);
  });
  servers.push(server);
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;
  return `http://127.0.0.1:${port}`;
}

async function getJson(url: string): Promise<{ status: number; body: unknown }> {
  const response = await fetch(url);
  return { status: response.status, body: await response.json() };
}

async function postJson(url: string, body: unknown): Promise<{ status: number; body: unknown }> {
  const response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
}

async function waitFor<T>(check: () => T | null | undefined | false, timeoutMs = 4000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() <= deadline) {
    const value = check();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('waitFor timeout');
}

async function waitForAsync<T>(check: () => Promise<T | null | undefined | false>, timeoutMs = 4000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() <= deadline) {
    const value = await check();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error('waitForAsync timeout');
}

async function findCommand(baseUrl: string, commandId: string): Promise<Record<string, unknown> | undefined> {
  const { body } = await getJson(`${baseUrl}/api/commands`);
  return (body as Array<Record<string, unknown>>).find((item) => item.id === commandId);
}

afterEach(async () => {
  endDraining();
  for (const server of servers.splice(0)) await new Promise<void>((resolve) => server.close(() => resolve()));
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('runtime queue API', () => {
  it('returns 202 queued (not 409) when busy, serializes, and pumps after completion', async () => {
    const root = newRoot();
    const runtimes: ControlledRuntime[] = [];
    const baseUrl = await startApi({
      rootDir: root,
      sliceRuntimeFactory: () => ({
        fastRuntimeFactory: () => {
          const runtime = new ControlledRuntime();
          runtimes.push(runtime);
          return runtime;
        },
      }),
    });
    const first = await postJson(`${baseUrl}/api/runtime/messages`, { text: '第一条' });
    expect(first.status).toBe(202);
    expect(first.body).toMatchObject({ commandId: 'C-0001', status: 'running', queued: false, depth: 0 });
    const second = await postJson(`${baseUrl}/api/runtime/messages`, { text: '第二条' });
    expect(second.status).toBe(202);
    expect(second.body).toMatchObject({ commandId: 'C-0002', status: 'queued', queued: true, depth: 1 });
    const queueDuring = await getJson(`${baseUrl}/api/runtime/queue`);
    expect(queueDuring.status).toBe(200);
    expect(queueDuring.body).toMatchObject({ channel: 'runtime', depth: 1, running: 'C-0001', queued: ['C-0002'] });

    await waitFor(() => runtimes[0]?.prompts.length === 1);
    runtimes[0]?.respond('{"route":"answer","task":"","reply":"第一条结果"}');
    await waitFor(() => runtimes[1]?.prompts.length === 1);
    expect(runtimes[1]?.prompts.length).toBe(1);
    runtimes[1]?.respond('{"route":"answer","task":"","reply":"第二条结果"}');
    const firstCommand = await waitForAsync(async () => {
      const command = await findCommand(baseUrl, 'C-0001');
      return command?.result && (command.result as Record<string, unknown>).status === 'completed' ? command : null;
    });
    const secondCommand = await waitForAsync(async () => {
      const command = await findCommand(baseUrl, 'C-0002');
      return command?.result && (command.result as Record<string, unknown>).status === 'completed' ? command : null;
    });
    expect(firstCommand.channel).toBe('runtime');
    expect(secondCommand.channel).toBe('runtime');
    expect((firstCommand.result as Record<string, unknown>).result).toBe('第一条结果');
    expect((secondCommand.result as Record<string, unknown>).result).toBe('第二条结果');
    const queueAfter = await getJson(`${baseUrl}/api/runtime/queue`);
    expect(queueAfter.body).toMatchObject({ depth: 0, running: null, queued: [], total: 0 });
    expect(runtimes[0]?.closed).toBe(1);
    expect(runtimes[1]?.closed).toBe(1);
  });

  it('recovers pending runtime commands on API restart, but never auto-runs legacy or interrupted ones', async () => {
    const root = newRoot();
    const store = new CommandStore({ rootDir: root });
    const results = new CommandResultStore({ rootDir: root });
    const pendingRuntime = store.appendCommand('重启后继续跑', 'user', { channel: 'runtime' });
    const legacyPending = store.appendCommand('legacy 不自动跑', 'user');
    const interrupted = store.appendCommand('已中断不重跑', 'user', { channel: 'runtime' });
    const interruptedStart = results.start(interrupted.id);
    expect(interruptedStart.started).toBe(true);
    results.fail(interrupted.id, { error: { category: 'interrupted', name: 'DaemonRestartError', message: 'daemon restarted' }, durationMs: 1 });
    const runtimes: ControlledRuntime[] = [];
    const leadSpy = new LeadSpy();
    const baseUrl = await startApi({
      rootDir: root,
      leadRuntimeFactory: () => leadSpy,
      sliceRuntimeFactory: () => ({
        fastRuntimeFactory: () => {
          const runtime = new ControlledRuntime();
          runtimes.push(runtime);
          return runtime;
        },
      }),
    });
    const started = await waitFor(() => runtimes[0]);
    await started.started;
    started.respond('{"route":"answer","task":"","reply":"恢复完成"}');
    const pendingCommand = await waitForAsync(async () => {
      const command = await findCommand(baseUrl, pendingRuntime.id);
      return command?.result && (command.result as Record<string, unknown>).status === 'completed' ? command : null;
    });
    expect((pendingCommand.result as Record<string, unknown>).result).toBe('恢复完成');
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(runtimes).toHaveLength(1);
    expect(leadSpy.calls).toBe(0);
    expect((await findCommand(baseUrl, legacyPending.id))?.result).toBeNull();
    expect((await findCommand(baseUrl, interrupted.id))?.result).toMatchObject({ status: 'failed' });
    expect((await getJson(`${baseUrl}/api/runtime/queue`)).body).toMatchObject({ depth: 0, running: null });
  });

  it('returns 503 while draining and 400 for invalid queue requests', async () => {
    const root = newRoot();
    const baseUrl = await startApi({ rootDir: root });
    beginDraining('queue-api-test');
    expect((await postJson(`${baseUrl}/api/runtime/messages`, { text: 'draining' })).status).toBe(503);
    endDraining();
    expect((await postJson(`${baseUrl}/api/runtime/messages`, { text: '' })).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/runtime/queue`, { method: 'POST' })).status).toBe(405);
  });
});
