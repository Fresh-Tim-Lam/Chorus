/**
 * 桌面壳的 daemon 启动/看护/关闭日志（S3-3b-3c）。
 *
 * 从 `src/desktop/main.ts` 抽出，保证 main 不膨胀、逻辑可单测：
 * - `startDesktopDaemon`：启动重试 3 次，每次写日志 + `artifacts/s3-daemon/daemon-events.jsonl`；
 *   全部失败抛 DaemonStartupError（含脱敏 daemon 日志尾部），main 不创建假可用窗口。
 * - `createDaemonWatchdog`：窗口打开后每 2.5s detectDaemon；died/unhealthy 时在页面注入离线 banner、
 *   尝试 ensureDaemon 重启/重连（URL 变化 loadURL，否则 reload），失败指数退避，不静默。
 * - `logShellCloseDaemonState`：关闭壳时 detect 后如实写 alive/dead，不固定 “keeps running”。
 * 生命周期不变：关闭壳不主动停 daemon。
 */
import { appendDaemonEvent } from '../daemon/daemon-recovery.js';
import {
  detectDaemon,
  type DaemonInfo,
  type DetectedDaemon,
  type EnsureDaemonOptions,
} from '../daemon/daemon-control.js';
import {
  DaemonStartupError,
  describeDaemonHealth,
  ensureDaemonWithRetry,
  type EnsureDaemonWithRetryOptions,
  type EnsuredDaemonWithAttempts,
} from '../daemon/daemon-startup.js';

export interface DesktopAppOptions {
  /** 仓库根 = 工作区根。 */
  appRoot: string;
  rendererDir: string;
  assetsDir: string;
  version: string;
  appName: string;
  appId: string;
  workspaceId: string;
  electronHost: boolean;
  log: (message: string) => void;
}

export const STARTUP_ATTEMPTS = 3;
const WATCHDOG_INTERVAL_MS = 2500;

/** main.ts 的 app 身份/路径默认值（避免 main 重复构造长对象）。 */
export function createDesktopAppOptions(options: {
  appRoot: string;
  rendererDir: string;
  assetsDir: string;
  version: string;
  log: (message: string) => void;
}): DesktopAppOptions {
  return {
    ...options,
    appName: 'Chorus',
    appId: 'ai.chorus.desktop',
    workspaceId: 'chorus',
    electronHost: Boolean(process.versions.electron),
  };
}

export function buildDesktopEnsureOptions(options: DesktopAppOptions): EnsureDaemonOptions {
  return {
    workspaceRoot: options.appRoot,
    rendererDir: options.rendererDir,
    assetsDir: options.assetsDir,
    version: options.version,
    appName: options.appName,
    appId: options.appId,
    workspaceId: options.workspaceId,
    electronHost: options.electronHost,
    log: options.log,
  };
}

function recordEvent(options: DesktopAppOptions, event: Record<string, unknown>): void {
  appendDaemonEvent(options.appRoot, event);
}

function shorten(value: unknown, max = 500): string {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').slice(0, max);
}

/** 桌面启动：有限重试 + 每次日志/事件；全部失败抛 DaemonStartupError。 */
export async function startDesktopDaemon(options: DesktopAppOptions): Promise<EnsuredDaemonWithAttempts> {
  const retryOptions: EnsureDaemonWithRetryOptions = {
    ...buildDesktopEnsureOptions(options),
    attempts: STARTUP_ATTEMPTS,
    retryDelayMs: 600,
    onAttempt: (attempt) => {
      options.log(`[chorus-desktop] startup attempt ${attempt.attempt}/${STARTUP_ATTEMPTS} ${attempt.ok ? 'ok' : 'failed'} (${attempt.durationMs}ms)`);
      recordEvent(options, {
        event: 'desktop-startup-attempt',
        attempt: attempt.attempt,
        ok: attempt.ok,
        durationMs: attempt.durationMs,
        ...(attempt.error === undefined ? {} : { error: shorten(attempt.error) }),
      });
    },
  };
  try {
    const ensured = await ensureDaemonWithRetry(retryOptions);
    recordEvent(options, { event: 'desktop-startup-ok', pid: ensured.info.pid, port: ensured.info.port, reused: ensured.reused, spawned: ensured.spawned, attempts: ensured.attempts.length });
    return ensured;
  } catch (error) {
    const failure = error instanceof DaemonStartupError ? error : new DaemonStartupError(String((error as { message?: unknown })?.message ?? error), [], '', error);
    recordEvent(options, { event: 'desktop-startup-failed', attempts: failure.attempts.length, error: shorten(failure.message, 800) });
    throw failure;
  }
}

