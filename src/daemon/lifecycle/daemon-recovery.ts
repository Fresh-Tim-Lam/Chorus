/**
 * chorusd 启动恢复与生命周期证据（S3-3b-1）。
 *
 * - `markInterruptedCommands`：daemon 启动时把最新状态仍为 running 的 command
 *   追加 `failed(interrupted)`（append-only，历史保留、可重试），保证中断不变成丢失；
 * - `appendDaemonEvent` / `readDaemonEvents`：`artifacts/s3-daemon/daemon-events.jsonl`
 *   的追加/容错读取，供启动/停止/复用/恢复证据使用（不参与 API 语义）。
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { CommandResultStore } from '../../runtime/dispatch/command-results.js';

export interface InterruptedCommand {
  commandId: string;
  startedAt: string;
  durationMs: number;
}

/** daemon 启动恢复：把最新状态仍为 running 的 command 追加 failed(interrupted)，历史保留、可重试。 */
export function markInterruptedCommands(options: { workspaceRoot: string; now?: () => number }): InterruptedCommand[] {
  const store = new CommandResultStore({ rootDir: options.workspaceRoot });
  const now = options.now ?? Date.now;
  const interrupted: InterruptedCommand[] = [];
  for (const record of store.read().results.values()) {
    if (record.status !== 'running') continue;
    const started = Date.parse(record.startedAt);
    const durationMs = Number.isFinite(started) ? Math.max(0, now() - started) : 0;
    try {
      store.fail(record.commandId, {
        error: {
          category: 'interrupted',
          name: 'DaemonRestartError',
          message: 'daemon restarted while command was running; retry allowed (result history kept)',
        },
        durationMs,
      });
      interrupted.push({ commandId: record.commandId, startedAt: record.startedAt, durationMs });
    } catch {
      /* 单条恢复失败不阻塞 daemon 启动；保留 running 供人工排查 */
    }
  }
  return interrupted;
}

/** daemon 生命周期证据（artifacts/s3-daemon/daemon-events.jsonl，append-only）。 */
export function appendDaemonEvent(workspaceRoot: string, event: Record<string, unknown>): void {
  try {
    const dir = path.join(path.resolve(workspaceRoot), 'artifacts', 's3-daemon');
    mkdirSync(dir, { recursive: true });
    appendFileSync(path.join(dir, 'daemon-events.jsonl'), `${JSON.stringify({ ts: new Date().toISOString(), ...event })}\n`);
  } catch {
    /* 证据日志失败不影响 daemon */
  }
}

export function readDaemonEvents(workspaceRoot: string): Array<Record<string, unknown>> {
  const file = path.join(path.resolve(workspaceRoot), 'artifacts', 's3-daemon', 'daemon-events.jsonl');
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .flatMap((line) => {
      try {
        const value: unknown = JSON.parse(line);
        return typeof value === 'object' && value !== null ? [value as Record<string, unknown>] : [];
      } catch {
        return [];
      }
    });
}
