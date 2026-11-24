/** chorusd 进程控制：pid/health 探测、独立启动、优雅停止、启动恢复、陈旧构建升级。 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { launchDaemonDetached, type LaunchDaemonOptions } from './daemon-spawn.js';
import { currentBuildFingerprint } from './build/fingerprint.js';

export { appendDaemonLog, daemonLogFile, daemonSpawnEnvironment, defaultLauncherScript, launchDaemonDetached } from './daemon-spawn.js';
export type { LaunchDaemonOptions } from './daemon-spawn.js';

export const DAEMON_SCHEMA = 'chorus/daemon/v1';
export const DAEMON_HEALTH_BODY = 'chorus-desktop-ok';
export const DEFAULT_DAEMON_PORT = 5178;
export const DEFAULT_DAEMON_HOST = '127.0.0.1';

export interface DaemonInfo {
  schema: typeof DAEMON_SCHEMA;
  pid: number;
  port: number;
  host: string;
  url: string;
  workspaceRoot: string;
  rendererDir: string;
  assetsDir: string;
  version: string;
  appName: string;
  appId: string;
  workspaceId: string;
  platform: string;
  startedAt: string;
  /** S3-3b-2：SIGTERM 后等待 running command 的毫秒上限；stopDaemon 据此决定 SIGKILL 前的等待。 */
  drainTimeoutMs?: number;
  /** D-167：关键 dist 文件身份；用于识别“健康但陈旧”的 daemon。 */
  buildFingerprint?: string;
}

export interface DaemonPaths {
  dir: string;
  pidFile: string;
  infoFile: string;
  eventsFile: string;
}

export function daemonPaths(workspaceRoot: string): DaemonPaths {
  const dir = path.join(path.resolve(workspaceRoot), '.chorus', 'daemon');
  return {
    dir,
    pidFile: path.join(dir, 'chorusd.pid'),
    infoFile: path.join(dir, 'chorusd.json'),
    eventsFile: path.join(dir, 'daemon-events.jsonl'),
  };
}

export function readDaemonInfo(workspaceRoot: string): DaemonInfo | null {
  try {
    const value: unknown = JSON.parse(readFileSync(daemonPaths(workspaceRoot).infoFile, 'utf8'));
    if (typeof value !== 'object' || value === null) return null;
    const info = value as Partial<DaemonInfo>;
    if (info.schema !== DAEMON_SCHEMA || typeof info.pid !== 'number' || typeof info.port !== 'number' || typeof info.url !== 'string') return null;
    return { ...(info as DaemonInfo), url: `http://${!info.host || info.host === '0.0.0.0' ? DEFAULT_DAEMON_HOST : info.host.includes(':') ? `[${info.host}]` : info.host}:${info.port}` };
  } catch {
    return null;
  }
}

export function writeDaemonInfo(workspaceRoot: string, info: DaemonInfo): void {
  const paths = daemonPaths(workspaceRoot);
  mkdirSync(paths.dir, { recursive: true });
  const temporary = `${paths.infoFile}.${process.pid}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(info, null, 2)}\n`);
  renameSync(temporary, paths.infoFile);
  writeFileSync(paths.pidFile, `${info.pid}\n`);
}