export interface ShellWindowLike {
  webContents: {
    executeJavaScript(code: string, userGesture?: boolean): Promise<unknown>;
    reload(): void;
    loadURL(url: string): Promise<unknown>;
  };
}

export type WatchdogState = 'online' | 'offline';

export interface WatchdogOptions extends DesktopAppOptions {
  window: ShellWindowLike;
  initialUrl: string;
  intervalMs?: number;
  /** 测试注入。 */
  detectImpl?: (workspaceRoot: string) => Promise<DetectedDaemon | null>;
  ensureImpl?: (options: EnsureDaemonWithRetryOptions) => Promise<EnsuredDaemonWithAttempts>;
  now?: () => number;
}

export interface DaemonWatchdog {
  checkNow(): Promise<void>;
  stop(): void;
  getState(): WatchdogState;
}

function offlineBannerScript(reason: string, detail: string): string {
  return `(() => {
  const pill = document.querySelector('[data-testid="connection-pill"]');
  if (pill) { pill.textContent = 'daemon 离线 · 正在重连…'; pill.classList.remove('pill-ok'); pill.classList.add('pill-bad'); }
  let banner = document.querySelector('[data-testid="daemon-offline-banner"]');
  if (!banner) {
    banner = document.createElement('div');
    banner.setAttribute('data-testid', 'daemon-offline-banner');
    banner.className = 'banner banner-warn';
    banner.style.margin = '12px 24px';
    const root = document.querySelector('#screen-root');
    if (root && root.parentElement) root.parentElement.insertBefore(banner, root);
    else document.body.prepend(banner);
  }
  banner.textContent = ${JSON.stringify(`daemon 离线：${reason}${detail === '' ? '' : `（${detail}）`}。正在尝试重连，页面会自动恢复。`)}; 
})()`;
}

function onlineScript(port: number): string {
  return `(() => {
  const pill = document.querySelector('[data-testid="connection-pill"]');
  if (pill) { pill.textContent = 'connected · localhost:${port}'; pill.classList.add('pill-ok'); pill.classList.remove('pill-bad'); }
  document.querySelector('[data-testid="daemon-offline-banner"]')?.remove();
})()`;
}

