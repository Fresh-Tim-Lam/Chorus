#!/usr/bin/env node
/**
 * chorusd supervisor（S3-3b-3a）：极小进程，负责 daemon 自动拉起与计划停止。
 *
 * 用法：
 *   node scripts/chorusd-supervisor.mjs [--workspace-root <dir>]                 # 前台 supervisor
 *   node scripts/chorusd-supervisor.mjs --ensure [--drain-timeout 30]           # 确保 supervisor+daemon 在跑（detached）
 *   node scripts/chorusd-supervisor.mjs --stop                                  # 计划停止（drain daemon、不复活）
 *   node scripts/chorusd-supervisor.mjs --status                                # 打印 supervisor/daemon 状态
 *
 * 行为：
 * - 启动 `dist/daemon/main.js --foreground`（daemon 自身负责 pid/health/graceful drain）；
 * - 非计划退出（崩溃/被 kill）按 500ms→1s→2s→4s→8s→10s 指数退避重启；
 * - `.chorus/daemon/planned-stop` 出现（daemon:stop / supervisor:stop 写入）→ 调 daemon --stop
 *   优雅 drain、等待子进程退出、清理状态、supervisor 退出，不自动复活；
 * - 单实例锁 `.chorus/daemon/supervisor.lock`；状态 `.chorus/daemon/supervisor.json`；
 *   日志 `.chorus/daemon/supervisor.log`（JSONL）与 `supervisor-daemon.log`（daemon stdout/stderr）。
 */
import { spawn } from 'node:child_process';
import { closeSync, openSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const scriptPath = fileURLToPath(import.meta.url), scriptDir = path.dirname(scriptPath);
const repoFromScript = path.resolve(scriptDir, '..');
const control = await import(pathToFileURL(path.join(repoFromScript, 'dist', 'daemon', 'supervisor', 'supervisor-control.js')).href);

function parseArgs(argv) {
  const flags = new Set();
  const values = new Map();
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

const { flags, values } = parseArgs(process.argv.slice(2));
const appRoot = path.resolve(values.get('app-root') ?? repoFromScript);
const workspaceRoot = path.resolve(values.get('workspace-root') ?? process.cwd());
const daemonScript = path.resolve(values.get('daemon-script') ?? path.join(appRoot, 'dist', 'daemon', 'main.js'));
const drainTimeoutMs = Math.max(0, Number(values.get('drain-timeout') ?? 30) * 1000);
const paths = control.supervisorPaths(workspaceRoot);
const daemonLog = path.join(paths.dir, 'supervisor-daemon.log');
const log = (event, extra = {}) => {
  control.appendSupervisorLog(workspaceRoot, { event, supervisorPid: process.pid, ...extra });
  console.log(`[supervisor] ${event} ${Object.keys(extra).length > 0 ? JSON.stringify(extra) : ''}`.trim());
};
const alive = (pid) => control.isProcessAlive(pid);

async function waitFor(predicate, timeoutMs, pollMs = 200) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() <= deadline) {
    if (await predicate()) return true;
    await delay(pollMs);
  }
  return false;
}

async function daemonHealthy() {
  try {
    const info = JSON.parse(readFileSync(path.join(paths.dir, 'chorusd.json'), 'utf8'));
    const response = await fetch(`http://127.0.0.1:${info.port}/health`);
    return response.ok && (await response.text()).trim() === 'chorus-desktop-ok';
  } catch {
    return false;
  }
}

function supervisorInfo(extra = {}) {
  const existing = control.readSupervisorInfo(workspaceRoot);
  const now = new Date().toISOString();
  return {
    schema: control.SUPERVISOR_SCHEMA,
    pid: process.pid,
    startedAt: existing?.startedAt ?? now,
    updatedAt: now,
    state: 'running',
    workspaceRoot,
    daemonScript,
    daemonPid: null,
    restarts: 0,
    lastExit: null,
    ...existing,
    ...extra,
  };
}

async function runStopCommand(reason) {
  const info = control.readSupervisorInfo(workspaceRoot);
  if (!info || !alive(info.pid)) {
    control.clearSupervisorInfo(workspaceRoot);
    control.clearSupervisorStopRequest(workspaceRoot);
    console.log(JSON.stringify({ schema: 'chorus/supervisor-stop/v1', stopped: false, reason }));
    return 0;
  }
  control.requestSupervisorStop(workspaceRoot, reason);
  const stopped = await waitFor(() => !alive(info.pid), Math.max(drainTimeoutMs + 30_000, 30_000));
  control.clearSupervisorStopRequest(workspaceRoot);
  console.log(JSON.stringify({ schema: 'chorus/supervisor-stop/v1', stopped, supervisorPid: info.pid, daemonPid: info.daemonPid, forced: !stopped }));
  return stopped ? 0 : 1;
}

function runStatus() {
  const info = control.readSupervisorInfo(workspaceRoot);
  const running = info !== null && alive(info.pid);
  console.log(JSON.stringify({ schema: 'chorus/supervisor-status/v1', running, supervisor: info, plannedStop: control.isSupervisorStopRequested(workspaceRoot) }, null, 2));
  return running ? 0 : 1;
}

