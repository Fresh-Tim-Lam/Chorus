/**
 * 桌面启动 daemon 的重试/失败诊断 helper（S3-3b-3c）。
 *
 * 桌面壳启动时 ensureDaemon 可能因端口占用、Electron run-as-node 失败、daemon 自身崩溃而失败；
 * 这里做有限次短退避重试（默认 3 次），记录每次 attempt，并把 `.chorus/daemon/chorusd.log`
 * 的脱敏尾部带进最终错误，避免“窗口打开但 daemon 没起来/已经死了”的静默失败。
 */
import { readFileSync } from 'node:fs';
import { daemonLogFile } from './daemon-spawn.js';
import {
  detectDaemon,
  ensureDaemon,
  type DetectedDaemon,
  type EnsureDaemonOptions,
  type EnsuredDaemon,
} from './daemon-control.js';

export interface DaemonStartupAttempt {
  attempt: number;
  ok: boolean;
  durationMs: number;
  error?: string;
}

export interface EnsureDaemonWithRetryOptions extends EnsureDaemonOptions {
  /** 最多尝试次数（默认 3）。 */
  attempts?: number;
  /** 第 n 次失败后的等待 = retryDelayMs * n（默认 600ms）。 */
  retryDelayMs?: number;
  sleepImpl?: (ms: number) => Promise<void>;
  /** 测试注入；默认 ensureDaemon。 */
  ensureImpl?: (options: EnsureDaemonOptions) => Promise<EnsuredDaemon>;
  /** 每次尝试完成回调（记录事件/日志；异常被忽略，不影响 retry）。 */
  onAttempt?: (attempt: DaemonStartupAttempt) => void;
}

export interface EnsuredDaemonWithAttempts extends EnsuredDaemon {
  attempts: DaemonStartupAttempt[];
}

export class DaemonStartupError extends Error {
  readonly attempts: DaemonStartupAttempt[];
  readonly logFile: string;

  constructor(message: string, attempts: DaemonStartupAttempt[], logFile: string, cause?: unknown) {
    super(message);
    this.name = 'DaemonStartupError';
    this.attempts = attempts;
    this.logFile = logFile;
    if (cause !== undefined) (this as { cause?: unknown }).cause = cause;
  }
}

/** 纯 helper：把 detectDaemon 结果归一为 UI/日志可用的健康状态。 */
export function describeDaemonHealth(detected: DetectedDaemon | null): 'healthy' | 'unhealthy' | 'dead' {
  if (!detected) return 'dead';
  if (detected.healthy) return 'healthy';
  return detected.alive ? 'unhealthy' : 'dead';
}

/** 读取 daemon 启动日志尾部（脱敏 sk-/Bearer，最多 maxLines 行），用于失败诊断。 */
export function daemonLogTail(repoRoot: string, maxLines = 20): string {
  try {
    const text = readFileSync(daemonLogFile(repoRoot), 'utf8');
    const lines = text
      .replace(/sk-[A-Za-z0-9_-]{8,}/g, '[redacted-key]')
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [redacted]')
      .split(/\r?\n/)
      .filter((line) => line.trim() !== '');
    if (lines.length === 0) return '(daemon log is empty)';
    return lines.slice(-Math.max(1, maxLines)).join('\n');
  } catch {
    return '(no daemon log yet)';
  }
}

const defaultSleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** 有限次重试 ensureDaemon；全部失败抛 DaemonStartupError（含 attempts + 脱敏日志尾部）。 */
export async function ensureDaemonWithRetry(options: EnsureDaemonWithRetryOptions): Promise<EnsuredDaemonWithAttempts> {
  const maxAttempts = Math.max(1, options.attempts ?? 3);
  const retryDelayMs = Math.max(0, options.retryDelayMs ?? 600);
  const sleepImpl = options.sleepImpl ?? defaultSleep;
  const ensureImpl = options.ensureImpl ?? ensureDaemon;
  const { attempts: _attempts, retryDelayMs: _retryDelayMs, sleepImpl: _sleepImpl, ensureImpl: _ensureImpl, onAttempt, ...ensureOptions } = options;
  const attempts: DaemonStartupAttempt[] = [];
  let lastError: unknown;
  for (let index = 1; index <= maxAttempts; index += 1) {
    const startedAt = Date.now();
    try {
      const ensured = await ensureImpl(ensureOptions);
      const attempt: DaemonStartupAttempt = { attempt: index, ok: true, durationMs: Date.now() - startedAt };
      attempts.push(attempt);
      try {
        onAttempt?.(attempt);
      } catch {
        /* 事件记录失败不影响启动结果 */
      }
      return { ...ensured, attempts };
    } catch (error) {
      lastError = error;
      const attempt: DaemonStartupAttempt = {
        attempt: index,
        ok: false,
        durationMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : String(error),
      };
      attempts.push(attempt);
      try {
        onAttempt?.(attempt);
      } catch {
        /* 事件记录失败不影响重试 */
      }
      if (index < maxAttempts) await sleepImpl(retryDelayMs * index);
    }
  }
  const logFile = daemonLogFile(ensureOptions.workspaceRoot);
  const reason = lastError instanceof Error ? lastError.message : String(lastError);
  throw new DaemonStartupError(
    `chorusd startup failed after ${maxAttempts} attempts: ${reason}\n--- daemon log tail (${logFile}) ---\n${daemonLogTail(ensureOptions.workspaceRoot)}`,
    attempts,
    logFile,
    lastError,
  );
}

/** 仅供测试/诊断：读取健康状态（不发起 ensure）。 */
export async function probeDaemonHealth(workspaceRoot: string): Promise<'healthy' | 'unhealthy' | 'dead'> {
  return describeDaemonHealth(await detectDaemon(workspaceRoot));
}
