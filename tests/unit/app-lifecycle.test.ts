import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { appRootFromModuleDir, resolveAppPaths } from '../../src/daemon/lifecycle/app-paths';
import { readWorkspaceIdentity } from '../../src/daemon/workspace/workspace-identity';
import { ensureAppDataDir, migrateLegacyProfile, resolveAppDataDir } from '../../src/desktop/app/app-data';
import { bootstrapDesktopAppLifecycle, type DesktopLifecycleAppLike } from '../../src/desktop/app/app-bootstrap';
import { acquireSingleInstanceLock, type SingleInstanceAppLike } from '../../src/desktop/app/single-instance';

const roots: string[] = [];
function newRoot(prefix = 'chorus-app-'): string {
  const root = mkdtempSync(path.join(tmpdir(), prefix));
  roots.push(root);
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('app/workspace path separation', () => {
  it('resolves renderer/assets/daemon script from app root, not workspace root', () => {
    const appRoot = newRoot('chorus-app-code-');
    const workspaceRoot = newRoot('chorus-ws-data-');
    expect(appRootFromModuleDir(path.join(appRoot, 'dist', 'daemon'))).toBe(appRoot);
    const paths = resolveAppPaths({ appRoot, moduleDir: path.join(appRoot, 'dist', 'daemon') });
    expect(paths).toMatchObject({ appRoot, rendererDir: path.join(appRoot, 'src', 'desktop', 'renderer'), assetsDir: path.join(appRoot, 'src', 'desktop', 'assets'), daemonScript: path.join(appRoot, 'dist', 'daemon', 'main.js') });
    expect(paths.rendererDir.startsWith(workspaceRoot)).toBe(false);
    expect(resolveAppPaths({ appRoot, moduleDir: appRoot, rendererDir: 'custom/renderer' }).rendererDir).toBe(path.join(appRoot, 'custom', 'renderer'));
  });

  it('reads additive workspace identity without leaking absolute paths', () => {
    const plain = newRoot('chorus-plain-');
    expect(readWorkspaceIdentity(plain)).toMatchObject({ id: 'chorus', kind: 'plain', name: path.basename(plain) });
    const chorus = newRoot('chorus-ws-');
    mkdirSync(path.join(chorus, '.chorus'), { recursive: true });
    writeFileSync(path.join(chorus, '.chorus', 'workspace.json'), JSON.stringify({ id: 'ws-demo', name: 'Demo Workspace' }));
    expect(readWorkspaceIdentity(chorus)).toEqual({ id: 'ws-demo', name: 'Demo Workspace', kind: 'chorus' });
    writeFileSync(path.join(chorus, '.chorus', 'workspace.json'), '{bad json');
    expect(readWorkspaceIdentity(chorus)).toMatchObject({ id: 'chorus', kind: 'plain' });
  });
});

describe('application data directory + legacy profile migration', () => {
  it('prefers CHORUS_APP_DATA override and prepares the directory', () => {
    const base = newRoot('chorus-data-');
    const override = path.join(base, 'custom-app-data');
    expect(resolveAppDataDir({ override, userData: path.join(base, 'default') })).toBe(override);
    expect(resolveAppDataDir({ userData: path.join(base, 'default') })).toBe(path.join(base, 'default'));
    ensureAppDataDir(override);
    expect(readWorkspaceIdentity(override)).toMatchObject({ kind: 'plain' });
  });

  it('copies legacy profile once, leaves old profile intact, and skips existing target', () => {
    const base = newRoot('chorus-migrate-');
    const legacy = path.join(base, 'legacy-profile');
    const target = path.join(base, 'app-data');
    mkdirSync(path.join(legacy, 'Local Storage'), { recursive: true });
    writeFileSync(path.join(legacy, 'Local Storage', 'state.txt'), 'old-state');
    writeFileSync(path.join(legacy, 'SingletonLock'), 'transient');
    const first = migrateLegacyProfile({ legacyDir: legacy, targetDir: target });
    expect(first).toEqual({ status: 'migrated', reason: 'copied' });
    expect(readFileSync(path.join(target, 'Local Storage', 'state.txt'), 'utf8')).toBe('old-state');
    expect(() => readFileSync(path.join(target, 'SingletonLock'), 'utf8')).toThrow();
    expect(readFileSync(path.join(legacy, 'Local Storage', 'state.txt'), 'utf8')).toBe('old-state');
    const second = migrateLegacyProfile({ legacyDir: legacy, targetDir: target });
    expect(second).toEqual({ status: 'skipped', reason: 'target-exists' });
    const emptyTarget = path.join(base, 'empty-app-data');
    mkdirSync(emptyTarget, { recursive: true });
    expect(migrateLegacyProfile({ legacyDir: legacy, targetDir: emptyTarget })).toEqual({ status: 'migrated', reason: 'copied' });
    expect(migrateLegacyProfile({ legacyDir: path.join(base, 'missing'), targetDir: path.join(base, 'other') })).toEqual({ status: 'skipped', reason: 'legacy-missing' });
  });

  it('does not create a target or delete legacy when copying fails', () => {
    const base = newRoot('chorus-migrate-fail-');
    const legacy = path.join(base, 'legacy-profile');
    const target = path.join(base, 'app-data');
    mkdirSync(legacy, { recursive: true });
    writeFileSync(path.join(legacy, 'state.txt'), 'keep-me');
    const failed = migrateLegacyProfile({ legacyDir: legacy, targetDir: target, copyImpl: () => { throw new Error('denied'); } });
    expect(failed).toEqual({ status: 'failed', reason: 'copy-failed' });
    expect(readFileSync(path.join(legacy, 'state.txt'), 'utf8')).toBe('keep-me');
    expect(() => readFileSync(path.join(target, 'state.txt'), 'utf8')).toThrow();
  });

  it('bootstraps app-level userData and migrates the legacy repo profile before ready', () => {
    const appRoot = newRoot('chorus-app-bootstrap-');
    const legacy = path.join(appRoot, '.chorus', 'desktop', 'profile');
    const userData = path.join(newRoot('chorus-userdata-'), 'Chorus');
    mkdirSync(path.join(legacy, 'Cache'), { recursive: true });
    writeFileSync(path.join(legacy, 'Cache', 'item'), 'profile');
    let activeUserData = '';
    const switches: string[] = [];
    const app: DesktopLifecycleAppLike = {
      setName: () => undefined,
      getPath: () => userData,
      setPath: (_name, value) => { activeUserData = value; },
      commandLine: { appendSwitch: (name, value) => { if (name === 'user-data-dir') switches.push(value ?? ''); } },
      requestSingleInstanceLock: () => true,
      quit: () => undefined,
      on: () => undefined,
    };
    const result = bootstrapDesktopAppLifecycle(app, { appRoot, appName: 'Chorus', env: {} });
    expect(result).toMatchObject({ hasSingleInstance: true, appDataDir: userData, migration: { status: 'migrated', reason: 'copied' } });
    expect(activeUserData).toBe(userData);
    expect(switches).toEqual([userData]);
    expect(readFileSync(path.join(userData, 'Cache', 'item'), 'utf8')).toBe('profile');
    expect(readFileSync(path.join(legacy, 'Cache', 'item'), 'utf8')).toBe('profile');
  });

  it('does not touch userData in a rejected second instance', () => {
    let setPathCalls = 0;
    let quitCalls = 0;
    const app: DesktopLifecycleAppLike = {
      setName: () => undefined,
      getPath: () => path.join(tmpdir(), 'never-used'),
      setPath: () => { setPathCalls += 1; },
      commandLine: { appendSwitch: () => undefined },
      requestSingleInstanceLock: () => false,
      quit: () => { quitCalls += 1; },
      on: () => undefined,
    };
    expect(bootstrapDesktopAppLifecycle(app, { appRoot: tmpdir(), appName: 'Chorus', env: {} })).toEqual({ hasSingleInstance: false });
    expect(setPathCalls).toBe(0);
    expect(quitCalls).toBe(1);
  });
});

describe('single instance lock', () => {
  function fakeApp(lock: boolean): { app: SingleInstanceAppLike; quits: number; listeners: Array<() => void>; requests: number } {
    const listeners: Array<() => void> = [];
    let quits = 0;
    let requests = 0;
    return {
      app: {
        requestSingleInstanceLock: () => { requests += 1; return lock; },
        quit: () => { quits += 1; },
        on: (_event, listener) => { listeners.push(listener); },
      },
      get quits() { return quits; },
      get listeners() { return listeners; },
      get requests() { return requests; },
    } as never;
  }

  it('acquires the lock and registers second-instance focus; quits when rejected', () => {
    const owner = fakeApp(true);
    let focused = 0;
    expect(acquireSingleInstanceLock(owner.app, { onSecondInstance: () => { focused += 1; } })).toBe(true);
    expect(owner.listeners).toHaveLength(1);
    owner.listeners[0]?.();
    expect(focused).toBe(1);
    const second = fakeApp(false);
    expect(acquireSingleInstanceLock(second.app, {})).toBe(false);
    expect(second.quits).toBe(1);
    expect(second.listeners).toHaveLength(0);
  });

  it('supports an explicit test/dev bypass', () => {
    const app = fakeApp(false);
    expect(acquireSingleInstanceLock(app.app, { env: { CHORUS_DISABLE_SINGLE_INSTANCE: '1' } })).toBe(true);
    expect(app.requests).toBe(0);
    expect(app.quits).toBe(0);
  });
});
