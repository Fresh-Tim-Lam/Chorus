/**
 * Chorus 命令结果存储（S3-3a）：append-only `.chorus/command-results.jsonl`。
 *
 * 一条命令派发后按 running → completed/failed 追加记录（同 commandId 最后一次生效）；
 * 命令日志 `.chorus/commands.jsonl` 本身不改写。写入按 `.chorus/command-results.lock`
 * 跨进程串行；读取容错（坏行跳过计数），未知字段忽略。幂等由调用方（dispatcher）在锁内判定：
 * 同一 commandId 已有 running/completed/failed 记录时不再启动新执行。
 */
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { withBoardLock } from '../../tasks/board-lock.js';

export type CommandResultStatus = 'running' | 'completed' | 'failed';

export interface CommandResultError {
  category: string;
  name: string;
  message: string;
}

export interface CommandResultRecord {
  commandId: string;
  status: CommandResultStatus;
  /** 第几次执行（failed 后可重试，追加新记录，attempt 递增；历史行保留）。 */
  attempt?: number;
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  sessionId?: string;
  result?: string;
  finishReason?: string | null;
  /** S3-3b-2：本轮是否从持久 Lead session resume（false 时 resumeReason 说明原因）。 */
  resumed?: boolean;
  resumeReason?: string | null;
  /** S3-3c 切片：fast leader 路由（answer=直接回答，delegate=worker 执行）。 */
  route?: 'answer' | 'delegate';
  /** S3-3c 慢 leader：是否实际请求审查（失败也算 true；普通任务 false/skipped）。 */
  slowReview?: boolean;
  slowLeaderStatus?: 'skipped' | 'completed' | 'failed';
  slowLeaderDissent?: boolean;
  /** worker 因 max-tokens 截断（结果不完整，状态仍 completed 但 UI 必须提示）。 */
  truncated?: boolean;
  error?: CommandResultError;
}

export interface CommandResultStoreOptions {
  rootDir: string;
  now?: () => number;
  lockTimeoutMs?: number;
}

export interface CommandResultReadResult {
  results: Map<string, CommandResultRecord>;
  skippedLines: number;
  missing: boolean;
}

const RESULTS_PATH = ['.chorus', 'command-results.jsonl'];
const LOCK_PATH = ['.chorus', 'command-results.lock'];

function isResultRecord(value: unknown): value is CommandResultRecord {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.commandId === 'string'
    && (record.status === 'running' || record.status === 'completed' || record.status === 'failed')
    && typeof record.startedAt === 'string';
}

export class CommandResultStore {
  readonly rootDir: string;
  readonly resultsFile: string;
  readonly lockFile: string;

  private readonly now: () => number;
  private readonly lockTimeoutMs: number | undefined;

  constructor(options: CommandResultStoreOptions) {
    this.rootDir = path.resolve(options.rootDir);
    this.resultsFile = path.join(this.rootDir, ...RESULTS_PATH);
    this.lockFile = path.join(this.rootDir, ...LOCK_PATH);
    this.now = options.now ?? Date.now;
    this.lockTimeoutMs = options.lockTimeoutMs;
  }

  /** 容错读取：同 commandId 取最后一条；坏行/非对象行跳过计数。 */
  read(): CommandResultReadResult {
    let text: string;
    try {
      text = readFileSync(this.resultsFile, 'utf8');
    } catch {
      return { results: new Map(), skippedLines: 0, missing: true };
    }
    const results = new Map<string, CommandResultRecord>();
    let skippedLines = 0;
    for (const line of text.split(/\r?\n/)) {
      if (line.trim() === '') continue;
      try {
        const value: unknown = JSON.parse(line);
        if (isResultRecord(value)) results.set(value.commandId, value);
        else skippedLines += 1;
      } catch {
        skippedLines += 1;
      }
    }
    return { results, skippedLines, missing: false };
  }

  list(): CommandResultRecord[] {
    return [...this.read().results.values()].sort((left, right) => left.startedAt.localeCompare(right.startedAt));
  }

  get(commandId: string): CommandResultRecord | undefined {
    return this.read().results.get(commandId);
  }

  /**
   * 抢占一条命令的执行权：锁内重读最新结果。
   * - 无结果：追加 running（attempt=1）；
   * - 最新结果 failed 且 allowRetry=true：追加新的 running（attempt+1，历史行保留，可重试）；
   * - 其他（running/completed 或未开重试）：返回 not-started。
   * 跨进程并发只有一个调用能拿到 started。
   */
  start(
    commandId: string,
    options: { allowRetry?: boolean } = {},
  ): { started: true; result: CommandResultRecord } | { started: false; existing: CommandResultRecord } {
    return withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, () => {
      const current = this.read().results.get(commandId);
      const retrying = current !== undefined && options.allowRetry === true && current.status === 'failed';
      if (current && !retrying) return { started: false as const, existing: current };
      const result: CommandResultRecord = {
        commandId,
        attempt: current === undefined ? 1 : (current.attempt ?? 1) + 1,
        status: 'running',
        startedAt: new Date(this.now()).toISOString(),
      };
      this.append(result);
      return { started: true as const, result };
    });
  }

  /** running → completed；若已不是 running（例如已被并发写 failed）则保留原记录，不伪造成功。 */
  complete(
    commandId: string,
    patch: {
      result: string;
      finishReason: string | null;
      sessionId: string;
      durationMs: number;
      resumed?: boolean;
      resumeReason?: string | null;
      route?: 'answer' | 'delegate';
      slowReview?: boolean;
      slowLeaderStatus?: 'skipped' | 'completed' | 'failed';
      slowLeaderDissent?: boolean;
      truncated?: boolean;
    },
  ): CommandResultRecord {
    return this.transition(commandId, (running) => ({
      ...running,
      status: 'completed',
      completedAt: new Date(this.now()).toISOString(),
      durationMs: patch.durationMs,
      sessionId: patch.sessionId,
      result: patch.result,
      finishReason: patch.finishReason,
      ...(patch.resumed === undefined ? {} : { resumed: patch.resumed }),
      ...(patch.resumeReason === undefined ? {} : { resumeReason: patch.resumeReason }),
      ...(patch.route === undefined ? {} : { route: patch.route }),
      ...(patch.slowReview === undefined ? {} : { slowReview: patch.slowReview }),
      ...(patch.slowLeaderStatus === undefined ? {} : { slowLeaderStatus: patch.slowLeaderStatus }),
      ...(patch.slowLeaderDissent === undefined ? {} : { slowLeaderDissent: patch.slowLeaderDissent }),
      ...(patch.truncated === undefined ? {} : { truncated: patch.truncated }),
    }));
  }

  /** running → failed；保留错误类别与截断后的错误信息，不伪造结果。 */
  fail(commandId: string, patch: { error: CommandResultError; durationMs: number }): CommandResultRecord {
    return this.transition(commandId, (running) => ({
      ...running,
      status: 'failed',
      completedAt: new Date(this.now()).toISOString(),
      durationMs: patch.durationMs,
      error: patch.error,
    }));
  }

  private transition(
    commandId: string,
    build: (running: CommandResultRecord) => CommandResultRecord,
  ): CommandResultRecord {
    return withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, () => {
      const current = this.read().results.get(commandId);
      if (!current || current.status !== 'running') {
        if (!current) throw new Error(`command result not started: ${commandId}`);
        return current;
      }
      const next = build(current);
      this.append(next);
      return next;
    });
  }

  private append(record: CommandResultRecord): void {
    mkdirSync(path.dirname(this.resultsFile), { recursive: true });
    appendFileSync(this.resultsFile, `${JSON.stringify(record)}\n`);
  }
}
