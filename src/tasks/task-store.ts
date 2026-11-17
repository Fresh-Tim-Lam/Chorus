/**
 * 持久任务板：JSONL 追加式日志 + last-write-wins 回放（B0-1）。
 *
 * 与 `task-board.ts` 的分工：N1 基准要可复现（内存态 + 虚拟时钟），这里要跨进程持久
 * （真实时间 + CLI）。两者共享状态词汇，但存储与时间来源不同，不共享实例。
 *
 * 并发语义（B0-1 F1 修复）：create / claim / complete 都在 `.chorus/tasks/board.lock`
 * 进程互斥锁内执行；取得锁后先丢弃内存快照、重新回放 board，再做校验与写入。
 * 因此 stale 实例不会用旧状态覆盖新状态（lost-update），也不会重复分配 id / seq；
 * 崩溃残留锁超过 lockStaleMs 由下一个写者清理；读操作（get/list）不取锁，读到的是本实例快照。
 *
 * 日志（append-only，一行一个 JSON）：`{ schema, seq, ts, type, task }`，task 是完整快照；
 * 回放取每个 task.id 的最后一条快照，`seq` 只用于审计。
 * 状态变更同时写 `.chorus/metrics/events.jsonl`（复用 EventLog），kind 固定为
 * task.created / task.claimed / task.completed / task.completion_rejected。
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { EventLog } from '../metrics/event-log.js';
import { withBoardLock } from './board-lock.js';
import { isWorkspaceRelativePath, normalizeWorkspacePath, normalizeWriteScopes } from './workspace-path.js';

export const RECORD_SCHEMA = 'chorus/task-record/v1';
export const DEFAULT_BOARD_PATH = '.chorus/tasks/board.jsonl';
export const DEFAULT_EVENTS_PATH = '.chorus/metrics/events.jsonl';

export type PersistentTaskStatus = 'ready' | 'in_progress' | 'completed';

export interface StoredTask {
  id: string;
  title: string;
  acceptance?: string;
  writeScopes: string[];
  evidence: string[];
  status: PersistentTaskStatus;
  revision: number;
  attempts: number;
  createdAt: number;
  readyAt?: number;
  ownerId?: string;
  claimedAt?: number;
  completedAt?: number;
}

export interface CreateTaskInput {
  title: string;
  acceptance?: string;
  writeScopes?: string[];
  /** 显式 id（测试/迁移用）；默认按 T-0001 递增。 */
  id?: string;
}

export interface TaskStoreOptions {
  /** workspace 根目录，默认 process.cwd()。 */
  rootDir?: string;
  /** 任务板日志路径（相对 rootDir），默认 .chorus/tasks/board.jsonl。 */
  boardFile?: string;
  /** 事件日志路径（相对 rootDir），默认 .chorus/metrics/events.jsonl。 */
  eventsFile?: string;
  /** 锁文件路径（相对 rootDir），默认与 board 同目录的 board.lock。 */
  lockFile?: string;
  /** 锁获取超时；省略用 board-lock 默认（2000ms）。 */
  lockTimeoutMs?: number;
  /** 残留锁判定阈值；省略用 board-lock 默认（10000ms）。 */
  lockStaleMs?: number;
  /** 时间来源（测试注入），默认 Date.now；生产路径必须是真实时间。 */
  now?: () => number;
}

export interface TaskOperationResult {
  ok: boolean;
  task?: StoredTask;
  reason?: string;
}

interface JournalRecord {
  schema: string;
  seq: number;
  ts: number;
  type: 'created' | 'claimed' | 'completed' | 'completion_rejected';
  task: StoredTask;
  agent?: string;
  reason?: string;
}

function copyTask(task: StoredTask): StoredTask {
  return { ...task, writeScopes: [...task.writeScopes], evidence: [...task.evidence] };
}

export class TaskStore {
  readonly rootDir: string;
  readonly boardFile: string;
  readonly eventsFile: string;
  readonly lockFile: string;

