/**
 * chorusd supervisor 控制逻辑（S3-3b-3a）：状态文件、单实例锁、指数退避、计划停止。
 *
 * supervisor 本身是极小进程（`scripts/chorusd-supervisor.mjs`）：
 * - 启动 `dist/daemon/main.js --foreground`，非计划退出按 500ms→1s→2s→…上限 10s 重启；
 * - 计划停止（`daemon:stop` / `supervisor:stop`）通过 `.chorus/daemon/planned-stop` 文件通知，
 *   supervisor 调 `daemon --stop` 优雅 drain 后退出，不自动复活；
 * - 单实例：`.chorus/daemon/supervisor.lock` 排他创建 + pid 存活检查，避免双 supervisor。
 *
 * 本模块不依赖 daemon-control（避免循环 import）；daemon-control 的 stopDaemon 在 supervisor
 * 运行时调用本模块的 `delegateStopToSupervisor()`。
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const SUPERVISOR_SCHEMA = 'chorus/daemon-supervisor/v1';
export const SUPERVISOR_BACKOFF_BASE_MS = 500;
export const SUPERVISOR_MAX_BACKOFF_MS = 10_000;

export interface SupervisorLastExit {
  code: number | null;
  signal: string | null;
  at: string;
  planned: boolean;
}

export interface SupervisorInfo {
  schema: typeof SUPERVISOR_SCHEMA;
  pid: number;
  startedAt: string;
  updatedAt: string;
  state: 'running' | 'stopping';
  workspaceRoot: string;
  daemonScript: string;
  daemonPid: number | null;
  restarts: number;
  lastExit: SupervisorLastExit | null;
}

export interface SupervisorPaths {
  dir: string;
  info: string;
  lock: string;
  plannedStop: string;
  log: string;
}

export function supervisorPaths(workspaceRoot: string): SupervisorPaths {
  const dir = path.join(path.resolve(workspaceRoot), '.chorus', 'daemon');
  return {
    dir,
    info: path.join(dir, 'supervisor.json'),
    lock: path.join(dir, 'supervisor.lock'),
    plannedStop: path.join(dir, 'planned-stop'),
    log: path.join(dir, 'supervisor.log'),
  };
}

export function isProcessAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/** 指数退避：500ms, 1s, 2s, 4s, 8s, 10s, 10s…（attempt 从 0 开始）。 */
export function computeBackoffDelay(attempt: number, baseMs = SUPERVISOR_BACKOFF_BASE_MS, capMs = SUPERVISOR_MAX_BACKOFF_MS): number {
  const safeAttempt = Math.max(0, Math.trunc(attempt));
  return Math.min(baseMs * 2 ** Math.min(safeAttempt, 8), capMs);
}

export function readSupervisorInfo(workspaceRoot: string): SupervisorInfo | null {
  try {
    const value: unknown = JSON.parse(readFileSync(supervisorPaths(workspaceRoot).info, 'utf8'));
    if (typeof value !== 'object' || value === null) return null;
    const info = value as Partial<SupervisorInfo>;
    if (info.schema !== SUPERVISOR_SCHEMA || typeof info.pid !== 'number' || typeof info.startedAt !== 'string') return null;
    return {
      schema: SUPERVISOR_SCHEMA,
      pid: info.pid,
      startedAt: info.startedAt,
      updatedAt: typeof info.updatedAt === 'string' ? info.updatedAt : info.startedAt,
      state: info.state === 'stopping' ? 'stopping' : 'running',
      workspaceRoot: typeof info.workspaceRoot === 'string' ? info.workspaceRoot : '',
      daemonScript: typeof info.daemonScript === 'string' ? info.daemonScript : '',
      daemonPid: typeof info.daemonPid === 'number' ? info.daemonPid : null,
      restarts: typeof info.restarts === 'number' ? info.restarts : 0,
      lastExit: typeof info.lastExit === 'object' && info.lastExit !== null ? (info.lastExit as SupervisorLastExit) : null,
    };
  } catch {
    return null;
  }
}

export function writeSupervisorInfo(workspaceRoot: string, info: SupervisorInfo): void {
  const paths = supervisorPaths(workspaceRoot);
  mkdirSync(paths.dir, { recursive: true });
  const temporary = `${paths.info}.${process.pid}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(info, null, 2)}\n`);
  renameSync(temporary, paths.info);
}

export function clearSupervisorInfo(workspaceRoot: string): void {
  const paths = supervisorPaths(workspaceRoot);
  for (const file of [paths.info, `${paths.info}.${process.pid}.tmp`]) rmSync(file, { force: true });
}

export interface SupervisorLockResult {
  acquired: boolean;
  existingPid?: number;
}

