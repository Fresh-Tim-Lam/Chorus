#!/usr/bin/env node
/**
 * chorusd：Chorus 独立 daemon 进程入口（S3-3b-1 + S3-3b-2）。
 *
 * 用法：
 *   node dist/daemon/main.js                 # 前台启动（写 .chorus/daemon/pid+json、打印 URL）
 *   node dist/daemon/main.js --drain-timeout 30  # SIGTERM/SIGINT 时等待 running command 的上限秒数（默认 30）
 *   node dist/daemon/main.js --ensure        # 有健康 daemon 就复用，否则 detached 启动并等 health（壳/脚本用）
 *   node dist/daemon/main.js --stop          # 读 pid 优雅停止（SIGTERM；等待时间 > drain timeout，不中途 SIGKILL）
 *   node dist/daemon/main.js --status        # 打印 daemon 健康/pid JSON（healthy=0 / 否则 1）
 *
 * 设计见 `docs/design/0012-self-iteration-and-daemon-lifetime.md`：Electron 壳只是客户端，
 * 关闭窗口不影响本进程；重启时先 drain（新 dispatch 503），超时未完成才标 interrupted，保证不丢、可重试。
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDevServer, type DevServerHandle } from '../desktop/dev-server.js';
import {
  DEFAULT_DAEMON_HOST,
  DEFAULT_DAEMON_PORT,
  DAEMON_SCHEMA,
  clearDaemonInfo,
  detectDaemon,
  ensureDaemon,
  readDaemonInfo,
  stopDaemon,
  writeDaemonInfo,
  type DaemonInfo,
} from './daemon-control.js';
import { appendDaemonEvent, markInterruptedCommands } from './daemon-recovery.js';
import { beginDraining, onDrainRequested } from './drain-state.js';
import { drainRunningCommands } from './drain.js';
import { delegateStopToSupervisor } from './supervisor-control.js';

interface CliConfig {
  workspaceRoot: string;
  rendererDir: string;
  assetsDir: string;
  version: string;
  appName: string;
  appId: string;
  workspaceId: string;
  host: string;
  port: number;
  /** SIGTERM/SIGINT 后等待 running command 完成的毫秒上限（--drain-timeout 秒，默认 30s）。 */
  drainTimeoutMs: number;
}

function parseArgv(argv: string[]): { flags: Set<string>; values: Map<string, string> } {
  const flags = new Set<string>();
  const values = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] ?? '';
    if (!argument.startsWith('--')) continue;
    const next = argv[index + 1];
    if (next !== undefined && !next.startsWith('--')) {
      values.set(argument.slice(2), next);
      index += 1;
    } else {
      flags.add(argument.slice(2));
    }
  }
  return { flags, values };
}

function resolveWorkspaceRoot(value: string | undefined): string {
  return path.resolve(value ?? process.cwd());
}

function readVersion(workspaceRoot: string): string {
  try {
    const packageJson = JSON.parse(readFileSync(path.join(workspaceRoot, 'package.json'), 'utf8')) as { version?: unknown };
    return typeof packageJson.version === 'string' ? packageJson.version : '0.0.0';
  } catch {
    return '0.0.0';
  }
}

function resolveConfig(values: Map<string, string>): CliConfig {
  const workspaceRoot = resolveWorkspaceRoot(values.get('workspace-root'));
  return {
    workspaceRoot,
    rendererDir: path.resolve(workspaceRoot, values.get('renderer-dir') ?? path.join('src', 'desktop', 'renderer')),
    assetsDir: path.resolve(workspaceRoot, values.get('assets-dir') ?? path.join('src', 'desktop', 'assets')),
    version: values.get('version') ?? readVersion(workspaceRoot),
    appName: values.get('app-name') ?? 'Chorus',
    appId: values.get('app-id') ?? 'ai.chorus.desktop',
    workspaceId: values.get('workspace-id') ?? 'chorus',
    host: values.get('host') ?? DEFAULT_DAEMON_HOST,
    port: Number(values.get('port') ?? DEFAULT_DAEMON_PORT) || DEFAULT_DAEMON_PORT,
    drainTimeoutMs: Math.max(0, Number(values.get('drain-timeout') ?? 30) * 1000) || 0,
  };
}