  private readonly events: EventLog;
  private readonly now: () => number;
  private readonly lockTimeoutMs: number | undefined;
  private readonly lockStaleMs: number | undefined;
  private readonly tasks = new Map<string, StoredTask>();
  private seq = 0;

  constructor(options: TaskStoreOptions = {}) {
    this.rootDir = path.resolve(options.rootDir ?? process.cwd());
    this.boardFile = options.boardFile
      ? path.resolve(this.rootDir, options.boardFile)
      : path.join(this.rootDir, DEFAULT_BOARD_PATH);
    this.eventsFile = options.eventsFile
      ? path.resolve(this.rootDir, options.eventsFile)
      : path.join(this.rootDir, DEFAULT_EVENTS_PATH);
    this.lockFile = options.lockFile
      ? path.resolve(this.rootDir, options.lockFile)
      : path.join(path.dirname(this.boardFile), 'board.lock');
    this.lockTimeoutMs = options.lockTimeoutMs;
    this.lockStaleMs = options.lockStaleMs;
    this.now = options.now ?? Date.now;
    this.events = new EventLog(this.eventsFile);
    this.load();
  }

  create(input: CreateTaskInput): StoredTask {
    return this.withLock(() => {
      const title = input.title?.trim();
      if (!title) throw new Error('task create: --title must be non-empty');
      const writeScopes = normalizeWriteScopes(input.writeScopes ?? []);
      const id = input.id?.trim() || this.nextId();
      if (this.tasks.has(id)) throw new Error(`task create: duplicate id ${id}`);
      const ts = this.now();
      const task: StoredTask = {
        id,
        title,
        acceptance: input.acceptance?.trim() || undefined,
        writeScopes,
        evidence: [],
        status: 'ready',
        revision: 0,
        attempts: 0,
        createdAt: ts,
        readyAt: ts,
      };
      this.tasks.set(id, task);
      this.persist('created', task, ts);
      this.events.append('task.created', { task: id, title, writeScopes }, ts);
      return copyTask(task);
    });
  }

  claim(id: string, agent: string): TaskOperationResult {
    return this.withLock(() => {
      const agentId = agent?.trim();
      if (!agentId) return { ok: false, reason: 'missing-agent' };
      const taskId = id.trim();
      const task = this.tasks.get(taskId);
      if (!task) return { ok: false, reason: `unknown-task:${taskId}` };
      if (task.status === 'in_progress') return { ok: false, reason: 'already-owned' };
      if (task.status !== 'ready') return { ok: false, reason: `not-claimable:${task.status}` };
      const ts = this.now();
      const updated: StoredTask = {
        ...task,
        status: 'in_progress',
        ownerId: agentId,
        claimedAt: ts,
        attempts: task.attempts + 1,
        revision: task.revision + 1,
      };
      this.tasks.set(taskId, updated);
      this.persist('claimed', updated, ts, { agent: agentId });
      this.events.append('task.claimed', { task: taskId, agent: agentId, revision: updated.revision }, ts);
      return { ok: true, task: copyTask(updated) };
    });
  }

  /**
   * 完成校验顺序：任务存在 → 状态（completed 报 already-completed，其余非 in_progress
   * 报 not-in-progress:状态）→ owner → evidence 非空 → 每个 evidence 为 workspace 相对路径。
   * 任何拒绝都写 task.completion_rejected 事件并返回原因。
   */
  complete(id: string, agent: string, evidence: string[]): TaskOperationResult {
    return this.withLock(() => {
      const taskId = id.trim();
      const agentId = agent?.trim() ?? '';
      const task = this.tasks.get(taskId);
      if (!task) {
        this.events.append('task.completion_rejected', { task: taskId, agent: agentId, reason: 'unknown-task' }, this.now());
        return { ok: false, reason: `unknown-task:${taskId}` };
      }
      if (task.status !== 'in_progress') {
        const reason = task.status === 'completed' && task.ownerId === agentId
          ? 'already-completed'
          : `not-in-progress:${task.status}`;
        return this.rejectCompletion(task, agentId, reason);
      }
      if (task.ownerId !== agentId) return this.rejectCompletion(task, agentId, 'not-owner');
      const items = evidence ?? [];
      if (items.length === 0) return this.rejectCompletion(task, agentId, 'missing-evidence');
      const normalized: string[] = [];
      for (const item of items) {
        if (!isWorkspaceRelativePath(item)) {
          return this.rejectCompletion(task, agentId, `invalid-evidence-path:${String(item)}`);
        }
        normalized.push(normalizeWorkspacePath(item));
      }
      const ts = this.now();
      const updated: StoredTask = {
        ...task,
        status: 'completed',
        evidence: normalized,
        completedAt: ts,
        revision: task.revision + 1,
      };
      this.tasks.set(taskId, updated);
      this.persist('completed', updated, ts, { agent: agentId });
      this.events.append('task.completed', { task: taskId, agent: agentId, evidence: normalized, revision: updated.revision }, ts);
      return { ok: true, task: copyTask(updated) };
    });
  }

