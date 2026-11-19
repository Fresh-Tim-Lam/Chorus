import { afterEach, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:http';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createDaemonApi } from '../../src/daemon/http/api';
import { beginDraining, endDraining } from '../../src/daemon/lifecycle/drain-state';
import type { LeadRuntime, LeadTurnResult } from '../../src/runtime/session/dsh-runtime';

const roots: string[] = [];
const servers: Server[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-runtime-msg-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus', 'runtime'), { recursive: true });
  mkdirSync(path.join(root, '.chorus', 'tasks'), { recursive: true });
  mkdirSync(path.join(root, '.chorus', 'metrics'), { recursive: true });
  return root;
}

function turn(finalResponse: string): LeadTurnResult {
  return {
    finalResponse,
    finishReason: 'completed',
    sessionId: 'session-fake',
    durationMs: 1,
    events: 0,
    notifications: 0,
    resumed: false,
    resumeReason: null,
  };
}

class ScriptedRuntime implements LeadRuntime {
  calls: string[] = [];
  closed = 0;

  constructor(private readonly responses: LeadTurnResult[]) {}

  async runLeadTurn(prompt: string): Promise<LeadTurnResult> {
    this.calls.push(prompt);
    const response = this.responses.shift();
    if (!response) throw new Error('unscripted runtime call');
    return response;
  }

  async close(): Promise<void> {
    this.closed += 1;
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

async function waitForResult(baseUrl: string, commandId: string, timeoutMs = 5000): Promise<Record<string, unknown> | null> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() <= deadline) {
    const { body } = await getJson(`${baseUrl}/api/commands`);
    const commands = body as Array<Record<string, unknown>>;
    const command = commands.find((item) => item.id === commandId);
    const result = command?.result as Record<string, unknown> | null | undefined;
    if (result && result.status !== 'running') return result;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return null;
}

afterEach(async () => {
  endDraining();
  for (const server of servers.splice(0)) await new Promise<void>((resolve) => server.close(() => resolve()));
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('POST /api/runtime/messages', () => {
  it('appends a command, auto-dispatches the slice, and exposes the completed result', async () => {
    const root = newRoot();
    let sliceCalls = 0;
    const baseUrl = await startApi({
      rootDir: root,
      sliceRuntimeFactory: () => ({
        fastRuntimeFactory: () => {
          sliceCalls += 1;
          return new ScriptedRuntime([turn(JSON.stringify({ route: 'answer', task: '', reply: '你好，我是 Chorus 快 leader。' }))]);
        },
        workerRuntimeFactory: () => new ScriptedRuntime([]),
      }),
      leadRuntimeFactory: () => new ScriptedRuntime([turn('OLD_PATH')]),
    });
    const dispatched = await postJson(`${baseUrl}/api/runtime/messages`, { text: '你好' });
    expect(dispatched.status).toBe(202);
    expect(dispatched.body).toMatchObject({ commandId: 'C-0001', status: 'running' });
    const result = await waitForResult(baseUrl, 'C-0001');
    expect(result).toMatchObject({ status: 'completed', result: '你好，我是 Chorus 快 leader。', route: 'answer' });
    expect(sliceCalls).toBe(1);
    const commands = (await getJson(`${baseUrl}/api/commands`)).body as Array<Record<string, unknown>>;
    expect(commands).toHaveLength(1);
    expect((commands[0]?.result as Record<string, unknown>).status).toBe('completed');
  });

  it('rejects invalid bodies with 400', async () => {
    const root = newRoot();
    const baseUrl = await startApi({ rootDir: root, sliceRuntimeFactory: () => ({ fastRuntimeFactory: () => new ScriptedRuntime([]) }) });
    expect((await postJson(`${baseUrl}/api/runtime/messages`, {})).status).toBe(400);
    expect((await postJson(`${baseUrl}/api/runtime/messages`, { text: '' })).status).toBe(400);
    expect((await postJson(`${baseUrl}/api/runtime/messages`, { text: 123 })).status).toBe(400);
    const malformed = await fetch(`${baseUrl}/api/runtime/messages`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'not-json' });
    expect(malformed.status).toBe(400);
    expect((await getJson(`${baseUrl}/api/runtime/messages`)).status).toBe(405);
    expect((await getJson(`${baseUrl}/api/commands`)).body).toEqual([]);
  });

  it('returns 503 while draining and works again after draining ends', async () => {
    const root = newRoot();
    const baseUrl = await startApi({ rootDir: root, sliceRuntimeFactory: () => ({ fastRuntimeFactory: () => new ScriptedRuntime([turn('{"route":"answer","task":"","reply":"ok"}')]) }) });
    beginDraining('runtime-messages-test');
    const blocked = await postJson(`${baseUrl}/api/runtime/messages`, { text: 'draining' });
    expect(blocked.status).toBe(503);
    expect(blocked.body).toMatchObject({ error: 'daemon-draining' });
    endDraining();
    const allowed = await postJson(`${baseUrl}/api/runtime/messages`, { text: 'recovered' });
    expect(allowed.status).toBe(202);
  });

  it('keeps the legacy POST /api/commands + manual dispatch on the old single-Lead path', async () => {
    const root = newRoot();
    let sliceCalls = 0;
    const oldLead = new ScriptedRuntime([turn('OLD_PATH_OK')]);
    const baseUrl = await startApi({
      rootDir: root,
      leadRuntimeFactory: () => oldLead,
      sliceRuntimeFactory: () => ({
        fastRuntimeFactory: () => {
          sliceCalls += 1;
          return new ScriptedRuntime([]);
        },
      }),
    });
    const created = await postJson(`${baseUrl}/api/commands`, { text: '旧路径命令' });
    expect(created.status).toBe(201);
    const commandId = (created.body as Record<string, unknown>).id as string;
    const dispatched = await postJson(`${baseUrl}/api/commands/${commandId}/dispatch`, {});
    expect(dispatched.status).toBe(202);
    const result = await waitForResult(baseUrl, commandId);
    expect(result).toMatchObject({ status: 'completed', result: 'OLD_PATH_OK' });
    expect(result?.route).toBeUndefined();
    expect(oldLead.calls[0]).toContain('旧路径命令');
    expect(sliceCalls).toBe(0);
    const legacyCommands = (await getJson(`${baseUrl}/api/commands`)).body as Array<Record<string, unknown>>;
    expect(legacyCommands[0]).toMatchObject({ channel: 'legacy' });
  });

  it('runs three messages end-to-end and persists commands/results across a daemon-like API restart', async () => {
    const root = newRoot();
    const fastDecisions = [
      JSON.stringify({ route: 'answer', task: '', reply: '你好，我是 Chorus。' }),
      JSON.stringify({ route: 'delegate', task: '计算 6*7', reply: '收到，我让 worker 算一下。' }),
      JSON.stringify({ route: 'answer', task: '', reply: '不客气。' }),
    ];
    const baseUrl = await startApi({
      rootDir: root,
      sliceRuntimeFactory: () => ({
        fastRuntimeFactory: () => new ScriptedRuntime([turn(fastDecisions.shift() ?? '')]),
        workerRuntimeFactory: () => new ScriptedRuntime([turn('42')]),
      }),
      leadRuntimeFactory: () => new ScriptedRuntime([turn('LEGACY_AFTER_RESTART')]),
    });
    const replies = [];
    for (const text of ['你好', '6*7 等于多少？', '谢谢']) {
      const dispatched = await postJson(`${baseUrl}/api/runtime/messages`, { text });
      expect(dispatched.status).toBe(202);
      const commandId = (dispatched.body as Record<string, unknown>).commandId as string;
      replies.push({ commandId, result: await waitForResult(baseUrl, commandId) });
    }
    expect(replies[0]?.result).toMatchObject({ status: 'completed', route: 'answer', result: '你好，我是 Chorus。' });
    expect(replies[1]?.result).toMatchObject({ status: 'completed', route: 'delegate' });
    expect(String(replies[1]?.result?.result)).toContain('执行结果：');
    expect(String(replies[1]?.result?.result)).toContain('42');
    expect(replies[2]?.result).toMatchObject({ status: 'completed', route: 'answer', result: '不客气。' });

    // 模拟 daemon 重启：新 API 实例只从磁盘读 commands/results；pending 任务不丢、可继续手工派发。
    const pending = await postJson(`${baseUrl}/api/commands`, { text: '重启后仍需存在的任务' });
    expect(pending.status).toBe(201);
    const pendingId = (pending.body as Record<string, unknown>).id as string;
    const restartedUrl = await startApi({ rootDir: root, leadRuntimeFactory: () => new ScriptedRuntime([turn('LEGACY_AFTER_RESTART')]) });
    const visible = (await getJson(`${restartedUrl}/api/commands`)).body as Array<Record<string, unknown>>;
    expect(visible).toHaveLength(4);
    expect(visible.find((item) => item.id === pendingId)?.result).toBeNull();
    expect(visible.find((item) => item.id === replies[0]?.commandId)?.result).toMatchObject({ status: 'completed' });
    const dispatchedPending = await postJson(`${restartedUrl}/api/commands/${pendingId}/dispatch`, {});
    expect(dispatchedPending.status).toBe(202);
    const pendingResult = await waitForResult(restartedUrl, pendingId);
    expect(pendingResult).toMatchObject({ status: 'completed', result: 'LEGACY_AFTER_RESTART' });
  });
});
