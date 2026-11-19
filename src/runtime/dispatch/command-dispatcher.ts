/**
 * 命令派发器（S3-3a）：把 `.chorus/commands.jsonl` 里的 pending 命令交给单个 Lead runtime。
 *
 * 语义：
 * - 只读取命令日志，绝不改写它；执行状态写 append-only `.chorus/command-results.jsonl`；
 * - running → completed/failed 由结果库落盘；failed 不伪造 result（不伪成功）；
 * - 幂等：同一 commandId 已有结果（running/completed/failed）时再次 dispatch 返回 conflict；
 * - 单 Lead session：同一时刻只允许一条命令在跑（并发 dispatcher 返回 runtime-busy conflict）。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { CommandRecord } from '../../contracts/daemon-api.js';
import { CommandResultStore, type CommandResultError, type CommandResultRecord, type CommandResultStatus } from './command-results.js';
import { DshRuntimeError, classifyRuntimeError, type LeadRuntime, type LeadTurnResult } from '../session/dsh-runtime.js';

export type DispatchConflictReason = 'already-dispatched' | 'runtime-busy';

/** S3-3c：切片 executeTurn 的返回（在 LeadTurnResult 上带 route/慢 leader 元数据，供结果审计/UI 区分）。 */
export interface ExecuteTurnResult extends LeadTurnResult {
  route?: 'answer' | 'delegate';
  slowReview?: boolean;
  slowLeaderStatus?: 'skipped' | 'completed' | 'failed';
  slowLeaderDissent?: boolean;
  truncated?: boolean;
}

export interface DispatchOutcome {
  kind: 'accepted' | 'not-found' | 'conflict';
  commandId: string;
  status?: CommandResultStatus;
  reason?: DispatchConflictReason;
  result?: CommandResultRecord;
}

export interface DispatchOptions {
  timeoutMs?: number;
  /** S3-3c：显式执行器覆盖（新 /api/runtime/messages 用切片；手工 dispatch 不传=旧单 Lead 路径）。 */
  executeTurn?: (command: CommandRecord) => Promise<ExecuteTurnResult>;
}

export interface CommandDispatcherOptions {
  repoRoot: string;
  /** 单个 Lead runtime 工厂；每次派发创建、执行完 close（保证 dsh 子进程退出）。 */
  createRuntime: () => LeadRuntime;
  now?: () => number;
  lockTimeoutMs?: number;
  defaultTimeoutMs?: number;
  /** S3-3c：把用户命令包成带只读工作区简报的 Lead prompt（默认原样透传；测试/非 daemon 场景可省略）。 */
  promptBuilder?: (commandText: string) => string;
  /** S3-3c 队列：命令进入 completed/failed 后回调（异常不影响结果；队列用它 pump 下一条）。 */
  onSettled?: (commandId: string, record: CommandResultRecord) => void;
}

function isCommandRecord(value: unknown): value is CommandRecord {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.id === 'string' && typeof record.text === 'string';
}

function readCommandsFile(filePath: string): CommandRecord[] {
  let text: string;
  try {
    text = readFileSync(filePath, 'utf8');
  } catch {
    return [];
  }
  const commands: CommandRecord[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === '') continue;
    try {
      const value: unknown = JSON.parse(line);
      if (isCommandRecord(value)) commands.push(value);
    } catch {
      /* 坏行跳过：命令日志由 command-store 保证写入，这里只需要尽力读取 */
    }
  }
  return commands;
}

function toResultError(error: unknown): CommandResultError {
  const category = error instanceof DshRuntimeError ? error.category : classifyRuntimeError(error);
  const name = typeof (error as { name?: unknown }).name === 'string' ? String((error as { name?: unknown }).name) : 'Error';
  const message = typeof (error as { message?: unknown }).message === 'string' ? String((error as { message?: unknown }).message) : String(error);
  return { category, name, message: message.slice(0, 2000) };
}

export class CommandDispatcher {
  readonly repoRoot: string;
  readonly commandsFile: string;
  readonly results: CommandResultStore;

  private readonly createRuntime: () => LeadRuntime;
  private readonly now: () => number;
  private readonly defaultTimeoutMs: number;
  private readonly promptBuilder: ((commandText: string) => string) | undefined;
  private readonly onSettled: ((commandId: string, record: CommandResultRecord) => void) | undefined;
  private activeCommandId: string | null = null;

