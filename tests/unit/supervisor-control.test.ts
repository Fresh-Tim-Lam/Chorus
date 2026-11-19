import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  SUPERVISOR_SCHEMA,
  acquireSupervisorLock,
  appendSupervisorLog,
  buildDaemonArgs,
  clearSupervisorInfo,
  clearSupervisorStopRequest,
  computeBackoffDelay,
  delegateStopToSupervisor,
  isSupervisorAlive,
  isSupervisorStopRequested,
  readSupervisorInfo,
  releaseSupervisorLock,
  requestSupervisorStop,
  supervisorPaths,
  writeSupervisorInfo,
  type SupervisorInfo,
} from '../../src/daemon/supervisor/supervisor-control';

const roots: string[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-supervisor-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus', 'daemon'), { recursive: true });
  return root;
}

function supervisorInfo(root: string, pid = process.pid): SupervisorInfo {
  return {
    schema: SUPERVISOR_SCHEMA,
    pid,
    startedAt: '2026-11-18T00:00:00.000Z',
    updatedAt: '2026-11-18T00:00:00.000Z',
    state: 'running',
    workspaceRoot: root,
    daemonScript: path.join(root, 'dist', 'daemon', 'main.js'),
    daemonPid: 12345,
    restarts: 0,
    lastExit: null,
  };
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('supervisor backoff', () => {
  it('returns exponential delay capped at 10s', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 10].map((attempt) => computeBackoffDelay(attempt))).toEqual([500, 1000, 2000, 4000, 8000, 10000, 10000, 10000]);
    expect(computeBackoffDelay(0, 100, 1000)).toBe(100);
    expect(computeBackoffDelay(3, 100, 1000)).toBe(800);
    expect(computeBackoffDelay(-5)).toBe(500);
  });
});

describe('supervisor state files', () => {
  it('writes/reads/clears supervisor.json and reports alive state', () => {
    const root = newRoot();
    expect(readSupervisorInfo(root)).toBeNull();
    expect(isSupervisorAlive(root)).toBe(false);
    writeSupervisorInfo(root, supervisorInfo(root));
    expect(readSupervisorInfo(root)).toMatchObject({ schema: SUPERVISOR_SCHEMA, pid: process.pid, restarts: 0, state: 'running' });
    expect(isSupervisorAlive(root)).toBe(true);
    clearSupervisorInfo(root);
    expect(readSupervisorInfo(root)).toBeNull();
    expect(existsSync(supervisorPaths(root).info)).toBe(false);
  });

  it('tolerates corrupt/foreign supervisor.json', () => {
    const root = newRoot();
    writeFileSync(supervisorPaths(root).info, '{not-json');
    expect(readSupervisorInfo(root)).toBeNull();
  });

  it('keeps a single live supervisor lock but takes over stale locks', () => {
    const root = newRoot();
    expect(acquireSupervisorLock(root, process.pid)).toEqual({ acquired: true });
    const second = acquireSupervisorLock(root, 999_999);
    expect(second).toEqual({ acquired: false, existingPid: process.pid });
    releaseSupervisorLock(root, 999_999);
    expect(existsSync(supervisorPaths(root).lock)).toBe(true);
    releaseSupervisorLock(root, process.pid);
    expect(existsSync(supervisorPaths(root).lock)).toBe(false);
    writeFileSync(supervisorPaths(root).lock, `${JSON.stringify({ pid: 999_999 })}\n`);
    expect(acquireSupervisorLock(root, process.pid)).toEqual({ acquired: true });
  });

  it('records planned stop requests and clears them', () => {
    const root = newRoot();
    expect(isSupervisorStopRequested(root)).toBe(false);
    requestSupervisorStop(root, 'daemon-stop');
    expect(isSupervisorStopRequested(root)).toBe(true);
    const request = JSON.parse(readFileSync(supervisorPaths(root).plannedStop, 'utf8')) as Record<string, unknown>;
    expect(request).toMatchObject({ reason: 'daemon-stop', byPid: process.pid });
    clearSupervisorStopRequest(root);
    expect(isSupervisorStopRequested(root)).toBe(false);
  });

  it('appends JSONL supervisor logs', () => {
    const root = newRoot();
    appendSupervisorLog(root, { event: 'started', pid: 1 });
    appendSupervisorLog(root, { event: 'daemon-exit', code: 1 });
    const lines = readFileSync(supervisorPaths(root).log, 'utf8').trim().split('\n').map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ event: 'started', pid: 1 });
    expect(typeof lines[1]?.ts).toBe('string');
  });
});

describe('supervisor process contract', () => {
  it('builds daemon argv with foreground/workspace/drain-timeout', () => {
    const root = newRoot();
    const args = buildDaemonArgs({ daemonScript: path.join(root, 'dist', 'daemon', 'main.js'), workspaceRoot: root, drainTimeoutMs: 90_000 });
    expect(args[1]).toBe('--foreground');
    expect(args[3]).toBe(root);
    expect(args[4]).toBe('--drain-timeout');
    expect(args[5]).toBe('90');
  });

  it('delegates stop only when a supervisor is running', async () => {
    const root = newRoot();
    expect(await delegateStopToSupervisor({ workspaceRoot: root, timeoutMs: 200 })).toEqual({ delegated: false });
    writeSupervisorInfo(root, supervisorInfo(root, process.pid));
    const delegated = await delegateStopToSupervisor({ workspaceRoot: root, timeoutMs: 300, pollMs: 50 });
    expect(delegated).toMatchObject({ delegated: true, stopped: false, supervisorPid: process.pid, daemonPid: 12345 });
    expect(isSupervisorStopRequested(root)).toBe(true);
    clearSupervisorStopRequest(root);
  });
});
