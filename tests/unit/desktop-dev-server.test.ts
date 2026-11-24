import { afterEach, describe, expect, it } from 'vitest';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_DEV_PORT,
  HEALTH_BODY,
  MAX_PORT_ATTEMPTS,
  resolveInsideRoot,
  startDevServer,
  type DesktopState,
  type DevServerHandle,
} from '../../src/daemon/http/server';
import { SNAPSHOT_SCHEMA } from '../../src/contracts/daemon-api';
import type { LeadRuntime, LeadTurnOptions, LeadTurnResult } from '../../src/runtime/session/dsh-runtime';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const rendererDir = path.join(repoRoot, 'src', 'desktop', 'renderer');
const assetsDir = path.join(repoRoot, 'src', 'desktop', 'assets');

const baseState: Omit<DesktopState, 'port'> = {
  appName: 'Chorus',
  appId: 'ai.chorus.desktop',
  version: '0.0.0',
  workspaceId: 'chorus',
  workspaceName: 'Chorus',
  workspaceKind: 'chorus',
  workspaceRoot: repoRoot,
  platform: 'win32',
};
const handles: DevServerHandle[] = [];
const fixtureRoots: string[] = [];
async function start(port = 0): Promise<DevServerHandle> {
  const handle = await startDevServer({ workspaceRoot: baseState.workspaceRoot, rendererDir, assetsDir, state: baseState, port });
  handles.push(handle);
  return handle;
}

/** daemon API 测试用的临时工作区（`.chorus/` fixture 与仓库隔离）。 */
function createFixtureWorkspace(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-api-'));
  fixtureRoots.push(root);
  const chorusDir = path.join(root, '.chorus');
  mkdirSync(path.join(chorusDir, 'tasks'), { recursive: true });
  mkdirSync(path.join(chorusDir, 'metrics'), { recursive: true });
  const members = [
    { id: 'lead', name: 'Lead', role: 'Lead', domain: 'coordination', status: 'active' },
    { id: 'dev-implementer', name: 'dev-implementer', role: 'Implementer', domain: 'core', status: 'active' },
  ];
  writeFileSync(
    path.join(chorusDir, 'workspace.json'),
    JSON.stringify({ schema: 'chorus/workspace/v1', id: 'chorus', name: 'Chorus', root: '.', status: 'active', developmentTeam: members, taskTeams: [], notes: ['fixture'] }, null, 2),
  );
  writeFileSync(
    path.join(chorusDir, 'tasks', 'board.jsonl'),
    `${JSON.stringify({ schema: 'chorus/task-record/v1', seq: 1, ts: 100, type: 'created', task: { id: 'T-0001', title: 'fixture task', writeScopes: ['src'], evidence: [], status: 'ready', revision: 0, attempts: 0, createdAt: 100, readyAt: 100 } })}\n${JSON.stringify({ schema: 'chorus/task-record/v1', seq: 2, ts: 110, type: 'claimed', task: { id: 'T-0001', title: 'fixture task', writeScopes: ['src'], evidence: [], status: 'in_progress', revision: 1, attempts: 1, createdAt: 100, ownerId: 'dev-implementer', claimedAt: 110 } })}\n`,
  );
  writeFileSync(
    path.join(chorusDir, 'metrics', 'events.jsonl'),
    `${JSON.stringify({ ts: 100, kind: 'task.created', task: 'T-0001' })}\n${JSON.stringify({ ts: 110, kind: 'task.claimed', task: 'T-0001' })}\n`,
  );
  return root;
}

async function startWithWorkspace(workspaceRoot: string, leadRuntimeFactory?: () => LeadRuntime): Promise<DevServerHandle> {
  const handle = await startDevServer({ rendererDir, assetsDir, state: baseState, port: 0, workspaceRoot, leadRuntimeFactory });
  handles.push(handle);
  return handle;
}

/** S3-3a 派发 API 测试：带一条 pending 命令的工作区 */
function createDispatchFixture(): string {
  const root = createFixtureWorkspace();
  writeFileSync(
    path.join(root, '.chorus', 'commands.jsonl'),
    `${JSON.stringify({ id: 'C-0001', text: '只回复 CHORUS_LEAD_OK，不要修改任何文件', actor: 'user', status: 'pending', ts: 1000 })}\n`,
  );
  return root;
}