function log(message: string): void {
  console.log(`[chorusd] ${message}`);
}

async function runEnsure(config: CliConfig): Promise<number> {
  if (!existsSync(path.join(config.rendererDir, 'index.html'))) {
    log(`renderer not found: ${config.rendererDir}（先 pnpm build 或确认 workspace）`);
    return 2;
  }
  const ensured = await ensureDaemon({
    workspaceRoot: config.workspaceRoot,
    rendererDir: config.rendererDir,
    assetsDir: config.assetsDir,
    version: config.version,
    appName: config.appName,
    appId: config.appId,
    workspaceId: config.workspaceId,
    host: config.host,
    port: config.port,
    drainTimeoutMs: config.drainTimeoutMs,
    electronHost: Boolean(process.versions.electron),
    log,
  });
  appendDaemonEvent(config.workspaceRoot, { event: ensured.reused ? 'reuse' : 'spawn', pid: ensured.info.pid, port: ensured.info.port, url: ensured.info.url });
  console.log(JSON.stringify({ schema: 'chorus/daemon-ensure/v1', ...ensured }, null, 2));
  return 0;
}

async function runStop(config: CliConfig): Promise<number> {
  // supervisor 运行时由它停止（先 drain daemon、不复活）；supervisor 内部调 stop 时跳过以免递归。
  if (process.env.CHORUS_SUPERVISOR_INTERNAL !== '1') {
    const delegated = await delegateStopToSupervisor({
      workspaceRoot: config.workspaceRoot,
      timeoutMs: Math.max(60_000, config.drainTimeoutMs + 30_000),
    });
    if (delegated.delegated) {
      appendDaemonEvent(config.workspaceRoot, { event: 'stop', ...delegated, viaSupervisor: true });
      console.log(JSON.stringify({ schema: 'chorus/daemon-stop/v1', ...delegated, viaSupervisor: true }, null, 2));
      log(delegated.stopped ? `supervisor ${delegated.supervisorPid} stopped daemon (via supervisor)` : `supervisor ${delegated.supervisorPid} did not stop in time`);
      return delegated.stopped ? 0 : 1;
    }
  }
  const result = await stopDaemon({ workspaceRoot: config.workspaceRoot });
  appendDaemonEvent(config.workspaceRoot, { event: 'stop', ...result });
  console.log(JSON.stringify({ schema: 'chorus/daemon-stop/v1', ...result }, null, 2));
  log(result.stopped ? `stopped pid=${result.pid}${result.forced ? ' (forced)' : ''}` : 'no daemon running');
  return 0;
}

async function runStatus(config: CliConfig): Promise<number> {
  const detected = await detectDaemon(config.workspaceRoot);
  console.log(JSON.stringify({ schema: 'chorus/daemon-status/v1', detected }, null, 2));
  return detected?.healthy ? 0 : 1;
}

