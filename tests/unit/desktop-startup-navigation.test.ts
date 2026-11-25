import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  attachNavigationDiagnostics,
  daemonUrl,
  describeNavigationError,
  isRecoverableNavigationError,
  loadInitialWindow,
  NavigationStartupError,
  writeDiagnostic,
  type NavigationWindowLike,
} from '../../src/desktop/app/startup-navigation';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (relative: string): string => readFileSync(path.join(root, relative), 'utf8');

function aborted(): Error {
  return Object.assign(new Error("ERR_ABORTED (-3) loading 'http://localhost:5178/'"), { code: 'ERR_ABORTED', errno: -3 });
}

function fakeWindow(loader: (url: string) => Promise<unknown>): { window: NavigationWindowLike; loads: string[]; listeners: Map<string, (...args: any[]) => void> } {
  const loads: string[] = [];
  const listeners = new Map<string, (...args: any[]) => void>();
  return {
    loads,
    listeners,
    window: {
      webContents: {
        async loadURL(url: string) { loads.push(url); return loader(url); },
        on(event: string, listener: (...args: any[]) => void) { listeners.set(event, listener); },
      },
    },
  };
}

describe('EXP-002 B4 / task-219 启动导航', () => {
  it('daemonUrl 使用 daemon bind host/port，兼容旧 localhost 字段与 IPv6', () => {
    expect(daemonUrl({ host: '127.0.0.1', port: 5178, url: 'http://localhost:5178' })).toBe('http://127.0.0.1:5178');
    expect(daemonUrl({ port: 6000 })).toBe('http://127.0.0.1:6000');
    expect(daemonUrl({ host: '::1', port: 6001 })).toBe('http://[::1]:6001');
    expect(() => daemonUrl({ port: 0 })).toThrow(/port/);
  });

  it('区分可恢复 ERR_ABORTED/连接瞬断与真实失败', () => {
    expect(isRecoverableNavigationError(aborted())).toBe(true);
    expect(isRecoverableNavigationError({ code: 'ERR_CONNECTION_REFUSED', message: 'connection refused' })).toBe(true);
    expect(isRecoverableNavigationError({ code: 'ERR_TIMED_OUT', message: 'timeout' })).toBe(true);
    expect(isRecoverableNavigationError(new Error('ERR_INVALID_URL' ))).toBe(false);
    expect(describeNavigationError(aborted())).toMatchObject({ code: -3, recoverable: true });
    expect(describeNavigationError(new Error('bad url'))).toMatchObject({ recoverable: false });
    expect(isRecoverableNavigationError(Object.assign(new Error('ERR_INVALID_URL'), { code: 'ERR_INVALID_URL', errno: -300 }))).toBe(false);
  });

  it('did-fail-load/navigation 诊断只把主 frame 失败计入 failures 并写日志', () => {
    const fake = fakeWindow(async () => undefined);
    const logs: string[] = [];
    const diagnostics = attachNavigationDiagnostics(fake.window, (line) => logs.push(line));
    fake.listeners.get('did-start-navigation')?.(null, 'http://127.0.0.1:5178/', false, true);
    fake.listeners.get('did-fail-load')?.(null, -3, 'ERR_ABORTED', 'http://127.0.0.1:5178/', true);
    fake.listeners.get('did-fail-load')?.(null, -105, 'ERR_NAME_NOT_RESOLVED', 'http://x/sub', false);
    fake.listeners.get('did-finish-load')?.();
    expect(diagnostics.failures).toHaveLength(1);
    expect(diagnostics.failures[0]).toMatchObject({ code: -3, description: 'ERR_ABORTED', isMainFrame: true });
    expect(logs.some((line) => line.includes('nav fail-load') && line.includes('ERR_ABORTED'))).toBe(true);
    expect(logs.some((line) => line.includes('nav start'))).toBe(true);
    diagnostics.cleanup();
  });

  it('已有健康 daemon：首次 loadURL 成功，不触发 ensure', async () => {
    const fake = fakeWindow(async () => undefined);
    const logs: string[] = [];
    let ensureCalls = 0;
    const result = await loadInitialWindow({
      window: fake.window,
      url: 'http://127.0.0.1:5178',
      log: (line) => logs.push(line),
      retryDelayMs: 0,
      ensure: async () => { ensureCalls += 1; return { info: { host: '127.0.0.1', port: 5178 } }; },
    });
    expect(result).toMatchObject({ url: 'http://127.0.0.1:5178', attempts: 1 });
    expect(ensureCalls).toBe(0);
    expect(logs.join('\n')).toContain('load ok attempt=1');
  });

  it('ERR_ABORTED 后先 ensure healthy，再用 daemon 新端口重试成功', async () => {
    const fake = fakeWindow(async (url) => {
      if (fake.loads.length === 1) throw aborted();
      expect(url).toBe('http://127.0.0.1:5179');
      return undefined;
    });
    const logs: string[] = [];
    let ensureCalls = 0;
    const result = await loadInitialWindow({
      window: fake.window,
      url: 'http://localhost:5178',
      log: (line) => logs.push(line),
      retryDelayMs: 0,
      ensure: async () => { ensureCalls += 1; return { info: { host: '127.0.0.1', port: 5179 } }; },
    });
    expect(fake.loads).toEqual(['http://localhost:5178', 'http://127.0.0.1:5179']);
    expect(ensureCalls).toBe(1);
    expect(result).toMatchObject({ url: 'http://127.0.0.1:5179', attempts: 2 });
    expect(logs.join('\n')).toContain('load failed attempt=1');
    expect(logs.join('\n')).toContain('endpoint changed during retry');
  });

  it('ERR_ABORTED 重试耗尽后抛出带 url/attempts/failures 的错误', async () => {
    const fake = fakeWindow(async () => { throw aborted(); });
    let ensureCalls = 0;
    await expect(loadInitialWindow({
      window: fake.window,
      url: 'http://127.0.0.1:5178',
      retryDelayMs: 0,
      attempts: 2,
      ensure: async () => { ensureCalls += 1; return { info: { host: '127.0.0.1', port: 5178 } }; },
    })).rejects.toMatchObject({ name: 'NavigationStartupError', url: 'http://127.0.0.1:5178', attempts: 2, code: -3 });
    expect(ensureCalls).toBe(1);
    await expect(loadInitialWindow({
      window: fake.window,
      url: 'http://127.0.0.1:5178',
      retryDelayMs: 0,
      attempts: 1,
      ensure: async () => { throw new Error('should not be called'); },
    })).rejects.toBeInstanceOf(NavigationStartupError);
  });

  it('EPIPE 日志 sink 不冒泡：failures/events 仍捕获、load 日志不抛，非 EPIPE 仍抛出', async () => {
    const log = (_line: string): void => {
      throw Object.assign(new Error('write EPIPE'), { code: 'EPIPE' });
    };

    const fake = fakeWindow(async () => undefined);
    const diagnostics = attachNavigationDiagnostics(fake.window, log);
    expect(() => fake.listeners.get('did-fail-load')?.(null, -3, 'ERR_ABORTED', 'http://127.0.0.1:5178/', true)).not.toThrow();
    expect(() => fake.listeners.get('did-start-navigation')?.(null, 'http://127.0.0.1:5178/', false, true)).not.toThrow();
    expect(diagnostics.failures).toHaveLength(1);
    expect(diagnostics.failures[0]).toMatchObject({ code: -3, description: 'ERR_ABORTED', isMainFrame: true });
    expect(diagnostics.events.some((line) => line.includes('nav fail-load') && line.includes('ERR_ABORTED'))).toBe(true);
    diagnostics.cleanup();

    const retry = fakeWindow(async () => {
      if (retry.loads.length === 1) {
        retry.listeners.get('did-fail-load')?.(null, -3, 'ERR_ABORTED', 'http://127.0.0.1:5178/', true);
        throw aborted();
      }
      return undefined;
    });
    const result = await loadInitialWindow({
      window: retry.window,
      url: 'http://127.0.0.1:5178',
      log,
      retryDelayMs: 0,
      attempts: 2,
      ensure: async () => ({ info: { host: '127.0.0.1', port: 5179 } }),
    });
    expect(result).toMatchObject({ attempts: 2, url: 'http://127.0.0.1:5179' });
    expect(result.failures).toHaveLength(1);

    expect(() => writeDiagnostic(() => { throw new Error('disk full'); }, 'x')).toThrow('disk full');
    const main = read('src/desktop/main.ts');
    expect(main).toContain('log: (message) => writeDiagnostic((line) => console.log(line), message)');
  });

  it('真实失败（URL 非法）不重试、不 ensure', async () => {
    const fake = fakeWindow(async () => { throw Object.assign(new Error('ERR_INVALID_URL'), { code: 'ERR_INVALID_URL', errno: -300 }); });
    let ensureCalls = 0;
    await expect(loadInitialWindow({
      window: fake.window,
      url: 'bad-url',
      retryDelayMs: 0,
      ensure: async () => { ensureCalls += 1; return { info: { port: 5178 } }; },
    })).rejects.toMatchObject({ name: 'NavigationStartupError', attempts: 1, code: -300 });
    expect(ensureCalls).toBe(0);
  });

  it('main 在首窗成功后才创建 watchdog，并接入 startup-navigation', () => {
    const main = read('src/desktop/main.ts');
    expect(main).toContain('loadInitialWindow');
    expect(main.indexOf('loadInitialWindow')).toBeLessThan(main.lastIndexOf('watchdog = createDaemonWatchdog'));
    expect(main).not.toContain('await window.loadURL(daemon.info.url)');
    expect(main).toContain('if (hasSingleInstance)');
    expect(main).toContain('second instance: focusing existing window');
    const secondInstanceBlock = main.slice(main.lastIndexOf('if (hasSingleInstance)'));
    expect(secondInstanceBlock).not.toContain('loadInitialWindow');
    const appReadme = read('src/desktop/app/README.md');
    expect(appReadme).toContain('startup-navigation.ts');
    expect(read('src/desktop/app/startup-navigation.ts')).toContain('did-fail-load');
  });
});
