import { afterEach, describe, expect, it } from 'vitest';
import { createServer } from 'node:net';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { CommandResultStore } from '../../src/runtime/dispatch/command-results';
import { drainRunningCommands, listRunningCommands } from '../../src/daemon/lifecycle/drain';
import { beginDraining, endDraining, getDrainState, isDraining, onDrainRequested, requestDrain } from '../../src/daemon/lifecycle/drain-state';
import { startDevServer } from '../../src/daemon/http/server';

const roots: string[] = [];
const cleanups: Array<() => Promise<void>> = [];

function newWorkspace(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-drain-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  mkdirSync(path.join(root, 'renderer'), { recursive: true });
  mkdirSync(path.join(root, 'assets'), { recursive: true });
  writeFileSync(path.join(root, 'renderer', 'index.html'), '<!doctype html><title>drain-fixture</title>');
  return root;
}

function writeRunning(root: string, commandId: string, startedAt = new Date().toISOString()): void {
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  writeFileSync(
    path.join(root, '.chorus', 'command-results.jsonl'),
    `${JSON.stringify({ commandId, status: 'running', attempt: 1, startedAt })}\n`,
  );
}

function readResults(root: string): Array<Record<string, unknown>> {
  return readFileSync(path.join(root, '.chorus', 'command-results.jsonl'), 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

async function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address !== null ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

afterEach(async () => {
  endDraining();
  for (const cleanup of cleanups.splice(0)) await cleanup();
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('drainRunningCommands', () => {
  it('waits for the running command to settle instead of killing it', async () => {
    const root = newWorkspace();
    writeRunning(root, 'C-0001');
    expect(listRunningCommands(root)).toEqual(['C-0001']);
    const store = new CommandResultStore({ rootDir: root });
    setTimeout(() => {
      store.complete('C-0001', { result: 'DONE', finishReason: 'completed', sessionId: 'session-1', durationMs: 120 });
    }, 120);
    const outcome = await drainRunningCommands({ workspaceRoot: root, timeoutMs: 2000, pollMs: 30 });
    expect(outcome).toMatchObject({ drained: true, timedOut: false, running: [], interrupted: [] });
    expect(outcome.waitedMs).toBeGreaterThanOrEqual(100);
    const records = readResults(root);
    expect(records).toHaveLength(2);
    expect(records[1]).toMatchObject({ commandId: 'C-0001', status: 'completed', result: 'DONE' });
  });

  it('marks a command interrupted when the drain timeout expires (history kept, retryable)', async () => {
    const root = newWorkspace();
    writeRunning(root, 'C-0002', '2026-11-18T00:00:00.000Z');
    const outcome = await drainRunningCommands({ workspaceRoot: root, timeoutMs: 80, pollMs: 20 });
    expect(outcome).toMatchObject({ drained: false, timedOut: true, running: ['C-0002'] });
    expect(outcome.interrupted).toHaveLength(1);
    expect(outcome.interrupted[0]).toMatchObject({ commandId: 'C-0002' });
    const records = readResults(root);
    expect(records).toHaveLength(2);
    expect(records[1]).toMatchObject({ commandId: 'C-0002', status: 'failed', attempt: 1, error: { category: 'interrupted' } });
  });
});

describe('draining API behaviour', () => {
  it('requestDrain notifies listeners exactly once and stays idempotent', () => {
    const seen: string[] = [];
    const off = onDrainRequested((reason) => seen.push(reason));
    expect(isDraining()).toBe(false);
    requestDrain('daemon-stop');
    requestDrain('daemon-stop-again');
    expect(seen).toEqual(['daemon-stop']);
    expect(getDrainState()).toMatchObject({ draining: true, reason: 'daemon-stop' });
    off();
    endDraining();
    requestDrain('after-reset');
    expect(seen).toEqual(['daemon-stop']);
  });

  it('returns 503 for new commands and dispatch while draining, GET still works', async () => {
    const root = newWorkspace();
    const port = await getFreePort();
    const server = await startDevServer({
      rendererDir: path.join(root, 'renderer'),
      assetsDir: path.join(root, 'assets'),
      state: {
        appName: 'Chorus',
        appId: 'ai.chorus.desktop',
        version: '0.0.0',
        workspaceId: 'chorus',
        workspaceRoot: root,
        platform: 'win32',
      },
      port,
      workspaceRoot: root,
      leadRuntimeFactory: () => ({ runLeadTurn: async () => { throw new Error('not used'); }, close: async () => undefined }),
    });
    cleanups.push(() => server.close());
    const created = await fetch(`${server.url}/api/commands`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: '只回复 CHORUS_DRAIN_OK' }),
    });
    expect(created.status).toBe(201);
    const command = (await created.json()) as { id: string };

    beginDraining('SIGTERM');
    expect(isDraining()).toBe(true);
    expect(getDrainState().reason).toBe('SIGTERM');
    const blockedCreate = await fetch(`${server.url}/api/commands`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'new command during drain' }),
    });
    expect(blockedCreate.status).toBe(503);
    expect(await blockedCreate.json()).toMatchObject({ error: 'daemon-draining', detail: 'SIGTERM' });
    const blockedDispatch = await fetch(`${server.url}/api/commands/${command.id}/dispatch`, { method: 'POST' });
    expect(blockedDispatch.status).toBe(503);
    expect(await blockedDispatch.json()).toMatchObject({ error: 'daemon-draining' });
    expect((await fetch(`${server.url}/api/commands`)).status).toBe(200);

    endDraining();
    expect(isDraining()).toBe(false);
    const allowedDispatch = await fetch(`${server.url}/api/commands/${command.id}/dispatch`, { method: 'POST' });
    expect(allowedDispatch.status).toBe(202);
  });
});