  constructor(options: CommandDispatcherOptions) {
    this.repoRoot = path.resolve(options.repoRoot);
    this.commandsFile = path.join(this.repoRoot, '.chorus', 'commands.jsonl');
    this.results = new CommandResultStore({ rootDir: this.repoRoot, now: options.now, lockTimeoutMs: options.lockTimeoutMs });
    this.createRuntime = options.createRuntime;
    this.now = options.now ?? Date.now;
    this.defaultTimeoutMs = options.defaultTimeoutMs ?? 120_000;
    this.promptBuilder = options.promptBuilder;
    this.onSettled = options.onSettled;
  }

  getActiveCommandId(): string | null {
    return this.activeCommandId;
  }

  /** 触发单条异步派发；返回 202 语义（accepted）而不等待模型结果。 */
  dispatch(commandId: string, options: DispatchOptions = {}): DispatchOutcome {
    const command = readCommandsFile(this.commandsFile).find((item) => item.id === commandId);
    if (!command) return { kind: 'not-found', commandId };
    if (this.activeCommandId !== null) {
      return { kind: 'conflict', commandId, reason: 'runtime-busy', status: 'running' };
    }
    const existing = this.results.get(commandId);
    if (existing && existing.status !== 'failed') {
      return { kind: 'conflict', commandId, reason: 'already-dispatched', status: existing.status };
    }
    // 最新结果 failed 时允许重试：追加新 running（attempt+1），历史结果行保留。
    const started = this.results.start(commandId, { allowRetry: true });
    if (!started.started) {
      return { kind: 'conflict', commandId, reason: 'already-dispatched', status: started.existing.status };
    }
    this.activeCommandId = commandId;
    void this.execute(command, options);
    return { kind: 'accepted', commandId, status: 'running', result: started.result };
  }

  /** 轮询直到命令进入 completed/failed（测试与证据脚本用；超时返回当前记录）。 */
  async waitForSettled(commandId: string, options: { timeoutMs?: number; pollMs?: number } = {}): Promise<CommandResultRecord | undefined> {
    const deadline = this.now() + (options.timeoutMs ?? 180_000);
    while (this.now() <= deadline) {
      const record = this.results.get(commandId);
      if (record && record.status !== 'running') return record;
      await new Promise((resolve) => setTimeout(resolve, options.pollMs ?? 100));
    }
    return this.results.get(commandId);
  }

  getResult(commandId: string): CommandResultRecord | undefined {
    return this.results.get(commandId);
  }

  listResults(): CommandResultRecord[] {
    return this.results.list();
  }

  private async execute(command: CommandRecord, options: DispatchOptions): Promise<void> {
    const startedAt = Date.now();
    let runtime: LeadRuntime | null = null;
    let settledRecord: CommandResultRecord | null = null;
    try {
      let turn: ExecuteTurnResult;
      if (options.executeTurn) {
        turn = await options.executeTurn(command);
      } else {
        runtime = this.createRuntime();
        const prompt = this.promptBuilder ? this.promptBuilder(command.text) : command.text;
        turn = await runtime.runLeadTurn(prompt, { timeoutMs: options.timeoutMs ?? this.defaultTimeoutMs });
      }
      const durationMs = Date.now() - startedAt;
      if (turn.finishReason === 'error') {
        settledRecord = this.results.fail(command.id, {
          error: { category: 'protocol', name: 'RuntimeTurnError', message: `finishReason=error: ${turn.finalResponse.slice(0, 1500)}` },
          durationMs,
        });
      } else {
        settledRecord = this.results.complete(command.id, {
          result: turn.finalResponse,
          finishReason: turn.finishReason,
          sessionId: turn.sessionId,
          durationMs,
          resumed: turn.resumed ?? false,
          resumeReason: turn.resumeReason ?? null,
          route: turn.route,
          slowReview: turn.slowReview,
          slowLeaderStatus: turn.slowLeaderStatus,
          slowLeaderDissent: turn.slowLeaderDissent,
          truncated: turn.truncated,
        });
      }
    } catch (error) {
      try {
        settledRecord = this.results.fail(command.id, { error: toResultError(error), durationMs: Date.now() - startedAt });
      } catch {
        /* 结果落盘失败也不伪造成功；保持 running 记录，后续可人工排查 */
      }
    } finally {
      if (runtime) await runtime.close().catch(() => undefined);
      this.activeCommandId = null;
      if (settledRecord) this.notifySettled(command.id, settledRecord);
    }
  }

  private notifySettled(commandId: string, record: CommandResultRecord): void {
    try {
      this.onSettled?.(commandId, record);
    } catch {
      /* 回调异常不影响已落盘结果 */
    }
  }
}