async function runForeground(config: CliConfig): Promise<number> {
  if (!existsSync(path.join(config.rendererDir, 'index.html'))) {
    log(`renderer not found: ${config.rendererDir}`);
    return 2;
  }
  const existing = readDaemonInfo(config.workspaceRoot);
  if (existing && (await detectDaemon(config.workspaceRoot))?.healthy) {
    log(`daemon already healthy pid=${existing.pid} url=${existing.url}（复用，不再启动第二个）`);
    return 0;
  }
  const interrupted = markInterruptedCommands({ workspaceRoot: config.workspaceRoot });
  if (interrupted.length > 0) log(`marked ${interrupted.length} running command(s) interrupted: ${interrupted.map((item) => item.commandId).join(', ')}`);
  appendDaemonEvent(config.workspaceRoot, { event: 'starting', interrupted, version: config.version });

  let server: DevServerHandle;
  try {
    const desktopState = {
      appName: config.appName,
      appId: config.appId,
      version: config.version,
      workspaceId: config.workspaceId,
      workspaceRoot: config.workspaceRoot,
      platform: process.platform,
      dev: true,
    };
    server = await startDevServer({
      rendererDir: config.rendererDir,
      assetsDir: config.assetsDir,
      state: desktopState,
      host: config.host,
      port: config.port,
    });
  } catch (error) {
    log(`failed to start: ${error instanceof Error ? error.message : String(error)}`);
    appendDaemonEvent(config.workspaceRoot, { event: 'start-failed', error: String(error) });
    return 1;
  }
  const info: DaemonInfo = {
    schema: DAEMON_SCHEMA,
    pid: process.pid,
    port: server.port,
    host: config.host,
    url: server.url,
    workspaceRoot: config.workspaceRoot,
    rendererDir: config.rendererDir,
    assetsDir: config.assetsDir,
    version: config.version,
    appName: config.appName,
    appId: config.appId,
    workspaceId: config.workspaceId,
    platform: process.platform,
    startedAt: new Date().toISOString(),
    drainTimeoutMs: config.drainTimeoutMs,
  };
  writeDaemonInfo(config.workspaceRoot, info);
  appendDaemonEvent(config.workspaceRoot, { event: 'listening', pid: info.pid, port: info.port, url: info.url, version: info.version, interrupted });
  console.log(JSON.stringify(info, null, 2));

  let stopping = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (stopping) {
      process.exit(1);
    }
    stopping = true;
    beginDraining(signal);
    log(`${signal} received, draining (timeout ${config.drainTimeoutMs}ms; new dispatch returns 503)`);
    appendDaemonEvent(config.workspaceRoot, { event: 'draining', pid: info.pid, signal, drainTimeoutMs: config.drainTimeoutMs });
    const forceTimer = setTimeout(() => {
      log('drain/shutdown exceeded safety window, forcing exit');
      appendDaemonEvent(config.workspaceRoot, { event: 'forced-exit', pid: info.pid });
      clearDaemonInfo(config.workspaceRoot);
      process.exit(1);
    }, config.drainTimeoutMs + 30_000);
    forceTimer.unref();
    try {
      const outcome = await drainRunningCommands({ workspaceRoot: config.workspaceRoot, timeoutMs: config.drainTimeoutMs });
      appendDaemonEvent(config.workspaceRoot, {
        event: outcome.timedOut ? 'drain-timeout' : 'drain-waited',
        pid: info.pid,
        waitedMs: outcome.waitedMs,
        running: outcome.running,
        drained: outcome.drained,
      });
      if (outcome.interrupted.length > 0) {
        appendDaemonEvent(config.workspaceRoot, { event: 'drain-interrupted', pid: info.pid, interrupted: outcome.interrupted });
        log(`drain timeout: marked ${outcome.interrupted.length} command(s) interrupted`);
      } else {
        log(`drain ${outcome.drained ? 'complete' : 'timeout'} waitedMs=${outcome.waitedMs}`);
      }
      server.server.closeAllConnections?.();
      await server.close();
    } finally {
      clearTimeout(forceTimer);
      clearDaemonInfo(config.workspaceRoot);
      appendDaemonEvent(config.workspaceRoot, { event: 'stopped', pid: info.pid, signal });
      log('stopped');
      process.exit(0);
    }
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
  const unsubscribeDrain = onDrainRequested((reason) => void shutdown(`HTTP-drain:${reason}`));
  process.on('exit', () => unsubscribeDrain());
  await new Promise<void>(() => {
    /* 前台 daemon 常驻，直到信号触发 shutdown */
  });
  return 0;
}

async function main(argv: string[]): Promise<number> {
  const { flags, values } = parseArgv(argv);
  const config = resolveConfig(values);
  if (flags.has('stop')) return runStop(config);
  if (flags.has('status')) return runStatus(config);
  if (flags.has('ensure')) return runEnsure(config);
  return runForeground(config);
}

const entryScript = path.resolve(fileURLToPath(import.meta.url));
const invokedScript = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedScript === entryScript) {
  main(process.argv.slice(2))
    .then((code) => {
      if (code !== 0) process.exitCode = code;
    })
    .catch((error: unknown) => {
      console.error(`[chorusd] FAILED: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
      process.exitCode = 1;
    });
}