/** 排他锁：`.chorus/daemon/supervisor.lock`（wx）；持有者已死则视为 stale 并接管。 */
export function acquireSupervisorLock(workspaceRoot: string, pid = process.pid): SupervisorLockResult {
  const paths = supervisorPaths(workspaceRoot);
  mkdirSync(paths.dir, { recursive: true });
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      writeFileSync(paths.lock, `${JSON.stringify({ pid, startedAt: new Date().toISOString() })}\n`, { flag: 'wx' });
      return { acquired: true };
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code !== 'EEXIST') throw error;
      const existing = readLockPid(workspaceRoot);
      if (existing !== null && isProcessAlive(existing)) return { acquired: false, existingPid: existing };
      rmSync(paths.lock, { force: true }); // stale lock，接管
    }
  }
  return { acquired: false };
}

function readLockPid(workspaceRoot: string): number | null {
  try {
    const value: unknown = JSON.parse(readFileSync(supervisorPaths(workspaceRoot).lock, 'utf8'));
    return typeof value === 'object' && value !== null && typeof (value as { pid?: unknown }).pid === 'number' ? (value as { pid: number }).pid : null;
  } catch {
    return null;
  }
}

export function releaseSupervisorLock(workspaceRoot: string, pid = process.pid): void {
  if (readLockPid(workspaceRoot) === pid) rmSync(supervisorPaths(workspaceRoot).lock, { force: true });
}

/** 计划停止请求文件：daemon:stop / supervisor:stop 写入，supervisor 轮询到后 drain 且不重启。 */
export function requestSupervisorStop(workspaceRoot: string, reason = 'daemon-stop'): void {
  const paths = supervisorPaths(workspaceRoot);
  mkdirSync(paths.dir, { recursive: true });
  writeFileSync(paths.plannedStop, `${JSON.stringify({ ts: new Date().toISOString(), reason, byPid: process.pid })}\n`);
}

export function isSupervisorStopRequested(workspaceRoot: string): boolean {
  return existsSync(supervisorPaths(workspaceRoot).plannedStop);
}

export function clearSupervisorStopRequest(workspaceRoot: string): void {
  rmSync(supervisorPaths(workspaceRoot).plannedStop, { force: true });
}

export function isSupervisorAlive(workspaceRoot: string): boolean {
  const info = readSupervisorInfo(workspaceRoot);
  return info !== null && isProcessAlive(info.pid);
}

export function appendSupervisorLog(workspaceRoot: string, event: Record<string, unknown>): void {
  try {
    const dir = supervisorPaths(workspaceRoot).dir;
    mkdirSync(dir, { recursive: true });
    appendFileSync(supervisorPaths(workspaceRoot).log, `${JSON.stringify({ ts: new Date().toISOString(), ...event })}\n`);
  } catch {
    /* 日志失败不影响 supervisor 生命周期 */
  }
}

/** supervisor 启动 daemon 的 argv（不含 node 可执行文件）。 */
export function buildDaemonArgs(options: { daemonScript: string; workspaceRoot: string; drainTimeoutMs?: number }): string[] {
  return [
    path.resolve(options.daemonScript),
    '--foreground',
    '--workspace-root', path.resolve(options.workspaceRoot),
    '--drain-timeout', String(Math.max(0, Math.round((options.drainTimeoutMs ?? 30_000) / 1000))),
  ];
}

export interface DelegateStopResult {
  delegated: boolean;
  stopped?: boolean;
  supervisorPid?: number;
  daemonPid?: number | null;
  waitedMs?: number;
}

/**
 * `daemon:stop` 在 supervisor 运行时通过它停止：写 planned-stop，等 supervisor 退出（supervisor
 * 会先 drain daemon）。没有 supervisor 时返回 `{delegated:false}`，调用方保持原行为。
 */
export async function delegateStopToSupervisor(options: { workspaceRoot: string; timeoutMs?: number; pollMs?: number }): Promise<DelegateStopResult> {
  const info = readSupervisorInfo(options.workspaceRoot);
  if (!info || !isProcessAlive(info.pid)) return { delegated: false };
  const started = Date.now();
  requestSupervisorStop(options.workspaceRoot, 'daemon-stop');
  const deadline = started + (options.timeoutMs ?? 60_000);
  while (Date.now() <= deadline) {
    if (!isProcessAlive(info.pid)) {
      clearSupervisorInfo(options.workspaceRoot);
      clearSupervisorStopRequest(options.workspaceRoot);
      return { delegated: true, stopped: true, supervisorPid: info.pid, daemonPid: info.daemonPid, waitedMs: Date.now() - started };
    }
    await new Promise((resolve) => setTimeout(resolve, options.pollMs ?? 200));
  }
  return { delegated: true, stopped: false, supervisorPid: info.pid, daemonPid: info.daemonPid, waitedMs: Date.now() - started };
}