/** 测试用 Lead runtime：不启动真实 dsh，直接返回固定结果。 */
class FakeLeadRuntime implements LeadRuntime {
  calls: string[] = [];
  closed = 0;

  constructor(private readonly outcome: 'success' | 'failure' = 'success', private readonly delayMs = 0) {}

  async runLeadTurn(prompt: string, _options?: LeadTurnOptions): Promise<LeadTurnResult> {
    this.calls.push(prompt);
    if (this.delayMs > 0) await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    if (this.outcome === 'failure') throw new Error('fake runtime failure');
    return { finalResponse: 'CHORUS_LEAD_OK', finishReason: 'completed', sessionId: 'session-fake', durationMs: 5, events: 1, notifications: 2 };
  }

  async close(): Promise<void> {
    this.closed += 1;
  }
}

async function waitForCommandResult(
  url: string,
  commandId: string,
): Promise<{ status?: string; result?: string; error?: { category: string } } | null> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const commands = (await (await fetch(`${url}/api/commands`)).json()) as Array<{ id: string; result: { status?: string } | null }>;
    const record = commands.find((command) => command.id === commandId)?.result ?? null;
    if (record && record.status !== 'running') return record as never;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return null;
}

afterEach(async () => {
  while (handles.length > 0) await handles.pop()?.close();
  for (const root of fixtureRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('desktop dev server', () => {
  it('exposes the documented defaults', () => {
    expect(DEFAULT_DEV_PORT).toBe(5178);
    expect(HEALTH_BODY).toBe('chorus-desktop-ok');
    expect(MAX_PORT_ATTEMPTS).toBeGreaterThan(0);
  });

  it('serves /health, /api/state and the branded landing page', async () => {
    const server = await start();
    const health = await fetch(`${server.url}/health`);
    expect(health.status).toBe(200);
    expect(await health.text()).toBe(HEALTH_BODY);

    const state = (await (await fetch(`${server.url}/api/state`)).json()) as Record<string, unknown>;
    expect(state).toMatchObject({ appName: 'Chorus', appId: 'ai.chorus.desktop', workspaceId: 'chorus', workspaceName: 'Chorus', workspaceKind: 'chorus', port: server.port });

    const html = await (await fetch(`${server.url}/`)).text();
    for (const token of ['Chorus', 'data-testid="activity-workspace"', 'data-testid="activity-architecture"', 'Agent', 'Files', 'data-testid="screen-root"']) {
      expect(html).toContain(token);
    }
    expect(html).not.toMatch(/dsh|deepseek/i);
  });

  it('serves the renderer tokens with the brand palette and the brand assets', async () => {
    const server = await start();
    const css = await fetch(`${server.url}/ui/tokens.css`);
    expect(css.headers.get('content-type')).toContain('text/css');
    const cssText = await css.text();
    for (const color of ['#10201d', '#f6ede1', '#e4572e', '#f2a93b']) {
      expect(cssText.toLowerCase()).toContain(color);
    }

    const mark = await fetch(`${server.url}/assets/chorus-mark-dark-256.png`);
    expect(mark.status).toBe(200);
    expect(mark.headers.get('content-type')).toBe('image/png');
    expect((await mark.arrayBuffer()).byteLength).toBeGreaterThan(1000);

    const icon = await fetch(`${server.url}/assets/chorus-app.ico`);
    expect(icon.status).toBe(200);
    expect(icon.headers.get('content-type')).toBe('image/x-icon');
    expect((await icon.arrayBuffer()).byteLength).toBeGreaterThan(1000);
  });

  it('keeps the renderer branding free of DSH references', () => {
    const files = readdirSync(rendererDir, { recursive: true }).filter((file) => /\.(html|css|js)$/.test(String(file)) && !String(file).replace(/\\/g, '/').startsWith('contracts/'));
    expect(files.length).toBeGreaterThanOrEqual(3);
    for (const file of files) {
      const content = readFileSync(path.join(rendererDir, file), 'utf8');
      expect(content, file).not.toMatch(/dsh|deepseek/i);
    }
  });

  it('rejects path traversal and unknown paths', async () => {
    const server = await start();
    for (const target of ['/assets/%2e%2e/package.json', '/assets/../package.json', '/nope.txt', '/../etc/passwd']) {
      const response = await fetch(`${server.url}${target}`);
      expect(response.status, target).toBe(404);
    }
    const hidden = await fetch(`${server.url}/assets/.hidden`);
    expect(hidden.status).toBe(404);
  });

  it('resolves only paths inside the given root', () => {
    expect(resolveInsideRoot(assetsDir, 'chorus-app.ico')).toBe(path.join(assetsDir, 'chorus-app.ico'));
    expect(resolveInsideRoot(assetsDir, '')).toBeUndefined();
    expect(resolveInsideRoot(assetsDir, '../package.json')).toBeUndefined();
    expect(resolveInsideRoot(assetsDir, '..%2Fpackage.json')).toBeUndefined();
    // 前导 `/` 按 URL 相对路径处理，仍安全地落在 root 内（不构成逃逸）。
    expect(resolveInsideRoot(assetsDir, '/absolute')).toBe(path.join(assetsDir, 'absolute'));
    expect(resolveInsideRoot(assetsDir, '.hidden')).toBeUndefined();
  });

  it('increments the port when the requested port is occupied', async () => {
    const blocker = createServer((_request, response) => response.end('occupied'));
    const blockedPort = await new Promise<number>((resolve) => {
      blocker.listen(0, '127.0.0.1', () => resolve((blocker.address() as AddressInfo).port));
    });
    try {
      const server = await start(blockedPort);
      expect(server.port).toBeGreaterThan(blockedPort);
      expect(server.port).toBeLessThanOrEqual(blockedPort + MAX_PORT_ATTEMPTS);
      expect(server.url).toBe(`http://localhost:${server.port}`);
    } finally {
      await new Promise<void>((resolve) => blocker.close(() => resolve()));
    }
  });
});

describe('daemon API on the dev server', () => {
  it('serves workspace/tasks/team/timeline/commands read APIs (200)', async () => {
    const server = await startWithWorkspace(createFixtureWorkspace());

    const workspace = (await (await fetch(`${server.url}/api/workspace`)).json()) as Record<string, unknown>;
    expect(workspace.schema).toBe(SNAPSHOT_SCHEMA);
    expect(workspace.workspace).toMatchObject({ id: 'chorus', name: 'Chorus', status: 'active' });
    expect(workspace.team).toMatchObject({ taskTeams: [] });
    expect(workspace.counts).toMatchObject({ tasks: 1, events: 2, commands: 0, commandsPending: 0 });
    expect((workspace.team as { developmentTeam: unknown[] }).developmentTeam).toHaveLength(2);

    const tasks = (await (await fetch(`${server.url}/api/tasks`)).json()) as Array<Record<string, unknown>>;
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({ id: 'T-0001', status: 'in_progress', ownerId: 'dev-implementer' });

    const task = (await (await fetch(`${server.url}/api/tasks/T-0001`)).json()) as Record<string, unknown>;
    expect(task).toMatchObject({ id: 'T-0001', ownerId: 'dev-implementer' });

    const team = (await (await fetch(`${server.url}/api/team`)).json()) as { developmentTeam: Array<{ id: string }> };
    expect(team.developmentTeam.map((member) => member.id)).toEqual(['lead', 'dev-implementer']);

    const timeline = (await (await fetch(`${server.url}/api/timeline?limit=1`)).json()) as Array<Record<string, unknown>>;
    expect(timeline).toHaveLength(1);
    expect(timeline[0]).toMatchObject({ ts: 110, kind: 'task.claimed' });

    const commands = await (await fetch(`${server.url}/api/commands`)).json();
    expect(commands).toEqual([]);
  });

  it('returns JSON 404 for unknown tasks/paths and 405 for wrong methods', async () => {
    const server = await startWithWorkspace(createFixtureWorkspace());

    const missingTask = await fetch(`${server.url}/api/tasks/T-9999`);
    expect(missingTask.status).toBe(404);
    expect(await missingTask.json()).toMatchObject({ error: 'task-not-found' });

    const unknown = await fetch(`${server.url}/api/unknown`);
    expect(unknown.status).toBe(404);
    expect(await unknown.json()).toMatchObject({ error: 'not-found' });

    const wrongMethod = await fetch(`${server.url}/api/tasks`, { method: 'PUT' });
    expect(wrongMethod.status).toBe(405);
    expect(await wrongMethod.json()).toMatchObject({ error: 'method-not-allowed' });
  });

  it('rejects invalid timeline limits and command bodies (400)', async () => {
    const server = await startWithWorkspace(createFixtureWorkspace());

    const badLimit = await fetch(`${server.url}/api/timeline?limit=abc`);
    expect(badLimit.status).toBe(400);
    expect(await badLimit.json()).toMatchObject({ error: 'invalid-limit' });

    const invalidJson = await fetch(`${server.url}/api/commands`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{not-json',
    });
    expect(invalidJson.status).toBe(400);
    expect(await invalidJson.json()).toMatchObject({ error: 'invalid-body' });

    const missingText = await fetch(`${server.url}/api/commands`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(missingText.status).toBe(400);
    expect(await missingText.json()).toMatchObject({ error: 'invalid-command' });

    const blankText = await fetch(`${server.url}/api/commands`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: '   ' }),
    });
    expect(blankText.status).toBe(400);
  });

  it('persists POSTed commands with increasing ids (201)', async () => {
    const root = createFixtureWorkspace();
    const server = await startWithWorkspace(root);
    const post = (body: unknown): Promise<Response> => fetch(`${server.url}/api/commands`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

    const first = await post({ text: '  ship S2-1  ' });
    expect(first.status).toBe(201);
    expect(await first.json()).toMatchObject({ id: 'C-0001', text: 'ship S2-1', actor: 'user', status: 'pending' });

    const second = await post({ text: 'next command', actor: 'tester' });
    expect(second.status).toBe(201);
    expect(await second.json()).toMatchObject({ id: 'C-0002', actor: 'tester', status: 'pending' });

    const listed = (await (await fetch(`${server.url}/api/commands`)).json()) as Array<{ id: string }>;
    expect(listed.map((command) => command.id)).toEqual(['C-0001', 'C-0002']);

    const persisted = readFileSync(path.join(root, '.chorus', 'commands.jsonl'), 'utf8').trim().split('\n');
    expect(persisted).toHaveLength(2);
    expect(JSON.parse(persisted[0] ?? '{}')).toMatchObject({ id: 'C-0001', status: 'pending' });

    const workspace = (await (await fetch(`${server.url}/api/workspace`)).json()) as { counts: Record<string, number> };
    expect(workspace.counts).toMatchObject({ commands: 2, commandsPending: 2 });
  });
});

describe('S3-3a command dispatch API', () => {
  it('POST /api/commands/:id/dispatch returns 202 and GET /api/commands merges the completed result', async () => {
    const root = createDispatchFixture();
    const runtime = new FakeLeadRuntime('success');
    const server = await startWithWorkspace(root, () => runtime);
    const commandsBefore = readFileSync(path.join(root, '.chorus', 'commands.jsonl'), 'utf8');

    const before = (await (await fetch(`${server.url}/api/commands`)).json()) as Array<{ id: string; result: unknown }>;
    expect(before).toEqual([expect.objectContaining({ id: 'C-0001', result: null })]);

    const dispatch = await fetch(`${server.url}/api/commands/C-0001/dispatch`, { method: 'POST' });
    expect(dispatch.status).toBe(202);
    expect(await dispatch.json()).toMatchObject({ commandId: 'C-0001', status: 'running' });

    const settled = await waitForCommandResult(server.url, 'C-0001');
    expect(settled).toMatchObject({ status: 'completed', result: 'CHORUS_LEAD_OK', sessionId: 'session-fake' });
    expect(runtime.calls[0]).toMatch(/只读工作区简报[\s\S]*只回复 CHORUS_LEAD_OK，不要修改任何文件/);
    expect(runtime.closed).toBe(1);

    const merged = (await (await fetch(`${server.url}/api/commands`)).json()) as Array<{ id: string; result: { status: string; sessionId: string } | null }>;
    expect(merged[0]?.result).toMatchObject({ status: 'completed', sessionId: 'session-fake' });
    expect(readFileSync(path.join(root, '.chorus', 'commands.jsonl'), 'utf8')).toBe(commandsBefore);
  });

  it('returns 404 for unknown commands and 405 for unsupported methods', async () => {
    const root = createDispatchFixture();
    const runtime = new FakeLeadRuntime('success');
    const server = await startWithWorkspace(root, () => runtime);

    const missing = await fetch(`${server.url}/api/commands/C-9999/dispatch`, { method: 'POST' });
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({ error: 'command-not-found' });

    const wrongMethod = await fetch(`${server.url}/api/commands/C-0001/dispatch`);
    expect(wrongMethod.status).toBe(405);
    expect((await fetch(`${server.url}/api/commands/C-0001`)).status).toBe(404);
  });

  it('returns 409 when the same command is dispatched again (no fake rerun)', async () => {
    const root = createDispatchFixture();
    const runtime = new FakeLeadRuntime('success');
    const server = await startWithWorkspace(root, () => runtime);

    expect((await fetch(`${server.url}/api/commands/C-0001/dispatch`, { method: 'POST' })).status).toBe(202);
    await waitForCommandResult(server.url, 'C-0001');

    const again = await fetch(`${server.url}/api/commands/C-0001/dispatch`, { method: 'POST' });
    expect(again.status).toBe(409);
    expect(await again.json()).toMatchObject({ error: 'already-dispatched', status: 'completed' });
    expect(runtime.calls).toHaveLength(1);
  });

  it('records failed results (and no result text) when the runtime fails', async () => {
    const root = createDispatchFixture();
    const runtime = new FakeLeadRuntime('failure');
    const server = await startWithWorkspace(root, () => runtime);

    expect((await fetch(`${server.url}/api/commands/C-0001/dispatch`, { method: 'POST' })).status).toBe(202);
    const settled = await waitForCommandResult(server.url, 'C-0001');
    expect(settled).toMatchObject({ status: 'failed' });
    expect((settled as { result?: string }).result).toBeUndefined();
  });

  it('allows retrying a failed command via POST dispatch (new attempt, history kept)', async () => {
    const root = createDispatchFixture();
    const runtimes = [new FakeLeadRuntime('failure'), new FakeLeadRuntime('success')];
    let index = 0;
    const server = await startWithWorkspace(root, () => runtimes[Math.min(index++, runtimes.length - 1)] as FakeLeadRuntime);
    expect((await fetch(`${server.url}/api/commands/C-0001/dispatch`, { method: 'POST' })).status).toBe(202);
    const failed = await waitForCommandResult(server.url, 'C-0001');
    expect(failed).toMatchObject({ status: 'failed', attempt: 1 });
    const retry = await fetch(`${server.url}/api/commands/C-0001/dispatch`, { method: 'POST' });
    expect(retry.status).toBe(202);
    expect(await retry.json()).toMatchObject({ commandId: 'C-0001', status: 'running' });
    const completed = await waitForCommandResult(server.url, 'C-0001');
    expect(completed).toMatchObject({ status: 'completed', result: 'CHORUS_LEAD_OK', attempt: 2 });
    const lines = readFileSync(path.join(root, '.chorus', 'command-results.jsonl'), 'utf8').trim().split('\n');
    expect(lines).toHaveLength(4);
    expect(lines.map((line) => JSON.parse(line))).toMatchObject([
      { commandId: 'C-0001', status: 'running', attempt: 1 },
      { commandId: 'C-0001', status: 'failed', attempt: 1 },
      { commandId: 'C-0001', status: 'running', attempt: 2 },
      { commandId: 'C-0001', status: 'completed', attempt: 2 },
    ]);
  });
});