  get(id: string): StoredTask | undefined {
    const task = this.tasks.get(id.trim());
    return task ? copyTask(task) : undefined;
  }

  list(): StoredTask[] {
    return [...this.tasks.values()]
      .map(copyTask)
      .sort((left, right) => left.createdAt - right.createdAt || left.id.localeCompare(right.id));
  }

  /** 锁内重读：丢弃本实例快照，从 board 回放最新状态，避免 stale lost-update。 */
  private withLock<T>(operation: () => T): T {
    return withBoardLock(
      { path: this.lockFile, timeoutMs: this.lockTimeoutMs, staleMs: this.lockStaleMs },
      () => {
        this.reload();
        return operation();
      },
    );
  }

  private reload(): void {
    this.tasks.clear();
    this.seq = 0;
    this.load();
  }

  private rejectCompletion(task: StoredTask, agent: string, reason: string): TaskOperationResult {
    const ts = this.now();
    this.persist('completion_rejected', task, ts, { agent, reason });
    this.events.append('task.completion_rejected', { task: task.id, agent, reason }, ts);
    return { ok: false, task: copyTask(task), reason };
  }

  private persist(
    type: JournalRecord['type'],
    task: StoredTask,
    ts: number,
    detail: { agent?: string; reason?: string } = {},
  ): void {
    mkdirSync(path.dirname(this.boardFile), { recursive: true });
    this.seq += 1;
    const record: JournalRecord = { schema: RECORD_SCHEMA, seq: this.seq, ts, type, task: copyTask(task) };
    if (detail.agent) record.agent = detail.agent;
    if (detail.reason) record.reason = detail.reason;
    appendFileSync(this.boardFile, `${JSON.stringify(record)}\n`);
  }

  private load(): void {
    if (!existsSync(this.boardFile)) return;
    const lines = readFileSync(this.boardFile, 'utf8').split(/\r?\n/);
    let lineNumber = 0;
    for (const line of lines) {
      lineNumber += 1;
      const trimmed = line.trim();
      if (trimmed === '') continue;
      let record: JournalRecord;
      try {
        record = JSON.parse(trimmed) as JournalRecord;
      } catch {
        throw new Error(`task board corrupt: ${this.boardFile} line ${lineNumber} is not JSON`);
      }
      const task = record?.task;
      if (record?.schema !== RECORD_SCHEMA || typeof task?.id !== 'string') {
        throw new Error(`task board corrupt: ${this.boardFile} line ${lineNumber} has unexpected record shape`);
      }
      // 拒绝事件不改状态：只记录审计；其余记录用快照覆盖（last-write-wins）。
      if (record.type !== 'completion_rejected') this.tasks.set(task.id, copyTask(task));
      if (typeof record.seq === 'number' && record.seq > this.seq) this.seq = record.seq;
    }
  }

  private nextId(): string {
    let max = 0;
    for (const id of this.tasks.keys()) {
      const match = /^T-(\d+)$/.exec(id);
      const digits = match?.[1];
      if (digits !== undefined) max = Math.max(max, Number.parseInt(digits, 10));
    }
    return `T-${String(max + 1).padStart(4, '0')}`;
  }
}