async function runEnsure() {
  const info = control.readSupervisorInfo(workspaceRoot);
  if (info && alive(info.pid)) {
    log('ensure-reuse', { supervisorPid: info.pid, daemonPid: info.daemonPid });
    console.log(JSON.stringify({ schema: 'chorus/supervisor-ensure/v1', reused: true, supervisor: info }, null, 2));
    return 0;
  }
  const child = spawn(process.execPath, [scriptPath, '--workspace-root', workspaceRoot, '--app-root', appRoot, '--daemon-script', daemonScript, '--drain-timeout', String(Math.round(drainTimeoutMs / 1000))], {
    cwd: appRoot,
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
    env: { ...process.env },
  });
  child.unref();
  const healthy = await waitFor(async () => {
    const current = control.readSupervisorInfo(workspaceRoot);
    return current !== null && alive(current.pid) && (await daemonHealthy());
  }, 30_000);
  const current = control.readSupervisorInfo(workspaceRoot);
  console.log(JSON.stringify({ schema: 'chorus/supervisor-ensure/v1', reused: false, healthy, supervisor: current }, null, 2));
  return healthy ? 0 : 1;
}

async function stopDaemonInternal() {
  const env = { ...process.env, CHORUS_SUPERVISOR_INTERNAL: '1' };
  const child = spawn(process.execPath, [daemonScript, '--stop', '--workspace-root', workspaceRoot, '--app-root', appRoot], { cwd: appRoot, env, stdio: 'ignore', windowsHide: true });
  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      resolve();
    }, Math.max(drainTimeoutMs + 20_000, 25_000));
    child.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

async function runForeground() {
  const lock = control.acquireSupervisorLock(workspaceRoot);
  if (!lock.acquired) {
    log('already-running', { supervisorPid: lock.existingPid ?? null });
    console.log(JSON.stringify({ schema: 'chorus/supervisor-foreground/v1', started: false, existingPid: lock.existingPid ?? null }));
    return 0;
  }
  control.clearSupervisorStopRequest(workspaceRoot);
  // 若前一个 supervisor 崩溃但 daemon 还活着：先优雅停掉旧 daemon，再作为新 supervisor 重启。
  if (await daemonHealthy()) {
    log('adopt-cleanup-existing-daemon');
    await stopDaemonInternal();
    await delay(300);
  }
  let info = supervisorInfo({ state: 'running' });
  control.writeSupervisorInfo(workspaceRoot, info);
  log('started', { daemonScript, drainTimeoutMs });

  let child = null;
  let restarts = 0;
  let stopping = false;
  let restartTimer = null;

  const update = (extra) => {
    info = { ...info, ...extra, updatedAt: new Date().toISOString() };
    control.writeSupervisorInfo(workspaceRoot, info);
  };

  const spawnDaemon = () => {
    const out = openSync(daemonLog, 'a');
    child = spawn(process.execPath, control.buildDaemonArgs({ daemonScript, workspaceRoot, drainTimeoutMs }), {
      cwd: appRoot,
      env: { ...process.env },
      stdio: ['ignore', out, out],
      windowsHide: true,
    });
    closeSync(out);
    const pid = child.pid ?? null;
    update({ daemonPid: pid, restarts });
    log('daemon-start', { daemonPid: pid, restarts });
    child.once('exit', (code, signal) => {
      if (child !== null) child = null;
      const lastExit = { code, signal, at: new Date().toISOString(), planned: stopping };
      log('daemon-exit', { code, signal, planned: stopping, restarts });
      update({ daemonPid: null, lastExit });
      if (stopping) return;
      restarts += 1;
      const delayMs = control.computeBackoffDelay(restarts - 1);
      update({ restarts });
      log('restart-scheduled', { restarts, delayMs });
      restartTimer = setTimeout(() => {
        restartTimer = null;
        if (!stopping) spawnDaemon();
      }, delayMs);
    });
  };

  const plannedStop = async (reason) => {
    if (stopping) return;
    stopping = true;
    if (restartTimer !== null) clearTimeout(restartTimer);
    restartTimer = null;
    update({ state: 'stopping' });
    log('planned-stop', { reason });
    await stopDaemonInternal();
    if (child !== null) {
      const runningChild = child;
      const exited = await Promise.race([
        new Promise((resolve) => runningChild.once('exit', () => resolve(true))),
        delay(15_000).then(() => false),
      ]);
      if (!exited) runningChild.kill('SIGKILL');
    }
    control.clearSupervisorInfo(workspaceRoot);
    control.clearSupervisorStopRequest(workspaceRoot);
    control.releaseSupervisorLock(workspaceRoot);
    log('stopped', { reason });
    process.exit(0);
  };

  spawnDaemon();
  const monitor = setInterval(() => {
    if (!stopping && control.isSupervisorStopRequested(workspaceRoot)) void plannedStop('planned-stop-request');
  }, 250);
  monitor.unref();
  process.on('SIGTERM', () => void plannedStop('SIGTERM'));
  process.on('SIGINT', () => void plannedStop('SIGINT'));
  process.on('exit', () => control.releaseSupervisorLock(workspaceRoot));
  await new Promise(() => {
    /* 常驻，直到计划停止或 supervisor 被杀 */
  });
  return 0;
}

let exitCode = 0;
try {
  if (flags.has('stop')) exitCode = await runStopCommand('supervisor-stop');
  else if (flags.has('status')) exitCode = runStatus();
  else if (flags.has('ensure')) exitCode = await runEnsure();
  else exitCode = await runForeground();
} catch (error) {
  console.error(`[supervisor] FAILED: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
  exitCode = 1;
}
process.exit(exitCode);