/** 运行期 watchdog：定期 detect；离线时页面可见 + 有限重启/重连。 */
export function createDaemonWatchdog(options: WatchdogOptions): DaemonWatchdog {
  const intervalMs = options.intervalMs ?? WATCHDOG_INTERVAL_MS;
  const now = options.now ?? Date.now;
  const detect = options.detectImpl ?? ((root: string) => detectDaemon(root));
  const ensure = options.ensureImpl ?? ((retry: EnsureDaemonWithRetryOptions) => ensureDaemonWithRetry(retry));
  const execute = (code: string): Promise<unknown> => options.window.webContents.executeJavaScript(code, true).catch(() => undefined);
  let state: WatchdogState = 'online';
  let stopped = false;
  let busy = false;
  let failures = 0;
  let nextAttemptAt = 0;
  let currentUrl = options.initialUrl;
  let timer: ReturnType<typeof setInterval> | null = null;

  async function markOffline(reason: string, detail = ''): Promise<void> {
    if (state !== 'offline') {
      state = 'offline';
      options.log(`[chorus-desktop] watchdog: daemon ${reason}; showing offline state`);
      recordEvent(options, { event: 'desktop-watchdog-offline', reason, detail: shorten(detail) });
    }
    await execute(offlineBannerScript(reason, detail));
  }

  async function markOnline(info: DaemonInfo): Promise<void> {
    state = 'online';
    await execute(onlineScript(info.port));
    options.log(`[chorus-desktop] watchdog: daemon online pid=${info.pid} url=${info.url}`);
    recordEvent(options, { event: 'desktop-watchdog-online', pid: info.pid, port: info.port });
  }

  async function reconnect(): Promise<void> {
    if (busy || stopped) return;
    const current = now();
    if (current < nextAttemptAt) return;
    busy = true;
    options.log('[chorus-desktop] watchdog: trying to restart/reconnect chorusd…');
    try {
      const ensured = await ensure({ ...buildDesktopEnsureOptions(options), attempts: 2, retryDelayMs: 500, log: options.log });
      const previousUrl = currentUrl;
      currentUrl = ensured.info.url;
      failures = 0;
      nextAttemptAt = 0;
      recordEvent(options, { event: 'desktop-watchdog-recovered', pid: ensured.info.pid, port: ensured.info.port, url: ensured.info.url });
      if (previousUrl !== currentUrl) await options.window.webContents.loadURL(currentUrl);
      else options.window.webContents.reload();
      await new Promise((resolve) => setTimeout(resolve, 500));
      await markOnline(ensured.info);
    } catch (error) {
      failures += 1;
      const backoff = Math.min(30_000, intervalMs * 2 ** Math.min(failures, 4));
      nextAttemptAt = now() + backoff;
      const message = error instanceof Error ? error.message : String(error);
      options.log(`[chorus-desktop] watchdog: restart failed (${shorten(message, 300)}); retry in ${backoff}ms`);
      recordEvent(options, { event: 'desktop-watchdog-restart-failed', attempt: failures, backoffMs: backoff, error: shorten(message) });
    } finally {
      busy = false;
    }
  }

  async function checkNow(): Promise<void> {
    if (busy || stopped) return;
    let detected: DetectedDaemon | null;
    try {
      detected = await detect(options.appRoot);
    } catch {
      detected = null;
    }
    const health = describeDaemonHealth(detected);
    if (health === 'healthy' && detected !== null) {
      if (state === 'offline') await markOnline(detected.info);
      return;
    }
    await markOffline(health === 'dead' ? '进程已退出' : '健康检查失败', health === 'dead' ? '' : 'daemon 进程在但 /health 不正常');
    await reconnect();
  }

  timer = setInterval(() => void checkNow(), intervalMs);
  timer.unref?.();
  return {
    checkNow,
    stop(): void {
      stopped = true;
      if (timer !== null) clearInterval(timer);
      timer = null;
    },
    getState(): WatchdogState {
      return state;
    },
  };
}

/** 关闭壳时只探测、不清 daemon：如实日志 alive/dead。 */
export async function logShellCloseDaemonState(options: {
  appRoot: string;
  log: (message: string) => void;
  detectImpl?: (workspaceRoot: string) => Promise<DetectedDaemon | null>;
}): Promise<{ health: 'healthy' | 'unhealthy' | 'dead'; pid?: number }> {
  const detect = options.detectImpl ?? ((root: string) => detectDaemon(root));
  let detected: DetectedDaemon | null = null;
  try {
    detected = await detect(options.appRoot);
  } catch {
    detected = null;
  }
  const health = describeDaemonHealth(detected);
  const pid = detected?.info.pid;
  options.log(`[chorus-desktop] shell closed; chorusd ${health === 'healthy' ? 'alive' : 'dead'}${pid === undefined ? '' : ` pid=${pid}`}${health === 'unhealthy' ? ' (unhealthy)' : ''}`);
  appendDaemonEvent(options.appRoot, { event: 'desktop-shell-closed', daemon: health === 'healthy' ? 'alive' : 'dead', health, ...(pid === undefined ? {} : { pid }) });
  return { health, pid };
}

/** 兼容导出：给 main 启动错误拼明确信息用。 */
export { DaemonStartupError };
