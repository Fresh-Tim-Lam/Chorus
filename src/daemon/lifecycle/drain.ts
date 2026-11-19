/**
 * chorusd graceful drain（S3-3b-2）。
 *
 * SIGTERM/SIGINT 后：新 dispatch 由 api 层 503 拒绝（见 drain-state），这里等待
 * `.chorus/command-results.jsonl` 里最新状态为 `running` 的 command 自然完成；
 * 超过 `--drain-timeout` 仍未完成 → 追加 `failed(interrupted)`（历史保留、可重试），
 * 返回结构化结果供 daemon 事件日志记录 draining/waited/timeout/interrupted。
 *
 * 注意：drain 只等「已接受」的命令，不取消它们；daemon:stop 的等待时间必须大于
 * drain timeout（见 `daemon-control.stopDaemon`），不能在 drain 中 SIGKILL。
 */
import { CommandResultStore } from '../../runtime/dispatch/command-results.js';
import { markInterruptedCommands, type InterruptedCommand } from './daemon-recovery.js';

export interface DrainOutcome {
  drained: boolean;
  timedOut: boolean;
  waitedMs: number;
  running: string[];
  interrupted: InterruptedCommand[];
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function listRunningCommands(workspaceRoot: string): string[] {
  const store = new CommandResultStore({ rootDir: workspaceRoot });
  return [...store.read().results.values()].filter((record) => record.status === 'running').map((record) => record.commandId);
}

export async function drainRunningCommands(options: {
  workspaceRoot: string;
  timeoutMs: number;
  pollMs?: number;
  now?: () => number;
}): Promise<DrainOutcome> {
  const now = options.now ?? Date.now;
  const started = now();
  const timeoutMs = Math.max(0, options.timeoutMs);
  const deadline = started + timeoutMs;
  let running = listRunningCommands(options.workspaceRoot);
  while (running.length > 0 && now() < deadline) {
    await sleep(options.pollMs ?? 250);
    running = listRunningCommands(options.workspaceRoot);
  }
  const waitedMs = Math.max(0, now() - started);
  if (running.length === 0) return { drained: true, timedOut: false, waitedMs, running: [], interrupted: [] };
  const interrupted = markInterruptedCommands({ workspaceRoot: options.workspaceRoot, now });
  return { drained: false, timedOut: true, waitedMs, running, interrupted };
}
