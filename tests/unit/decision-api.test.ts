import { afterEach, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:http';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createDaemonApi } from '../../src/daemon/http/api';
import { beginDraining, endDraining } from '../../src/daemon/lifecycle/drain-state';

const roots: string[] = [];
const servers: Server[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-decision-api-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  return root;
}

async function startApi(root: string): Promise<{ baseUrl: string; server: Server }> {
  const api = createDaemonApi({ rootDir: root });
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
  return { baseUrl: `http://127.0.0.1:${port}`, server };
}

async function closeServer(server: Server): Promise<void> {
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

async function request(baseUrl: string, method: string, path: string, body?: unknown): Promise<{ status: number; body: unknown }> {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  });
  return { status: response.status, body: await response.json() };
}

function decisionBody(key: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return { idempotencyKey: key, title: '是否发布 v1', summary: '需要用户决定是否发布', kind: 'approve', blocking: true, ...extra };
}

afterEach(async () => {
  endDraining();
  for (const server of servers.splice(0)) await closeServer(server);
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('decision API', () => {
  it('creates idempotently, lists/gets pending decisions', async () => {
    const root = newRoot();
    const { baseUrl } = await startApi(root);
    const created = await request(baseUrl, 'POST', '/api/decisions', decisionBody('api-1'));
    expect(created.status).toBe(201);
    const decision = (created.body as { decision: Record<string, unknown> }).decision;
    expect(decision).toMatchObject({ id: 'D-0001', status: 'pending', revision: 1, blocking: true });
    const replay = await request(baseUrl, 'POST', '/api/decisions', decisionBody('api-1', { title: '重复' }));
    expect(replay.status).toBe(200);
    expect((replay.body as { idempotent: boolean }).idempotent).toBe(true);
    expect((replay.body as { decision: Record<string, unknown> }).decision.id).toBe(decision.id);
    const list = await request(baseUrl, 'GET', '/api/decisions?status=pending');
    expect(list.status).toBe(200);
    expect(list.body).toMatchObject({ pending: 1 });
    expect((list.body as { decisions: unknown[] }).decisions).toHaveLength(1);
    const get = await request(baseUrl, 'GET', `/api/decisions/${decision.id as string}`);
    expect(get.status).toBe(200);
    expect(get.body).toMatchObject({ id: decision.id, status: 'pending' });
  });

  it('validates structured payloads and sensitive content', async () => {
    const root = newRoot();
    const { baseUrl } = await startApi(root);
    for (const body of [
      decisionBody('invalid-1', { blocking: undefined }),
      decisionBody('invalid-2', { kind: 'choose' }),
      decisionBody('invalid-3', { kind: 'choose', options: [{ id: 'a', label: 'A' }, { id: 'a', label: 'B' }] }),
      decisionBody('invalid-4', { summary: 'sk-abcdefgh12345678' }),
    ]) {
      expect((await request(baseUrl, 'POST', '/api/decisions', body)).status).toBe(400);
    }
    expect((await request(baseUrl, 'GET', '/api/decisions?status=nope')).status).toBe(400);
    expect((await request(baseUrl, 'GET', '/api/decisions/D-9999')).status).toBe(404);
  });

  it('prevents agents from resolving, allows user resolve and persists history', async () => {
    const root = newRoot();
    const { baseUrl } = await startApi(root);
    const created = await request(baseUrl, 'POST', '/api/decisions', decisionBody('resolve-1'));
    const id = (created.body as { decision: { id: string } }).decision.id;
    expect((await request(baseUrl, 'POST', `/api/decisions/${id}/resolve`, { action: 'approve' })).status).toBe(403);
    expect((await request(baseUrl, 'POST', `/api/decisions/${id}/resolve`, { action: 'approve', actor: 'agent' })).status).toBe(403);
    expect((await request(baseUrl, 'GET', `/api/decisions/${id}`)).body).toMatchObject({ status: 'pending' });
    const resolved = await request(baseUrl, 'POST', `/api/decisions/${id}/resolve`, { action: 'approve', note: '同意', actor: 'user' });
    expect(resolved.status).toBe(200);
    expect(resolved.body).toMatchObject({ decision: { status: 'resolved', revision: 2, resolution: { action: 'approve', actor: 'user', note: '同意' } } });
    expect((await request(baseUrl, 'POST', `/api/decisions/${id}/resolve`, { action: 'reject', actor: 'user' })).status).toBe(409);
    const history = await request(baseUrl, 'GET', '/api/decisions?status=resolved');
    expect((history.body as { decisions: unknown[] }).decisions).toHaveLength(1);
  });

  it('supports choose action and user request_changes', async () => {
    const root = newRoot();
    const { baseUrl } = await startApi(root);
    const choose = await request(baseUrl, 'POST', '/api/decisions', decisionBody('choose-1', { kind: 'choose', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] }));
    const chooseId = (choose.body as { decision: { id: string } }).decision.id;
    expect((await request(baseUrl, 'POST', `/api/decisions/${chooseId}/resolve`, { action: 'choose', optionId: 'missing', actor: 'user' })).status).toBe(400);
    expect((await request(baseUrl, 'POST', `/api/decisions/${chooseId}/resolve`, { action: 'choose', optionId: 'b', actor: 'user' })).status).toBe(200);
    const changes = await request(baseUrl, 'POST', '/api/decisions', decisionBody('changes-1'));
    const changesId = (changes.body as { decision: { id: string } }).decision.id;
    expect((await request(baseUrl, 'POST', `/api/decisions/${changesId}/resolve`, { action: 'request_changes', actor: 'user' })).status).toBe(400);
    const requested = await request(baseUrl, 'POST', `/api/decisions/${changesId}/resolve`, { action: 'request_changes', note: '请补证据', actor: 'user' });
    expect(requested.status).toBe(200);
    expect(requested.body).toMatchObject({ decision: { resolution: { action: 'request_changes', note: '请补证据' } } });
  });

  it('waits for user resolution and times out without pretending approval', async () => {
    const root = newRoot();
    const { baseUrl } = await startApi(root);
    const first = await request(baseUrl, 'POST', '/api/decisions', decisionBody('wait-1'));
    const firstId = (first.body as { decision: { id: string } }).decision.id;
    const timed = await request(baseUrl, 'GET', `/api/decisions/${firstId}/wait?timeoutMs=200`);
    expect(timed.status).toBe(200);
    expect(timed.body).toMatchObject({ timedOut: true, decision: { status: 'pending' } });
    const second = await request(baseUrl, 'POST', '/api/decisions', decisionBody('wait-2'));
    const secondId = (second.body as { decision: { id: string } }).decision.id;
    const waiting = request(baseUrl, 'GET', `/api/decisions/${secondId}/wait?timeoutMs=5000`);
    await new Promise((resolve) => setTimeout(resolve, 120));
    await request(baseUrl, 'POST', `/api/decisions/${secondId}/resolve`, { action: 'reject', note: '暂不发布', actor: 'user' });
    const waited = await waiting;
    expect(waited.status).toBe(200);
    expect(waited.body).toMatchObject({ timedOut: false, decision: { status: 'resolved', resolution: { action: 'reject' } } });
  });

  it('cancels, expires, and survives API restart', async () => {
    const root = newRoot();
    const first = await startApi(root);
    const cancelled = await request(first.baseUrl, 'POST', '/api/decisions', decisionBody('cancel-1'));
    const cancelledId = (cancelled.body as { decision: { id: string } }).decision.id;
    expect((await request(first.baseUrl, 'POST', `/api/decisions/${cancelledId}/cancel`, { reason: '撤回', actor: 'agent' })).status).toBe(200);
    expect((await request(first.baseUrl, 'POST', `/api/decisions/${cancelledId}/resolve`, { action: 'approve', actor: 'user' })).status).toBe(409);

    const expiring = await request(first.baseUrl, 'POST', '/api/decisions', decisionBody('expire-1', { expiresAt: Date.now() + 80 }));
    const expiringId = (expiring.body as { decision: { id: string } }).decision.id;
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect((await request(first.baseUrl, 'GET', `/api/decisions/${expiringId}`)).body).toMatchObject({ status: 'expired' });
    expect((await request(first.baseUrl, 'POST', `/api/decisions/${expiringId}/resolve`, { action: 'approve', actor: 'user' })).status).toBe(410);

    const pending = await request(first.baseUrl, 'POST', '/api/decisions', decisionBody('restart-1'));
    const pendingId = (pending.body as { decision: { id: string } }).decision.id;
    await closeServer(first.server);
    servers.splice(servers.indexOf(first.server), 1);
    const restarted = await startApi(root);
    expect((await request(restarted.baseUrl, 'GET', '/api/decisions?status=pending')).body).toMatchObject({ pending: 1 });
    expect((await request(restarted.baseUrl, 'POST', `/api/decisions/${pendingId}/resolve`, { action: 'approve', actor: 'user' })).status).toBe(200);
  });

  it('rejects writes while draining', async () => {
    const root = newRoot();
    const { baseUrl } = await startApi(root);
    const created = await request(baseUrl, 'POST', '/api/decisions', decisionBody('drain-1'));
    const id = (created.body as { decision: { id: string } }).decision.id;
    beginDraining('test');
    expect((await request(baseUrl, 'POST', '/api/decisions', decisionBody('drain-2'))).status).toBe(503);
    expect((await request(baseUrl, 'POST', `/api/decisions/${id}/resolve`, { action: 'approve', actor: 'user' })).status).toBe(503);
  });
});
