/**
 * chorusd 进程控制（S3-3b-1）：pid/health 探测、独立启动、优雅停止、启动恢复。
 *
 * 设计：Electron 壳只做客户端（见 `docs/design/0012-self-iteration-and-daemon-lifetime.md`）：
 * - daemon 状态落盘 `.chorus/daemon/chorusd.pid` + `chorusd.json`（pid/port/url/workspace/version）；
 * - 壳/CLI 通过 `/health` 探测已有健康 daemon 并复用，不重复启动；
 * - 壳关闭不杀 daemon（daemon 由 `node dist/daemon/main.js` 独立运行，detached spawn）；
 * - daemon 重启时把无终态的 `running` command 追加 `failed(interrupted)`，保证不丢、可重试。
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, appendFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
    return info as DaemonInfo;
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
  const healthy = alive ? await probeHealth(info, options) : false;
  return { info, healthy, alive };
}

export interface LaunchDaemonOptions {
  workspaceRoot: string;
  rendererDir: string;
  assetsDir: string;
  version: string;
  appName?: string;
  appId?: string;
  workspaceId?: string;
  port?: number;
  host?: string;
  electronHost?: boolean;
  launcherScript?: string;
  env?: NodeJS.ProcessEnv;
  spawnImpl?: typeof spawn;
}

/** daemon 子进程 env：Electron 宿主要用 run-as-node 才能用 electron.exe 跑 Node 脚本。 */
export function daemonSpawnEnvironment(hostEnv: NodeJS.ProcessEnv, electronHost: boolean): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...hostEnv };
  if (electronHost) env.ELECTRON_RUN_AS_NODE = '1';
  return env;
}

export function defaultLauncherScript(): string {
  return path.join(path.dirname(fileURLToPath(import.meta.url)), 'main.js');
}

export function launchDaemonDetached(options: LaunchDaemonOptions): number {
  const spawnImpl = options.spawnImpl ?? spawn;
  const launcher = options.launcherScript ?? defaultLauncherScript();
  const electronHost = options.electronHost ?? Boolean(process.versions.electron);
  const args = [
    launcher,
    '--foreground',
    '--workspace-root', path.resolve(options.workspaceRoot),
    '--renderer-dir', path.resolve(options.rendererDir),
    '--assets-dir', path.resolve(options.assetsDir),
    '--version', options.version,
    '--app-name', options.appName ?? 'Chorus',
    '--app-id', options.appId ?? 'ai.chorus.desktop',
    '--workspace-id', options.workspaceId ?? 'chorus',
    '--host', options.host ?? DEFAULT_DAEMON_HOST,
    '--port', String(options.port ?? DEFAULT_DAEMON_PORT),
  ];
  const child = spawnImpl(process.execPath, args, {
    cwd: path.resolve(options.workspaceRoot),
    env: daemonSpawnEnvironment(options.env ?? process.env, electronHost),
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  child.unref();
  if (typeof child.pid !== 'number') throw new Error('failed to spawn chorusd (no pid)');
  return child.pid;
}

export interface EnsureDaemonOptions extends Omit<LaunchDaemonOptions, 'spawnImpl'> {
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  spawnImpl?: typeof spawn;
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
  const detected = await detectDaemon(options.workspaceRoot, options);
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
  fetchImpl?: typeof fetch;
}

export interface StopDaemonResult {
  stopped: boolean;
  pid?: number;
  forced?: boolean;
}

/** 读 pid 优雅停止：SIGTERM → 等退出；超时升级 SIGKILL（仍失败则抛错，不静默）。 */
export async function stopDaemon(options: StopDaemonOptions): Promise<StopDaemonResult> {
  const info = readDaemonInfo(options.workspaceRoot);
  if (!info) {
    clearDaemonInfo(options.workspaceRoot);
    return { stopped: false };
  }
  const killImpl = options.killImpl ?? ((pid: number, signal: NodeJS.Signals) => process.kill(pid, signal));
  const timeoutMs = options.timeoutMs ?? 15_000;
  if (!isProcessAlive(info.pid)) {
    clearDaemonInfo(options.workspaceRoot);
    return { stopped: false, pid: info.pid };
  }
  killImpl(info.pid, 'SIGTERM');
  const deadline = Date.now() + timeoutMs;
  while (Date.now() <= deadline) {
    if (!isProcessAlive(info.pid)) {
      clearDaemonInfo(options.workspaceRoot);
      return { stopped: true, pid: info.pid };
    }
    await sleep(120);
  }
  killImpl(info.pid, 'SIGKILL');
  const forceDeadline = Date.now() + 5000;
  while (Date.now() <= forceDeadline) {
    if (!isProcessAlive(info.pid)) {
      clearDaemonInfo(options.workspaceRoot);
      return { stopped: true, pid: info.pid, forced: true };
    }
    await sleep(120);
  }
  throw new Error(`failed to stop chorusd pid=${info.pid}（SIGTERM+SIGKILL 后仍存活）`);
}
