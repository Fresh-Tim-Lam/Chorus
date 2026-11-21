import { afterEach, describe, expect, it } from 'vitest';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';import { createServer, type Server } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createDaemonApi } from '../../src/daemon/http/api';
import { DEV_TRACE_TOMBSTONE_SCHEMA, DevTraceNotFoundError, DevTraceStore, MAX_TRACE_STEPS } from '../../src/daemon/annotations/dev-trace-store';
import { toCreateBody } from '../../src/desktop/renderer/ui/dev-annotator-model.js';
import {
  appendTraceStep,
  createTraceDraft,
  enqueueTraceOutbox,
  finishTrace,
  makeStep,
  mergeTraces,
  traceFingerprint,
  traceState,
  traceTargetOf,
  traceStepSummary,
} from '../../src/desktop/renderer/ui/dev-annotator/trace-model.js';

const roots: string[] = [];
const servers: Server[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(os.tmpdir(), 'chorus-traces-'));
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

async function request(base: string, method: string, pathname: string, body?: unknown): Promise<{ status: number; body: Record<string, unknown> }> {
  const response = await fetch(`${base}${pathname}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() as Record<string, unknown> };
}

function traceBody(id = 'trace-test-1', steps = 2): Record<string, unknown> {
  return {
    id,
    startedAt: '2026-11-21T04:00:00.000Z',
    endedAt: '2026-11-21T04:00:02.000Z',
    durationMs: 2000,
    truncated: false,
    steps: Array.from({ length: steps }, (_, index) => ({
      id: `step-${index + 1}`,
      seq: index + 1,
      ts: '2026-11-21T04:00:00.000Z',
      kind: index === 0 ? 'start' : 'click',
      route: '#/workspace/agent',
      target: { selector: 'button[data-testid="agent-lead"]', tag: 'button', testid: 'agent-lead', text: 'Lead', value: 'secret-input', content: 'file body' },
      state: { surface: 'pages', activity: 'workspace', sidebar: 'agent', mainKind: 'single', activeSide: null, pages: [{ type: 'agent', identity: 'agent:lead', activeTabId: 'agent:lead', tabCount: 1, detailTab: null }], fileBody: 'private' },
    })),
  };
}

function fakeElement({ tagName = 'BUTTON', text = '', attrs = {}, blocked = false }: { tagName?: string; text?: string; attrs?: Record<string, string>; blocked?: boolean }) {
  const element: Record<string, any> = {
    nodeType: 1,
    id: '',
    tagName,
    classList: [],
    parentElement: null,
    innerText: text,
    getAttribute: (name: string) => attrs[name] ?? null,
    closest: (selector: string) => {
      if (blocked && selector.includes('pre')) return {};
      if (!blocked && tagName === 'BUTTON' && selector.includes('button')) return element;
      return null;
    },
  };
  return element;
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve) => server.close(() => resolve()))));
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('dev trace store', () => {
  it('appends privacy-safe traces, strips unknown fields, and tolerates bad lines', () => {
    const root = newRoot();
    const store = new DevTraceStore({ rootDir: root });
    const created = store.create(traceBody() as never);
    expect(created).toMatchObject({ schema: 'chorus/dev-trace/v1', id: 'trace-test-1', durationMs: 2000 });
    expect(created.steps).toHaveLength(2);
    expect(created.steps[1]?.target).toEqual({ selector: 'button[data-testid="agent-lead"]', tag: 'button', testid: 'agent-lead', text: 'Lead' });
    expect(created.steps[1]?.state).toMatchObject({ mainKind: 'single', pages: [{ identity: 'agent:lead', tabCount: 1 }] });
    const raw = readFileSync(path.join(root, '.chorus', 'dev-traces.jsonl'), 'utf8');
    expect(raw).not.toContain('secret-input');
    expect(raw).not.toContain('file body');
    expect(raw).not.toContain('private');
    appendFileSync(path.join(root, '.chorus', 'dev-traces.jsonl'), '{bad json}\n');
    const read = store.read();
    expect(read.skippedLines).toBeGreaterThanOrEqual(1);
    expect(read.traces).toHaveLength(1);
    expect(() => store.create(traceBody('trace-test-1') as never)).toThrow(/already exists/);
  });

  it('rejects malformed or oversized traces', () => {
    const store = new DevTraceStore({ rootDir: newRoot() });
    expect(() => store.create({ ...traceBody('trace-bad-1'), steps: [] } as never)).toThrow(/steps/);
    expect(() => store.create({ ...traceBody('trace-bad-2'), id: 'not-a-trace' } as never)).toThrow(/invalid trace id/);
    const tooMany = { ...traceBody('trace-bad-3'), steps: Array.from({ length: MAX_TRACE_STEPS + 1 }, (_, index) => ({ id: `step-${index + 1}`, seq: index + 1, ts: '2026-11-21T04:00:00.000Z', kind: 'state' })) };
    expect(() => store.create(tooMany as never)).toThrow(/steps too large/);
  });

  it('appends a tombstone on delete, filters it from reads, and never physically removes the trace', () => {
    const root = newRoot();
    const store = new DevTraceStore({ rootDir: root, now: () => 1_700_000_000_000 });
    store.create(traceBody('trace-delete-1') as never);
    const deleted = store.delete('trace-delete-1');
    expect(deleted).toMatchObject({ traceId: 'trace-delete-1', alreadyDeleted: false });
    expect(store.read().traces).toHaveLength(0);
    expect(store.read().deletedTraceIds).toEqual(['trace-delete-1']);
    expect(() => store.create(traceBody('trace-delete-1') as never)).toThrow(/already exists/);
    expect(store.delete('trace-delete-1')).toMatchObject({ alreadyDeleted: true });
    expect(() => store.delete('trace-missing')).toThrow(DevTraceNotFoundError);
    const raw = readFileSync(path.join(root, '.chorus', 'dev-traces.jsonl'), 'utf8');
    expect(raw).toContain('"schema":"chorus/dev-trace/v1"');
    expect(raw).toContain(`"schema":"${DEV_TRACE_TOMBSTONE_SCHEMA}"`);
    expect(raw).toContain('"traceId":"trace-delete-1"');
  });
});

describe('dev trace pure model', () => {
  it('captures only safe click target text and never input values or content bodies', () => {
    const button = fakeElement({ text: 'Lead / Fast Coordinator', attrs: { 'data-testid': 'agent-lead' } });
    expect(traceTargetOf(button, { route: '#/workspace/agent' })).toMatchObject({ testid: 'agent-lead', text: 'Lead / Fast Coordinator' });
    const input = fakeElement({ tagName: 'INPUT', text: 'hunter2', attrs: { 'data-testid': 'secret-input' } });
    expect(traceTargetOf(input)?.text).toBe('');
    const contentButton = fakeElement({ text: 'file body', blocked: true });
    expect(traceTargetOf(contentButton)?.text).toBe('');
  });

  it('snapshots page identity/activeSide without file or render data', () => {
    const state = traceState({
      surface: { kind: 'pages' },
      activity: 'workspace',
      sidebar: { tab: 'agent' },
      mainState: { kind: 'dual', activeSide: 'right', left: { type: 'agent', tabs: [{ id: 'agent:lead' }], activeTabId: 'agent:lead', scene: { detailTab: 'session' } }, right: { type: 'file', tabs: [{ id: 'file:chorus:README.md' }], activeTabId: 'file:chorus:README.md' } },
    });
    expect(state).toEqual({ surface: 'pages', activity: 'workspace', sidebar: 'agent', mainKind: 'dual', activeSide: 'right', pages: [{ type: 'agent', identity: 'agent:lead', activeTabId: 'agent:lead', tabCount: 1, detailTab: 'session' }, { type: 'file', identity: 'file:chorus:README.md', activeTabId: 'file:chorus:README.md', tabCount: 1, detailTab: null }] });
    expect(traceFingerprint(state)).toBe(traceFingerprint({ ...state }));
    expect(traceStepSummary({ kind: 'state', state })).toBe('dual');
  });

  it('creates sequential steps, caps at 500, finishes durable trace and merges pending outbox', () => {
    const draft = createTraceDraft({ now: 1_700_000_000_000, route: '#/workspace' });
    let next = draft;
    for (let index = 2; index <= 510; index += 1) next = appendTraceStep(next, makeStep({ seq: index, kind: 'click', now: 1_700_000_000_000 + index }));
    expect(next.truncated).toBe(true);
    expect(next.steps).toHaveLength(MAX_TRACE_STEPS);
    const trace = finishTrace(next, { now: 1_700_000_003_000, id: 'trace-local-1' });
    expect(trace).toMatchObject({ schema: 'chorus/dev-trace/v1', id: 'trace-local-1', durationMs: 3000, truncated: true });
    expect(trace.steps[0]?.kind).toBe('start');
    const merged = mergeTraces([{ id: 'trace-server', startedAt: '2026-11-21T04:00:05.000Z' }], [trace], [{ traceId: 'trace-local-1', method: 'POST', body: trace }]);
    expect(merged.map((item) => item.id)).toEqual(['trace-server', 'trace-local-1']);
    let outbox: unknown[] = [];
    for (let index = 0; index < 12; index += 1) outbox = enqueueTraceOutbox(outbox as never[], { ...trace, id: `trace-local-${index}` } as never);
    expect(outbox).toHaveLength(10);
  });
});

describe('dev trace API and annotation link', () => {
  it('creates/lists traces and links a step annotation without breaking annotation schema', async () => {
    const root = newRoot();
    const base = await startApi(root);
    const created = await request(base, 'POST', '/api/dev/traces', traceBody());
    expect(created.status).toBe(201);
    const listed = await request(base, 'GET', '/api/dev/traces');
    expect(listed.status).toBe(200);
    expect((listed.body.traces as unknown[])).toHaveLength(1);
    const annotation = await request(base, 'POST', '/api/dev/annotations', { selector: 'button', testid: 'agent-lead', note: 'step bug', traceId: 'trace-test-1', stepId: 'step-2', bugPoint: true });
    expect(annotation.status).toBe(201);
    expect(annotation.body).toMatchObject({ traceId: 'trace-test-1', stepId: 'step-2', bugPoint: true });
    const patched = await request(base, 'PATCH', `/api/dev/annotations/${String(annotation.body.id)}`, { bugPoint: true, expectedRevision: 1 });
    expect(patched.status).toBe(200);
    expect(patched.body).toMatchObject({ bugPoint: true, revision: 2 });
    const annotations = await request(base, 'GET', '/api/dev/annotations');
    expect((annotations.body.annotations as unknown[])).toHaveLength(1);
    const invalid = await request(base, 'POST', '/api/dev/annotations', { selector: 'a', traceId: 'bad' });
    expect(invalid.status).toBe(400);
    const invalidBug = await request(base, 'POST', '/api/dev/annotations', { selector: 'a', bugPoint: 'yes' });
    expect(invalidBug.status).toBe(400);
    const invalidTrace = await request(base, 'POST', '/api/dev/traces', { ...traceBody('trace-bad-4'), steps: [{ seq: 1, kind: 'bogus' }] });
    expect(invalidTrace.status).toBe(400);
    expect(existsSync(path.join(root, '.chorus', 'dev-traces.jsonl'))).toBe(true);
  });

  it('sends trace link fields through annotation outbox bodies', () => {
    const body = toCreateBody({ selector: 'button', tag: 'button', testid: 'agent-lead', text: 'Lead', route: '#/workspace', traceId: 'trace-1', stepId: 'step-1' }, { note: 'x' });
    expect(body).toMatchObject({ traceId: 'trace-1', stepId: 'step-1', note: 'x' });
  });

  it('DELETE trace tombstones it and cascades linked annotations without touching ordinary annotations', async () => {
    const root = newRoot();
    const base = await startApi(root);
    const traceId = 'trace-api-delete-1';
    expect((await request(base, 'POST', '/api/dev/traces', traceBody(traceId))).status).toBe(201);
    const linked = await request(base, 'POST', '/api/dev/annotations', { selector: 'button.step', traceId, stepId: 'step-2', note: 'step bug' });
    const ordinary = await request(base, 'POST', '/api/dev/annotations', { selector: 'button.normal', note: 'keep me' });
    expect(linked.status).toBe(201);
    expect(ordinary.status).toBe(201);
    const deleted = await request(base, 'DELETE', `/api/dev/traces/${encodeURIComponent(traceId)}`);
    expect(deleted.status).toBe(200);
    expect((deleted.body.deletedAnnotationIds as string[])).toEqual([String((linked.body as Record<string, unknown>).id)]);
    expect((deleted.body as Record<string, unknown>).alreadyDeleted).toBe(false);

    const traces = await request(base, 'GET', '/api/dev/traces');
    expect(traces.body.traces).toHaveLength(0);
    expect(traces.body.deletedTraceIds).toEqual([traceId]);
    const annotations = await request(base, 'GET', '/api/dev/annotations');
    expect((annotations.body as { annotations: Array<{ id: string }> }).annotations.map((item) => item.id)).toEqual([String((ordinary.body as Record<string, unknown>).id)]);
    const raw = readFileSync(path.join(root, '.chorus', 'dev-traces.jsonl'), 'utf8');
    expect(raw).toContain(`"schema":"chorus/dev-trace/v1"`);
    expect(raw).toContain(`"schema":"${DEV_TRACE_TOMBSTONE_SCHEMA}"`);

    const again = await request(base, 'DELETE', `/api/dev/traces/${encodeURIComponent(traceId)}`);
    expect(again.status).toBe(200);
    expect((again.body as Record<string, unknown>).alreadyDeleted).toBe(true);
    expect((await request(base, 'DELETE', '/api/dev/traces/trace-missing')).status).toBe(404);
    expect((await request(base, 'POST', '/api/dev/traces', traceBody(traceId))).status).toBe(400);
  });

  it('wires the trace UI and never listens to typing/input values', () => {
    const read = (relative: string) => readFileSync(new URL(`../../src/desktop/renderer/${relative}`, import.meta.url), 'utf8');
    const template = read('ui/dev-annotator-template.js');
    const controller = read('ui/dev-annotator/trace-controller.js');
    const feedView = read('ui/dev-annotator/feed-view.js');
    const feedStyle = read('ui/dev-annotator/trace-style.js');
    const annotator = read('dev-annotator.js');
    expect(template).toContain('data-action="trace"');
    expect(template).toContain('data-trace-live');
    expect(controller).toContain('renderFeed');
    expect(controller).toContain('data-trace-toggle');
    expect(controller).not.toContain('data-trace-list');
    expect(feedView).toContain('data-kind="annotation"');
    expect(feedView).toContain('data-kind="trace"');
    expect(feedView).toContain('data-step-annotate');
    expect(feedStyle).toContain('::-webkit-scrollbar');
    expect(feedStyle).toContain('width: 3px');
    expect(template).toContain('data-field="bug"');
    expect(controller).toContain("addEventListener('click', onClick, true)");
    expect(controller).not.toMatch(/addEventListener\(['"](?:input|change|keydown|keyup)/);
    expect(controller).not.toMatch(/\.value\b/);
    expect(annotator).toContain('createTraceController');
    expect(annotator).toContain('traceId: trace.id');
  });
});
