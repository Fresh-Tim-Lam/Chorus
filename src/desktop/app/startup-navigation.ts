/**
 * 首窗导航：daemon URL 规范化、did-fail-load/navigation 诊断、可恢复错误有限重试。
 *
 * ERR_ABORTED(-3) 通常是同一次导航被后续导航取消（例如首载期间 watchdog reload），
 * 不应立刻判定“无法启动”；先确认 daemon healthy，再有限次重试，最终失败才由入口报错。
 */
export interface NavigationWebContentsLike {
  loadURL(url: string): Promise<unknown>;
  on?(event: string, listener: (...args: any[]) => void): unknown;
}

export interface NavigationWindowLike {
  webContents: NavigationWebContentsLike;
}

export interface DaemonEndpointLike {
  pid?: number;
  port: number;
  host?: string;
  url?: string;
}

export interface NavigationFailure {
  code: number;
  description: string;
  validatedURL: string;
  isMainFrame: boolean;
}

export interface NavigationDiagnostics {
  failures: NavigationFailure[];
  events: string[];
  cleanup(): void;
}

export interface LoadInitialWindowOptions {
  window: NavigationWindowLike;
  url: string;
  log?: (message: string) => void;
  ensure?: () => Promise<{ info: DaemonEndpointLike }>;
  attempts?: number;
  retryDelayMs?: number;
  attemptTimeoutMs?: number;
}

export interface InitialWindowLoadResult {
  url: string;
  attempts: number;
  failures: NavigationFailure[];
}

/** 用 daemon 实际 bind 的 host/port 构造 URL，避免 localhost→IPv6 与 127.0.0.1 不一致。 */
export function daemonUrl(info: DaemonEndpointLike): string {
  if (!info || !Number.isInteger(info.port) || info.port <= 0) throw new Error('daemon endpoint has no valid port');
  const host = info.host && info.host !== '0.0.0.0' && info.host !== '::' ? info.host : '127.0.0.1';
  return `http://${host.includes(':') ? `[${host}]` : host}:${info.port}`;
}

/** 可恢复 = 导航被取消/连接类瞬断/超时；URL 非法、证书、文件不存在等仍直接失败。 */
export function isRecoverableNavigationError(error: unknown): boolean {
  const value = error as { code?: unknown; errno?: unknown; message?: unknown } | null;
  const code = typeof value?.code === 'string' ? value.code : '';
  const errno = typeof value?.errno === 'number' ? value.errno : Number.NaN;
  const message = String(value?.message ?? error ?? '');
  if (code === 'ERR_ABORTED' || errno === -3 || /ERR_ABORTED|\(-3\)/.test(message)) return true;
  return /ERR_CONNECTION_(REFUSED|RESET|CLOSED|ABORTED)|ERR_EMPTY_RESPONSE|ERR_NAME_NOT_RESOLVED|ERR_TIMED_OUT|ERR_INTERNET_DISCONNECTED|navigation timeout/i.test(`${code} ${message}`);
}

export function describeNavigationError(error: unknown): { code: number; message: string; recoverable: boolean } {
  const value = error as { errno?: unknown; message?: unknown; code?: unknown } | null;
  const code = typeof value?.errno === 'number' ? value.errno : -1;
  const message = String(value?.message ?? value?.code ?? error ?? 'navigation failed');
  return { code, message, recoverable: isRecoverableNavigationError(error) };
}

function eventText(url: unknown, extra = ''): string {
  const value = String(url ?? '');
  return `${value}${extra ? ` ${extra}` : ''}`;
}

/** 只把 stdio 管道被关闭（EPIPE）判为可忽略的日志故障；其它异常照常抛出，不得掩盖真实缺陷。 */
export function isBrokenPipeError(error: unknown): boolean {
  const value = error as { code?: unknown; errno?: unknown; message?: unknown } | null;
  if (!value || typeof value !== 'object') return false;
  if (value.code === 'EPIPE' || value.errno === 'EPIPE') return true;
  return /EPIPE|broken pipe/i.test(String(value.message ?? ''));
}

/** 诊断写入注入 sink；EPIPE 时静默失败，绝不冒泡到 WebContents 事件循环或导航重试流程。 */
export function writeDiagnostic(log: (message: string) => void, message: string): void {
  try {
    log(message);
  } catch (error) {
    if (!isBrokenPipeError(error)) throw error;
  }
}

