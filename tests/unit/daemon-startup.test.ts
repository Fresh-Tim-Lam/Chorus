import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  DaemonStartupError,
  daemonLogTail,
  describeDaemonHealth,
  ensureDaemonWithRetry,
  probeDaemonHealth,
  type DaemonStartupAttempt,
} from '../../src/daemon/lifecycle/daemon-startup';
import { daemonLogFile } from '../../src/daemon/lifecycle/daemon-spawn';
import type { EnsuredDaemon, EnsureDaemonOptions } from '../../src/daemon/lifecycle/daemon-control';

const roots: string[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-startup-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus', 'daemon'), { recursive: true });
  return root;
}

function ensured(root: string): EnsuredDaemon {
  return {
    info: {
      schema: 'chorus/daemon/v1',
      pid: 12345,
      port: 5178,
      host: '127.0.0.1',
      url: 'http://127.0.0.1:5178',
      workspaceRoot: root,
      rendererDir: '/r',
      assetsDir: '/a',
      version: '0.0.0',
      appName: 'Chorus',
      appId: 'ai.chorus.desktop',
      workspaceId: 'chorus',
      platform: 'win32',
      startedAt: '2026-11-19T00:00:00.000Z',
    },
    reused: false,
    spawned: true,
  };
}

function baseOptions(root: string): { workspaceRoot: string; rendererDir: string; assetsDir: string; version: string } {
  return { workspaceRoot: root, rendererDir: path.join(root, 'r'), assetsDir: path.join(root, 'a'), version: '0.0.0' };
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('daemon startup retry', () => {
  it('retries transient failures and returns attempts history', async () => {
    const root = newRoot();
    const attempts: DaemonStartupAttempt[] = [];
    const sleeps: number[] = [];
    let calls = 0;
    const result = await ensureDaemonWithRetry({
      ...baseOptions(root),
      attempts: 3,
      retryDelayMs: 100,
      sleepImpl: async (ms) => {
        sleeps.push(ms);
      },
      onAttempt: (attempt) => attempts.push(attempt),
      ensureImpl: async (_options: EnsureDaemonOptions) => {
        calls += 1;
        if (calls < 3) throw new Error(`transient-${calls}`);
        return ensured(root);
      },
    });
    expect(calls).toBe(3);
    expect(result.attempts).toHaveLength(3);
    expect(result.attempts.map((attempt) => attempt.ok)).toEqual([false, false, true]);
    expect(attempts.map((attempt) => attempt.attempt)).toEqual([1, 2, 3]);
    expect(attempts[0]?.error).toContain('transient-1');
    expect(sleeps).toEqual([100, 200]);
    expect(result.info.pid).toBe(12345);
  });

  it('stops after the attempt budget and throws a diagnostic error with log tail', async () => {
    const root = newRoot();
    writeFileSync(daemonLogFile(root), 'startup line\nboom: missing renderer\nsk-abcdefgh12345678\n');
    await expect(
      ensureDaemonWithRetry({
        ...baseOptions(root),
        attempts: 2,
        retryDelayMs: 0,
        sleepImpl: async () => {},
        ensureImpl: async () => {
          throw new Error('daemon failed');
        },
      }),
    ).rejects.toBeInstanceOf(DaemonStartupError);
    try {
      await ensureDaemonWithRetry({
        ...baseOptions(root),
        attempts: 2,
        retryDelayMs: 0,
        sleepImpl: async () => {},
        ensureImpl: async () => {
          throw new Error('daemon failed');
        },
      });
      throw new Error('expected rejection');
    } catch (error) {
      const failure = error as DaemonStartupError;
      expect(failure.name).toBe('DaemonStartupError');
      expect(failure.attempts).toHaveLength(2);
      expect(failure.logFile).toBe(daemonLogFile(root));
      expect(failure.message).toContain('daemon failed');
      expect(failure.message).toContain('daemon log tail');
      expect(failure.message).not.toContain('sk-abcdefgh12345678');
    }
  });

  it('does not retry a success', async () => {
    const root = newRoot();
    let calls = 0;
    const result = await ensureDaemonWithRetry({
      ...baseOptions(root),
      attempts: 3,
      ensureImpl: async () => {
        calls += 1;
        return ensured(root);
      },
    });
    expect(calls).toBe(1);
    expect(result.attempts).toHaveLength(1);
  });
});

describe('daemon health / log helpers', () => {
  it('describes healthy/unhealthy/dead states', async () => {
    expect(describeDaemonHealth(null)).toBe('dead');
    const info = ensured('/root').info;
    expect(describeDaemonHealth({ info, healthy: true, alive: true })).toBe('healthy');
    expect(describeDaemonHealth({ info, healthy: false, alive: true })).toBe('unhealthy');
    expect(describeDaemonHealth({ info, healthy: false, alive: false })).toBe('dead');
    expect(await probeDaemonHealth('/definitely-missing-workspace')).toBe('dead');
  });

  it('returns a redacted tail of the daemon log', () => {
    const root = newRoot();
    expect(daemonLogTail(root)).toBe('(no daemon log yet)');
    writeFileSync(daemonLogFile(root), ['line 1', 'line 2', 'key=sk-abcdefgh12345678', 'resume Bearer abc.def.ghi'].join('\n'));
    const tail = daemonLogTail(root, 2);
    expect(tail).toContain('key=[redacted-key]');
    expect(tail).not.toContain('sk-abcdefgh12345678');
    expect(tail).not.toContain('abc.def.ghi');
    expect(tail.split('\n')).toHaveLength(2);
    expect(readFileSync(daemonLogFile(root), 'utf8')).toContain('line 1');
  });
});
