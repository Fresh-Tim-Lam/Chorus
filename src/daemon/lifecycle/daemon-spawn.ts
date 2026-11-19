/**
 * chorusd detached 启动 + 启动日志（S3-3b-3c）。
 *
 * 关键：daemon 是 detached 子进程，父进程 stdio 不能 `ignore`，否则启动失败没有任何证据。
 * 这里把 stdout/stderr 追加到 `.chorus/daemon/chorusd.log`（目录已 gitignore；不写 .env/key，
 * 只记录命令、pid 与进程自身输出），spawn 后父进程立即关闭 fd，保留 detached/unref。
 */
import { spawn } from 'node:child_process';
import { appendFileSync, closeSync, mkdirSync, openSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function daemonLogFile(workspaceRoot: string): string {
  return path.join(path.resolve(workspaceRoot), '.chorus', 'daemon', 'chorusd.log');
}

/** 追加一行启动日志；日志失败不阻塞 daemon 生命周期（但会尽力记录）。 */
export function appendDaemonLog(workspaceRoot: string, line: string): void {
  try {
    const file = daemonLogFile(workspaceRoot);
    mkdirSync(path.dirname(file), { recursive: true });
    appendFileSync(file, line.endsWith('\n') ? line : `${line}\n`);
  } catch {
    /* 日志目录不可写时仍继续 launch；错误由 ensure 超时/父进程日志体现 */
  }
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
  drainTimeoutMs?: number;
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
  return path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'main.js');
}

/** detached 启动 daemon，stdout/stderr 追加到 `.chorus/daemon/chorusd.log`；返回 pid。 */
export function launchDaemonDetached(options: LaunchDaemonOptions): number {
  const spawnImpl = options.spawnImpl ?? spawn;
  const launcher = options.launcherScript ?? defaultLauncherScript();
  const electronHost = options.electronHost ?? Boolean(process.versions.electron);
  const args = [
    launcher,
    '--foreground',
    '--workspace-root', path.resolve(options.workspaceRoot), '--app-root', path.resolve(launcher, '..', '..', '..'),
    '--renderer-dir', path.resolve(options.rendererDir),
    '--assets-dir', path.resolve(options.assetsDir),
    '--version', options.version,
    '--app-name', options.appName ?? 'Chorus',
    '--app-id', options.appId ?? 'ai.chorus.desktop',
    '--workspace-id', options.workspaceId ?? 'chorus',
    '--host', options.host ?? '127.0.0.1',
    '--port', String(options.port ?? 5178),
    '--drain-timeout', String(Math.max(0, Math.round((options.drainTimeoutMs ?? 30_000) / 1000))),
  ];
  appendDaemonLog(options.workspaceRoot, `\n--- chorusd spawn ${new Date().toISOString()} ---`);
  appendDaemonLog(options.workspaceRoot, `args=${JSON.stringify(args)}`);

  let logFd: number | undefined;
  try {
    const logFile = daemonLogFile(options.workspaceRoot);
    mkdirSync(path.dirname(logFile), { recursive: true });
    logFd = openSync(logFile, 'a');
  } catch (error) {
    appendDaemonLog(options.workspaceRoot, `[spawn] cannot open daemon log: ${error instanceof Error ? error.message : String(error)}`);
    throw new Error(`cannot open chorusd log ${daemonLogFile(options.workspaceRoot)}: ${error instanceof Error ? error.message : String(error)}`);
  }
  try {
    const child = spawnImpl(process.execPath, args, {
      cwd: path.resolve(launcher, '..', '..', '..'),
      env: daemonSpawnEnvironment(options.env ?? process.env, electronHost),
      detached: true,
      stdio: ['ignore', logFd, logFd],
      windowsHide: true,
    });
    if (typeof child.on === 'function') {
      child.on('error', (error: Error) => {
        appendDaemonLog(options.workspaceRoot, `[spawn] daemon process error: ${error.message}`);
      });
    }
    child.unref();
    if (typeof child.pid !== 'number') throw new Error('failed to spawn chorusd (no pid)');
    appendDaemonLog(options.workspaceRoot, `pid=${child.pid}`);
    return child.pid;
  } catch (error) {
    appendDaemonLog(options.workspaceRoot, `[spawn] launch failed: ${error instanceof Error ? error.message : String(error)}`);
    throw error;
  } finally {
    if (logFd !== undefined) closeSync(logFd);
  }
}
