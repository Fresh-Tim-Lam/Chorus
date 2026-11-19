import { afterEach, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  DAEMON_SCHEMA,
  clearDaemonInfo,
  daemonLogFile,
  daemonPaths,
  daemonSpawnEnvironment,
  detectDaemon,
  ensureDaemon,
  isProcessAlive,
  launchDaemonDetached,
  readDaemonInfo,
  stopDaemon,
  writeDaemonInfo,
  type DaemonInfo,
} from '../../src/daemon/lifecycle/daemon-control';
import { appendDaemonEvent, markInterruptedCommands, readDaemonEvents } from '../../src/daemon/lifecycle/daemon-recovery';

const roots: string[] = [];
const servers: Server[] = [];
const children: ReturnType<typeof spawn>[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-daemon-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  return root;
}

async function startFakeHealth(): Promise<{ server: Server; port: number }> {
  const server = createServer((request, response) => {
    if (request.url === '/health') {
      response.writeHead(200, { 'content-type': 'text/plain' });
      response.end('chorus-desktop-ok');
      return;
    }
    response.writeHead(404);
    response.end('not-found');
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  servers.push(server);
  return { server, port: (server.address() as AddressInfo).port };
}

function daemonInfo(root: string, port: number, pid = process.pid): DaemonInfo {
  return {
    schema: DAEMON_SCHEMA,
    pid,
    port,
    host: '127.0.0.1',
    url: `http://127.0.0.1:${port}`,
    workspaceRoot: root,
    rendererDir: path.join(root, 'src', 'desktop', 'renderer'),
    assetsDir: path.join(root, 'src', 'desktop', 'assets'),
    version: '0.0.0',
    appName: 'Chorus',
    appId: 'ai.chorus.desktop',
    workspaceId: 'chorus',
    platform: 'win32',
    startedAt: '2026-11-18T00:00:00.000Z',
  };
}

function spawnSleeper(): number {
  const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore', windowsHide: true });
  children.push(child);
  return child.pid ?? 0;
}

afterEach(async () => {
  for (const server of servers.splice(0)) await new Promise<void>((resolve) => server.close(() => resolve()));
  for (const child of children.splice(0)) child.kill();
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('daemon pid/info files', () => {
  it('writes, reads and clears chorusd.pid + chorusd.json', () => {
    const root = newRoot();
    expect(readDaemonInfo(root)).toBeNull();
    const info = daemonInfo(root, 5199);
    writeDaemonInfo(root, info);
    const paths = daemonPaths(root);
    expect(existsSync(paths.pidFile)).toBe(true);
    expect(readFileSync(paths.pidFile, 'utf8').trim()).toBe(String(process.pid));
    expect(readDaemonInfo(root)).toMatchObject({ schema: DAEMON_SCHEMA, pid: process.pid, port: 5199 });
    clearDaemonInfo(root);
    expect(readDaemonInfo(root)).toBeNull();
    expect(existsSync(paths.pidFile)).toBe(false);
  });

  it('tolerates corrupt or foreign json', () => {
    const root = newRoot();
    mkdirSync(daemonPaths(root).dir, { recursive: true });
    writeFileSync(daemonPaths(root).infoFile, '{not-json');
    expect(readDaemonInfo(root)).toBeNull();
    writeFileSync(daemonPaths(root).infoFile, JSON.stringify({ schema: 'other', pid: 1 }));
    expect(readDaemonInfo(root)).toBeNull();
  });
});

describe('detect / ensure / stop', () => {
  it('detects a healthy daemon and reuses it without spawning', async () => {
    const root = newRoot();
    const { port } = await startFakeHealth();
    writeDaemonInfo(root, daemonInfo(root, port, process.pid));
    const detected = await detectDaemon(root);
    expect(detected).toMatchObject({ healthy: true, alive: true });
    let spawnCalls = 0;
    const ensured = await ensureDaemon({
      workspaceRoot: root,
      rendererDir: path.join(root, 'renderer'),
      assetsDir: path.join(root, 'assets'),
      version: '0.0.0',
      spawnImpl: (() => {
        spawnCalls += 1;
        throw new Error('should not spawn');
      }) as never,
    });
    expect(ensured.reused).toBe(true);
    expect(ensured.spawned).toBe(false);
    expect(ensured.info.port).toBe(port);
    expect(spawnCalls).toBe(0);
  });

  it('reuses a healthy daemon when the pid liveness check is stale', async () => {
    const root = newRoot();
    const { port } = await startFakeHealth();
    writeDaemonInfo(root, daemonInfo(root, port, 2_000_000));
    const detected = await detectDaemon(root);
    expect(detected).toMatchObject({ healthy: true, alive: false });
    let spawnCalls = 0;
    const ensured = await ensureDaemon({
      workspaceRoot: root,
      rendererDir: path.join(root, 'renderer'),
      assetsDir: path.join(root, 'assets'),
      version: '0.0.0',
      spawnImpl: (() => {
        spawnCalls += 1;
        throw new Error('should not spawn');
      }) as never,
    });
    expect(ensured.reused).toBe(true);
    expect(ensured.spawned).toBe(false);
    expect(spawnCalls).toBe(0);
  });

  it('spawns a detached daemon when none is running, waits for health, and writes chorusd.log', async () => {
    const root = newRoot();
    const { port } = await startFakeHealth();
    let spawnCalls = 0;
    let spawnOptions: Record<string, unknown> | null = null;
    const fakeSpawn = ((_command: string, _args: readonly string[], options: Record<string, unknown>) => {
      spawnCalls += 1;
      spawnOptions = options;
      writeDaemonInfo(root, daemonInfo(root, port, process.pid));
      return { pid: process.pid, unref: () => undefined, on: () => undefined };
    }) as never;
    const ensured = await ensureDaemon({
      workspaceRoot: root,
      rendererDir: path.join(root, 'renderer'),
      assetsDir: path.join(root, 'assets'),
      version: '0.0.0',
      spawnImpl: fakeSpawn,
    });
    expect(spawnCalls).toBe(1);
    expect(ensured).toMatchObject({ reused: false, spawned: true });
    expect(spawnOptions).toMatchObject({ detached: true, windowsHide: true });
    expect(Array.isArray((spawnOptions as { stdio?: unknown } | null)?.stdio)).toBe(true);
    const log = readFileSync(daemonLogFile(root), 'utf8');
    expect(log).toContain('chorusd spawn');
    expect(log).toContain('--foreground');
    expect(log).toContain(`pid=${process.pid}`);
  });

  it('records a synchronous spawn failure in chorusd.log without swallowing the error', () => {
    const root = newRoot();
    const fakeSpawn = (() => {
      throw new Error('spawn EACCES');
    }) as never;
    expect(() =>
      launchDaemonDetached({
        workspaceRoot: root,
        rendererDir: path.join(root, 'renderer'),
        assetsDir: path.join(root, 'assets'),
        version: '0.0.0',
        spawnImpl: fakeSpawn,
      }),
    ).toThrow(/spawn EACCES/);
    const log = readFileSync(daemonLogFile(root), 'utf8');
    expect(log).toContain('chorusd spawn');
    expect(log).toContain('launch failed: spawn EACCES');
  });

  it('stops a real spawned process gracefully and clears pid files', async () => {
    const root = newRoot();
    const pid = spawnSleeper();
    writeDaemonInfo(root, daemonInfo(root, 5199, pid));
    expect(isProcessAlive(pid)).toBe(true);
    const result = await stopDaemon({ workspaceRoot: root, timeoutMs: 5000 });
    expect(result).toMatchObject({ stopped: true, pid });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(isProcessAlive(pid)).toBe(false);
    expect(readDaemonInfo(root)).toBeNull();
  });

  it('returns stopped=false with no daemon and clears stale pid files', async () => {
    const root = newRoot();
    expect(await stopDaemon({ workspaceRoot: root })).toMatchObject({ stopped: false });
    writeDaemonInfo(root, daemonInfo(root, 5199, 999_999));
    const result = await stopDaemon({ workspaceRoot: root });
    expect(result.stopped).toBe(false);
    expect(readDaemonInfo(root)).toBeNull();
  });
});

describe('spawn env / recovery / events', () => {
  it('adds ELECTRON_RUN_AS_NODE only for Electron hosts', () => {
    const nodeEnv = daemonSpawnEnvironment({ PATH: 'x' }, false);
    expect(nodeEnv.ELECTRON_RUN_AS_NODE).toBeUndefined();
    const electronEnv = daemonSpawnEnvironment({ PATH: 'x' }, true);
    expect(electronEnv.ELECTRON_RUN_AS_NODE).toBe('1');
    expect(electronEnv.PATH).toBe('x');
  });

  it('marks leftover running commands as failed(interrupted) without touching others', () => {
    const root = newRoot();
    const resultsFile = path.join(root, '.chorus', 'command-results.jsonl');
    const lines = [
      { commandId: 'C-0001', status: 'running', attempt: 1, startedAt: '2026-11-18T00:00:00.000Z' },
      { commandId: 'C-0002', status: 'completed', attempt: 1, startedAt: '2026-11-18T00:00:00.000Z', completedAt: '2026-11-18T00:00:02.000Z', result: 'OK', finishReason: 'completed' },
      { commandId: 'C-0003', status: 'running', attempt: 2, startedAt: '2026-11-18T00:00:01.000Z' },
    ];
    writeFileSync(resultsFile, lines.map((line) => JSON.stringify(line)).join('\n') + '\n');
    const interrupted = markInterruptedCommands({ workspaceRoot: root, now: () => Date.parse('2026-11-18T00:00:10.000Z') });
    expect(interrupted.map((item) => item.commandId)).toEqual(['C-0001', 'C-0003']);
    const records = readFileSync(resultsFile, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
    expect(records).toHaveLength(5);
    expect(records[3]).toMatchObject({ commandId: 'C-0001', status: 'failed', attempt: 1, error: { category: 'interrupted' } });
    expect(records[4]).toMatchObject({ commandId: 'C-0003', status: 'failed', attempt: 2, error: { category: 'interrupted' } });
    expect(records[1]).toMatchObject({ commandId: 'C-0002', status: 'completed' });
  });

  it('appends and reads daemon lifecycle events', () => {
    const root = newRoot();
    expect(readDaemonEvents(root)).toEqual([]);
    appendDaemonEvent(root, { event: 'listening', pid: 1 });
    appendDaemonEvent(root, { event: 'stopped', pid: 1 });
    const events = readDaemonEvents(root);
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({ event: 'listening', pid: 1 });
  });
});