export function clearDaemonInfo(workspaceRoot: string): void {
  const paths = daemonPaths(workspaceRoot);
  for (const file of [paths.infoFile, paths.pidFile, `${paths.infoFile}.${process.pid}.tmp`]) rmSync(file, { force: true });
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

export interface MyOptions {
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

async function probeHealth(info: DaemonInfo, options: MyOptions = {}): Promise<boolean> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 2000);
  try {
    const response = await fetchImpl(`${info.url}/health`, { signal: controller.signal });
    if (!response.ok) return false;
    return (await response.text()).trim() === DAEMON_HEALTH_BODY;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export interface DetectedDaemon {
  info: DaemonInfo;
  healthy: boolean;
  alive: boolean;
}

export async function detectDaemon(workspaceRoot: string, options: MyOptions = {}): Promise<DetectedDaemon | null> {
  const info = readDaemonInfo(workspaceRoot);
  if (!info) return null;
  const alive = isProcessAlive(info.pid);
  // A stale pid check must not make a healthy loopback daemon invisible: Electron's
  // process.kill(pid, 0) can disagree with the daemon's own pid, and that mismatch
  // caused a second daemon to spawn on the next port. Health is the authority.
  const healthy = await probeHealth(info, options);
  return { info, healthy, alive };
}

export interface EnsureDaemonOptions extends Omit<LaunchDaemonOptions, 'spawnImpl'> {
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  spawnImpl?: typeof spawn;
  killImpl?: (pid: number, signal: NodeJS.Signals) => void;
  isAliveImpl?: (pid: number) => boolean;
  log?: (message: string) => void;
}

export interface EnsuredDaemon {
  info: DaemonInfo;
  reused: boolean;
  spawned: boolean;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForHealthy(workspaceRoot: string, options: MyOptions, timeoutMs: number): Promise<DaemonInfo> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() <= deadline) {
    const detected = await detectDaemon(workspaceRoot, options);
    if (detected?.healthy) return detected.info;
    await sleep(120);
  }
  throw new Error(`chorusd did not become healthy within ${timeoutMs}ms（看 .chorus/daemon/ 与 artifacts/s3-daemon/）`);
}

/** 探测并复用健康 daemon；没有则 detached spawn 一个并等 health。 */
export async function ensureDaemon(options: EnsureDaemonOptions): Promise<EnsuredDaemon> {
  const log = options.log ?? ((message: string) => console.log(message));
  let detected = await detectDaemon(options.workspaceRoot, options);
  const expectedFingerprint = currentBuildFingerprint(options.workspaceRoot);
  if (detected?.healthy && expectedFingerprint && detected.info.buildFingerprint !== expectedFingerprint) {
    log(`[chorusd] stale daemon pid=${detected.info.pid}: buildFingerprint=${detected.info.buildFingerprint ?? '<missing>'} expected=${expectedFingerprint}; draining before upgrade`);
    await stopDaemon({ workspaceRoot: options.workspaceRoot, fetchImpl: options.fetchImpl, killImpl: options.killImpl, isAliveImpl: options.isAliveImpl });
    clearDaemonInfo(options.workspaceRoot);
    detected = null;
  }
  if (detected?.healthy) {
    if (detected.info.workspaceRoot !== path.resolve(options.workspaceRoot)) {
      throw new Error(`daemon at ${detected.info.url} belongs to another workspace: ${detected.info.workspaceRoot}`);
    }
    log(`[chorusd] reusing healthy daemon pid=${detected.info.pid} url=${detected.info.url}`);
    return { info: detected.info, reused: true, spawned: false };
  }
  if (detected && detected.alive) {
    log(`[chorusd] daemon pid=${detected.info.pid} alive but unhealthy; waiting for health`);
    const info = await waitForHealthy(options.workspaceRoot, options, options.timeoutMs ?? 15_000).catch(() => {
      throw new Error(`daemon pid=${detected.info.pid} is alive but unhealthy; stop it with daemon:stop`);
    });
    return { info, reused: true, spawned: false };
  }
  if (detected) clearDaemonInfo(options.workspaceRoot);
  const pid = launchDaemonDetached({ ...options, spawnImpl: options.spawnImpl });
  log(`[chorusd] spawned daemon pid=${pid}, waiting for health`);
  const info = await waitForHealthy(options.workspaceRoot, options, options.timeoutMs ?? 30_000);
  if (info.pid !== pid) log(`[chorusd] warning: spawned pid=${pid} but pid file reports ${info.pid}`);
  return { info, reused: false, spawned: true };
}

export interface StopDaemonOptions {
  workspaceRoot: string;
  timeoutMs?: number;
  killImpl?: (pid: number, signal: NodeJS.Signals) => void;
  isAliveImpl?: (pid: number) => boolean;
  fetchImpl?: typeof fetch;
}

export interface StopDaemonResult {
  stopped: boolean;
  pid?: number;
  forced?: boolean;
}

/** 读 pid 优雅停止：SIGTERM → 等 daemon 自己 drain（等待 > drainTimeout，绝不在 drain 中 SIGKILL）→ 超时升级 SIGKILL。 */
export async function stopDaemon(options: StopDaemonOptions): Promise<StopDaemonResult> {
  const info = readDaemonInfo(options.workspaceRoot);
  if (!info) {
    clearDaemonInfo(options.workspaceRoot);
    return { stopped: false };
  }
  const killImpl = options.killImpl ?? ((pid: number, signal: NodeJS.Signals) => process.kill(pid, signal));
  const drainTimeoutMs = typeof info.drainTimeoutMs === 'number' ? info.drainTimeoutMs : 30_000;
  // 默认等 drain 完成 + 15s 收尾余量；显式 timeoutMs 仅测试/诊断用。
  const timeoutMs = options.timeoutMs ?? Math.max(15_000, drainTimeoutMs + 15_000);
  const isAlive = options.isAliveImpl ?? isProcessAlive;
  if (!isAlive(info.pid)) {
    clearDaemonInfo(options.workspaceRoot);
    return { stopped: false, pid: info.pid };
  }
  // Windows 上外部 SIGTERM 不会触发 daemon 的 JS handler：优先用 HTTP drain 请求
  // （daemon 主进程执行真正的 SIGTERM 等价 drain 流程，且 stop 等待时间 > drain timeout）。
  let drainRequested = false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    try {
      const response = await fetch(`${info.url}/api/daemon/drain`, { method: 'POST', signal: controller.signal });
      drainRequested = response.ok;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    drainRequested = false;
  }
  if (!drainRequested) killImpl(info.pid, 'SIGTERM');
  const deadline = Date.now() + timeoutMs;
  while (Date.now() <= deadline) {
    if (!isAlive(info.pid)) {
      clearDaemonInfo(options.workspaceRoot);
      return { stopped: true, pid: info.pid };
    }
    await sleep(120);
  }
  killImpl(info.pid, 'SIGKILL');
  const forceDeadline = Date.now() + 5000;
  while (Date.now() <= forceDeadline) {
    if (!isAlive(info.pid)) {
      clearDaemonInfo(options.workspaceRoot);
      return { stopped: true, pid: info.pid, forced: true };
    }
    await sleep(120);
  }
  throw new Error(`failed to stop chorusd pid=${info.pid}（SIGTERM+SIGKILL 后仍存活）`);
}
