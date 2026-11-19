import { afterEach, describe, expect, it } from 'vitest';
import { appendFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createDaemonApi } from '../../src/daemon/http/api';
import { DevAnnotationStore } from '../../src/daemon/annotations/dev-annotation-store';

const roots: string[] = [];
const servers: Server[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(os.tmpdir(), 'chorus-annotations-'));
  roots.push(root);
  return root;
}

async function startApi(root: string): Promise<string> {
  const api = createDaemonApi({ rootDir: root, now: () => 1_700_000_000_000 });
  const server = createServer((request, response) => { void api.handle(request, response); });
  servers.push(server);
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;
  return `http://127.0.0.1:${port}`;
}

async function request(base: string, method: string, pathname: string, body?: unknown): Promise<{ status: number; body: unknown }> {
  const response = await fetch(`${base}${pathname}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve) => server.close(() => resolve()))));
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('dev annotation store', () => {
  it('appends creates/updates, folds last revision, and tolerates bad lines', () => {
    const root = newRoot();
    const store = new DevAnnotationStore({ rootDir: root, now: () => 1000, idFactory: () => 'ann-test-1' });
    const created = store.create({ selector: 'button.primary', tag: 'button', note: 'fix spacing', text: 'Save', route: '#/workspace/files', rect: { left: 1, top: 2, width: 3, height: 4 } });
    expect(created).toMatchObject({ schema: 'chorus/dev-annotation/v1', id: 'ann-test-1', revision: 1, status: 'open', note: 'fix spacing' });
    const updated = store.update(created.id, { note: 'resolved note', status: 'resolved' });
    expect(updated.revision).toBe(2);
    expect(updated.status).toBe('resolved');
    expect(store.list()).toHaveLength(1);
    expect(store.list()[0]?.note).toBe('resolved note');
    const file = path.join(root, '.chorus', 'dev-annotations.jsonl');
    expect(existsSync(file)).toBe(true);
    appendFileSync(file, '{bad json}\n');
    const read = store.read();
    expect(read.skippedLines).toBeGreaterThanOrEqual(1);
    expect(read.annotations).toHaveLength(1);
  });

  it('rejects invalid input, missing ids and revision conflicts', () => {
    const root = newRoot();
    const store = new DevAnnotationStore({ rootDir: root, now: () => 2000, idFactory: () => 'ann-test-2' });
    expect(() => store.create({ selector: '' })).toThrow(/selector/);
    expect(() => store.create({ selector: 'a', rect: { left: 'x' } })).toThrow(/rect.left/);
    expect(() => store.update('ann-missing', { note: 'x' })).toThrow(/not found/i);
    const record = store.create({ selector: 'a' });
    expect(() => store.update(record.id, { note: 'x', expectedRevision: 99 })).toThrow(/conflict/i);
    expect(() => store.update(record.id, {})).toThrow(/patch/);
  });
});

describe('dev annotation API', () => {
  it('creates, lists, patches resolve and survives malformed history', async () => {
    const root = newRoot();
    const base = await startApi(root);
    const created = await request(base, 'POST', '/api/dev/annotations', { selector: 'button.primary', tag: 'button', note: '对齐问题', testid: 'submit', route: '#/workspace/files', rect: { left: 10, top: 20, width: 80, height: 24 } });
    expect(created.status).toBe(201);
    const record = created.body as Record<string, unknown>;
    expect(record).toMatchObject({ schema: 'chorus/dev-annotation/v1', selector: 'button.primary', status: 'open', revision: 1 });
    const id = String(record.id);
    const listed = await request(base, 'GET', '/api/dev/annotations');
    expect(listed.status).toBe(200);
    expect((listed.body as { annotations: unknown[] }).annotations).toHaveLength(1);
    const patched = await request(base, 'PATCH', `/api/dev/annotations/${encodeURIComponent(id)}`, { note: '已解决', status: 'resolved' });
    expect(patched.status).toBe(200);
    expect(patched.body).toMatchObject({ id, note: '已解决', status: 'resolved', revision: 2 });
    const conflict = await request(base, 'PATCH', `/api/dev/annotations/${encodeURIComponent(id)}`, { note: 'x', expectedRevision: 1 });
    expect(conflict.status).toBe(409);
    const deleted = await request(base, 'PATCH', `/api/dev/annotations/${encodeURIComponent(id)}`, { status: 'deleted' });
    expect(deleted.status).toBe(200);
    expect(deleted.body).toMatchObject({ id, status: 'deleted', revision: 3 });
    const afterDelete = await request(base, 'GET', '/api/dev/annotations');
    expect((afterDelete.body as { annotations: unknown[] }).annotations).toHaveLength(0);
    const missing = await request(base, 'PATCH', '/api/dev/annotations/ann-missing', { note: 'x' });
    expect(missing.status).toBe(404);
    const invalid = await request(base, 'POST', '/api/dev/annotations', { selector: '' });
    expect(invalid.status).toBe(400);
    const method = await request(base, 'PUT', '/api/dev/annotations', {});
    expect(method.status).toBe(405);
    appendFileSync(path.join(root, '.chorus', 'dev-annotations.jsonl'), '{broken}\n');
    const afterBadLine = await request(base, 'GET', '/api/dev/annotations');
    expect((afterBadLine.body as { skippedLines: number }).skippedLines).toBeGreaterThanOrEqual(1);
  });
});
