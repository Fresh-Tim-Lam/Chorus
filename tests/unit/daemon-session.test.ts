import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  createDaemonWatchdog,
  createDesktopAppOptions,
  logShellCloseDaemonState,
  type ShellWindowLike,
} from '../../src/desktop/daemon/daemon-session';
import type { DetectedDaemon } from '../../src/daemon/lifecycle/daemon-control';
import type { EnsuredDaemonWithAttempts, EnsureDaemonWithRetryOptions } from '../../src/daemon/lifecycle/daemon-startup';

const roots: string[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-desktop-session-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  return root;
}

function detected(root: string, healthy: boolean, alive = true): DetectedDaemon {
  return {
    info: {
      schema: 'chorus/daemon/v1',
      pid: 4321,
      port: 5178,
      host: '127.0.0.1',
      url: 'http://127.0.0.1:5178',
      workspaceRoot: root,
      rendererDir: path.join(root, 'r'),
      assetsDir: path.join(root, 'a'),
      version: '0.0.0',
      appName: 'Chorus',
      appId: 'ai.chorus.desktop',
      workspaceId: 'chorus',
      platform: 'win32',
      startedAt: '2026-11-19T00:00:00.000Z',
    },
    healthy,
    alive,
  };
}

function recovered(root: string): EnsuredDaemonWithAttempts {
  const info = detected(root, true).info;
  return { info, reused: false, spawned: true, attempts: [{ attempt: 1, ok: true, durationMs: 1 }] };
}

function fakeWindow(): { window: ShellWindowLike; scripts: string[]; reloads: number; loads: string[] } {
  const scripts: string[] = [];
  const loads: string[] = [];
  let reloads = 0;
  return {
    scripts,
    loads,
    get reloads() {
      return reloads;
    },
    window: {
      webContents: {
        async executeJavaScript(code: string) {
          scripts.push(code);
          return undefined;
        },
        reload() {
          reloads += 1;
        },
        async loadURL(url: string) {
          loads.push(url);
          return undefined;
        },
      },
    },
  };
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('desktop daemon session helpers', () => {
  it('builds desktop options with app identity and records shell-close health honestly', async () => {
    const root = newRoot();
    const logs: string[] = [];
    const options = createDesktopAppOptions({ appRoot: root, rendererDir: path.join(root, 'r'), assetsDir: path.join(root, 'a'), version: '0.0.0', log: (line) => logs.push(line) });
    expect(options).toMatchObject({ appName: 'Chorus', appId: 'ai.chorus.desktop', workspaceId: 'chorus', appRoot: root });
    const dead = await logShellCloseDaemonState({ appRoot: root, log: (line) => logs.push(line), detectImpl: async () => null });
    expect(dead.health).toBe('dead');
    expect(logs.some((line) => line.includes('shell closed; chorusd dead'))).toBe(true);
    const alive = await logShellCloseDaemonState({
      appRoot: root,
      log: (line) => logs.push(line),
      detectImpl: async () => detected(root, true),
    });
    expect(alive).toMatchObject({ health: 'healthy', pid: 4321 });
    expect(logs.some((line) => line.includes('shell closed; chorusd alive pid=4321'))).toBe(true);
  });

  it('watchdog marks offline visibly and reconnects/reloads when daemon dies', async () => {
    const root = newRoot();
    const logs: string[] = [];
    const options = createDesktopAppOptions({ appRoot: root, rendererDir: path.join(root, 'r'), assetsDir: path.join(root, 'a'), version: '0.0.0', log: (line) => logs.push(line) });
    const fake = fakeWindow();
    const states: Array<'healthy' | 'dead'> = ['healthy', 'dead'];
    let ensureCalls = 0;
    const watchdog = createDaemonWatchdog({
      ...options,
      window: fake.window,
      initialUrl: 'http://127.0.0.1:5178',
      intervalMs: 60_000,
      detectImpl: async () => {
        const state = states.shift() ?? 'dead';
        return detected(root, state === 'healthy', state === 'healthy');
      },
      ensureImpl: async (retryOptions: EnsureDaemonWithRetryOptions) => {
        ensureCalls += 1;
        expect(retryOptions.attempts).toBe(2);
        return recovered(root);
      },
    });
    try {
      await watchdog.checkNow(); // healthy：无页面状态变更
      expect(watchdog.getState()).toBe('online');
      expect(fake.scripts).toHaveLength(0);
      await watchdog.checkNow(); // dead：先显示离线，再重启/重连
      expect(ensureCalls).toBe(1);
      expect(fake.reloads).toBe(1);
      expect(fake.scripts.some((script) => script.includes('daemon 离线') && script.includes('daemon-offline-banner'))).toBe(true);
      expect(fake.scripts.some((script) => script.includes('connected · localhost:5178'))).toBe(true);
      expect(watchdog.getState()).toBe('online');
      expect(logs.join('\n')).toContain('watchdog: daemon 进程已退出');
    } finally {
      watchdog.stop();
    }
  });

  it('watchdog keeps offline state and backs off when restart fails', async () => {
    const root = newRoot();
    const options = createDesktopAppOptions({ appRoot: root, rendererDir: path.join(root, 'r'), assetsDir: path.join(root, 'a'), version: '0.0.0', log: () => {} });
    const fake = fakeWindow();
    let ensureCalls = 0;
    let nowMs = 1_000;
    const watchdog = createDaemonWatchdog({
      ...options,
      window: fake.window,
      initialUrl: 'http://127.0.0.1:5178',
      intervalMs: 2_500,
      now: () => nowMs,
      detectImpl: async () => detected(root, false, false),
      ensureImpl: async (_retryOptions: EnsureDaemonWithRetryOptions) => {
        ensureCalls += 1;
        throw new Error('restart failed');
      },
    });
    try {
      await watchdog.checkNow();
      expect(watchdog.getState()).toBe('offline');
      expect(ensureCalls).toBe(1);
      await watchdog.checkNow(); // 失败退避中：不再重启
      expect(ensureCalls).toBe(1);
      nowMs += 10_000;
      await watchdog.checkNow(); // 退避结束：再次尝试
      expect(ensureCalls).toBe(2);
    } finally {
      watchdog.stop();
    }
  });
});
