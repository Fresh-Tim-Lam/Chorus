/**
 * 运行时队列（S3-3c 队列+UI）：只管理 `channel="runtime"` 的命令，单个 worker 串行执行。
 *
 * 状态以 `.chorus/commands.jsonl` + `.chorus/command-results.jsonl` 为准，不另建易失队列文件：
 * - 空闲时立即 dispatch，忙时排队（不再因 busy 返回 409）；
 * - 完成/失败后自动 pump 下一条；failed 不自动重试（人工可重试/重发）；
 * - 启动 recovery：runtime 且“无任何结果”的命令放回队列；已有 running/interrupted/completed/failed
 *   结果的不自动重跑（running 由 daemon recovery 标 interrupted，避免重复执行）；
 * - legacy（无 channel）命令一律不参与队列、不自动执行。
 */
import { CommandStore, isRuntimeCommand } from '../daemon/command-store.js';
import type { CommandRecord } from '../contracts/daemon-api.js';
import { CommandResultStore } from './command-results.js';
import type { CommandDispatcher, ExecuteTurnResult } from './command-dispatcher.js';

export interface RuntimeQueueState {
  channel: 'runtime';
  /** 排队中的命令数（不含 running）。 */
  depth: number;
  running: string | null;
  queued: string[];
  /** depth + (running ? 1 : 0)，便于 UI 显示总待处理量。 */
  total: number;
}

export interface EnqueueResult {
  commandId: string;
  status: 'queued' | 'running' | 'rejected';
  queued: boolean;
  depth: number;
  reason?: 'not-runtime' | 'already-settled';
}

export interface RuntimeQueueOptions {
  repoRoot: string;
  dispatcher: CommandDispatcher;
  /** 每条 runtime 命令的切片执行器工厂（由 daemon 注入 slice 执行器）。 */
  executeTurnFactory: (command: CommandRecord) => Promise<ExecuteTurnResult>;
  now?: () => number;
  lockTimeoutMs?: number;
}

function commandNumber(id: string): number {
  const match = /^C-(\d+)$/.exec(id);
  return match?.[1] === undefined ? 0 : Number.parseInt(match[1], 10);
}

export class RuntimeQueue {
  private readonly commandStore: CommandStore;
  private readonly resultStore: CommandResultStore;
  private readonly dispatcher: CommandDispatcher;
  private readonly executeTurnFactory: (command: CommandRecord) => Promise<ExecuteTurnResult>;
  private queued: string[] = [];
  private running: string | null = null;

  constructor(options: RuntimeQueueOptions) {
    this.commandStore = new CommandStore({ rootDir: options.repoRoot, now: options.now, lockTimeoutMs: options.lockTimeoutMs });
    this.resultStore = new CommandResultStore({ rootDir: options.repoRoot, now: options.now, lockTimeoutMs: options.lockTimeoutMs });
    this.dispatcher = options.dispatcher;
    this.executeTurnFactory = options.executeTurnFactory;
  }

  getState(): RuntimeQueueState {
    return {
      channel: 'runtime',
      depth: this.queued.length,
      running: this.running,
      queued: [...this.queued],
      total: this.queued.length + (this.running === null ? 0 : 1),
    };
  }

  /** 入队并立即尝试 pump；返回 queued/running（busy 时不会拒绝）。 */
  enqueue(command: CommandRecord): EnqueueResult {
    if (!isRuntimeCommand(command)) {
      return { commandId: command.id, status: 'rejected', queued: false, depth: this.queued.length, reason: 'not-runtime' };
    }
    if (this.running === command.id) {
      return { commandId: command.id, status: 'running', queued: false, depth: this.queued.length };
    }
    if (this.queued.includes(command.id)) {
      return { commandId: command.id, status: 'queued', queued: true, depth: this.queued.length };
    }
    if (this.resultStore.get(command.id)) {
      return { commandId: command.id, status: 'rejected', queued: false, depth: this.queued.length, reason: 'already-settled' };
    }
    this.queued.push(command.id);
    this.sortQueued();
    this.pump();
    const status = this.running === command.id ? 'running' : 'queued';
    return { commandId: command.id, status, queued: status !== 'running', depth: this.queued.length };
  }

  /** daemon 重启恢复：把无结果的 runtime 命令按 C-id 顺序入队并 pump；legacy/有结果的不动。 */
  recover(): string[] {
    const commands = this.commandStore.read().commands;
    const results = this.resultStore.read().results;
    const recovered: string[] = [];
    for (const command of commands) {
      if (!isRuntimeCommand(command)) continue;
      if (results.has(command.id)) continue; // running/interrupted/completed/failed 均不自动重跑
      if (this.running === command.id || this.queued.includes(command.id)) continue;
      this.queued.push(command.id);
      recovered.push(command.id);
    }
    this.sortQueued();
    this.pump();
    return recovered;
  }

  /** dispatcher 完成/失败回调：清空 running 并 pump 下一条（legacy settle 也可触发 pump）。 */
  handleSettled(commandId: string): void {
    if (this.running === commandId) this.running = null;
    this.pump();
  }

  private sortQueued(): void {
    this.queued.sort((left, right) => commandNumber(left) - commandNumber(right));
  }

  private pump(): void {
    if (this.running !== null) return;
    while (this.queued.length > 0) {
      const commandId = this.queued[0];
      if (commandId === undefined) return;
      const command = this.commandStore.read().commands.find((item) => item.id === commandId);
      if (!command || !isRuntimeCommand(command)) {
        this.queued.shift();
        continue;
      }
      if (this.resultStore.get(commandId)) {
        // completed/failed/running 都不自动重跑；failed 留给人工重试/重发。
        this.queued.shift();
        continue;
      }
      const outcome = this.dispatcher.dispatch(commandId, {
        executeTurn: (item: CommandRecord): Promise<ExecuteTurnResult> => this.executeTurnFactory(item),
      });
      if (outcome.kind === 'accepted') {
        this.queued.shift();
        this.running = commandId;
        return;
      }
      if (outcome.kind === 'conflict') return; // 单 Lead/legacy 正在跑：保持队首，settle 后会再 pump
      this.queued.shift(); // not-found：跳过坏命令
    }
  }
}