/** 绑定日志；返回的 failures 是主 frame 的 did-fail-load 记录，供最终错误信息使用。 */
export function attachNavigationDiagnostics(window: NavigationWindowLike, log: (message: string) => void = () => undefined): NavigationDiagnostics {
  const webContents = window.webContents;
  const failures: NavigationFailure[] = [];
  const events: string[] = [];
  const listeners: Array<[string, (...args: any[]) => void]> = [];
  const record = (event: string, message: string): void => {
    const line = `[chorus-desktop] nav ${event}: ${message}`;
    // 诊断先落到内存，再写可能已损坏的 stdio sink：管道断了也不能丢真实导航证据。
    events.push(line);
    writeDiagnostic(log, line);
  };
  const add = (event: string, listener: (...args: any[]) => void): void => {
    if (typeof webContents.on !== 'function') return;
    webContents.on(event, listener);
    listeners.push([event, listener]);
  };
  add('did-start-navigation', (_event, url, isInPlace, isMainFrame) => record('start', eventText(url, `inPlace=${Boolean(isInPlace)} main=${Boolean(isMainFrame)}`)));
  add('did-navigate', (_event, url, httpResponseCode, httpStatusText) => record('navigate', eventText(url, `status=${String(httpResponseCode)} ${String(httpStatusText ?? '')}`)));
  add('did-finish-load', () => record('finish-load', 'ok'));
  add('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    const failure: NavigationFailure = { code: Number(errorCode), description: String(errorDescription ?? ''), validatedURL: String(validatedURL ?? ''), isMainFrame: Boolean(isMainFrame) };
    if (failure.isMainFrame) failures.push(failure);
    record('fail-load', `code=${failure.code} ${failure.description} url=${failure.validatedURL} main=${failure.isMainFrame}`);
  });
  add('render-process-gone', (_event, details) => record('render-process-gone', `reason=${String((details as { reason?: unknown } | undefined)?.reason ?? 'unknown')}`));
  return {
    failures,
    events,
    cleanup() {
      const off = (webContents as { removeListener?: (event: string, listener: (...args: any[]) => void) => void }).removeListener;
      if (typeof off !== 'function') return;
      for (const [event, listener] of listeners) off.call(webContents, event, listener);
      listeners.length = 0;
    },
  };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const error = new Error(`navigation timeout after ${timeoutMs}ms`);
      (error as Error & { code: string }).code = 'ERR_TIMED_OUT';
      reject(error);
    }, timeoutMs);
    promise.then((value) => { clearTimeout(timer); resolve(value); }, (error: unknown) => { clearTimeout(timer); reject(error); });
  });
}

export class NavigationStartupError extends Error {
  readonly url: string;
  readonly attempts: number;
  readonly code: number;
  readonly failures: NavigationFailure[];

  constructor(url: string, attempts: number, last: { code: number; message: string }, failures: NavigationFailure[]) {
    super(`Chorus 无法加载 ${url}（尝试 ${attempts} 次）：${last.message}`);
    this.name = 'NavigationStartupError';
    this.url = url;
    this.attempts = attempts;
    this.code = last.code;
    this.failures = failures;
  }
}

/** 首次加载：可恢复错误先 ensure daemon healthy，再重试；失败抛出带诊断的 NavigationStartupError。 */
export async function loadInitialWindow(options: LoadInitialWindowOptions): Promise<InitialWindowLoadResult> {
  const log = options.log ?? (() => undefined);
  const attempts = Math.max(1, options.attempts ?? 3);
  const retryDelayMs = Math.max(0, options.retryDelayMs ?? 700);
  const attemptTimeoutMs = Math.max(1000, options.attemptTimeoutMs ?? 8000);
  const diagnostics = attachNavigationDiagnostics(options.window, log);
  let currentUrl = options.url;
  let last = { code: -1, message: 'not attempted' };
  let attempted = 0;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    attempted = attempt;
    writeDiagnostic(log, `[chorus-desktop] load attempt ${attempt}/${attempts}: ${currentUrl}`);
    try {
      await withTimeout(options.window.webContents.loadURL(currentUrl), attemptTimeoutMs);
      writeDiagnostic(log, `[chorus-desktop] load ok attempt=${attempt} url=${currentUrl} failures=${diagnostics.failures.length}`);
      return { url: currentUrl, attempts: attempt, failures: diagnostics.failures };
    } catch (error) {
      const described = describeNavigationError(error);
      last = { code: described.code, message: described.message };
      writeDiagnostic(log, `[chorus-desktop] load failed attempt=${attempt}/${attempts} code=${described.code} recoverable=${described.recoverable} url=${currentUrl}: ${described.message}`);
      if (!described.recoverable || attempt >= attempts) break;
      if (options.ensure) {
        try {
          const ensured = await options.ensure();
          const nextUrl = daemonUrl(ensured.info);
          if (nextUrl !== currentUrl) writeDiagnostic(log, `[chorus-desktop] daemon endpoint changed during retry: ${currentUrl} -> ${nextUrl}`);
          currentUrl = nextUrl;
        } catch (ensureError) {
          writeDiagnostic(log, `[chorus-desktop] daemon ensure failed before retry: ${ensureError instanceof Error ? ensureError.message : String(ensureError)}`);
        }
      }
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }
  throw new NavigationStartupError(currentUrl, attempted, last, diagnostics.failures);
}
