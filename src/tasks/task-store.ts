/** 持久任务板：JSONL append-only + last-write-wins；create/claim/complete 在 board.lock 内重放后写入，避免 lost-update。事件写 metrics EventLog。 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { normalizeDecisionRefs } from '../contracts/decision/execution-signal.js';
import { EventLog } from '../metrics/event-log.js'; import { hasTaskEvent } from '../metrics/event-recovery.js';
import { withBoardLock } from './board-lock.js';
import { isWorkspaceRelativePath, normalizeWorkspacePath, normalizeWriteScopes } from './workspace-path.js';
export const RECORD_SCHEMA = 'chorus/task-record/v1';
export const DEFAULT_BOARD_PATH = '.chorus/tasks/board.jsonl';
export const DEFAULT_EVENTS_PATH = '.chorus/metrics/events.jsonl';
export type PersistentTaskStatus = 'ready' | 'in_progress' | 'completed';
export type TaskGatePhase = 'claim' | 'complete';
export interface TaskGateCheck { blocked: boolean; reason?: string; detail?: string }
export type TaskGateHook = (task: StoredTask, phase: TaskGatePhase) => TaskGateCheck | undefined;
export interface StoredTask {
  id: string; title: string; acceptance?: string; writeScopes: string[]; evidence: string[];
  status: PersistentTaskStatus; revision: number; attempts: number; createdAt: number;
  readyAt?: number; ownerId?: string; claimedAt?: number; completedAt?: number;
  decisionRefs?: string[]; assigneeRole?: string;
}
export interface CreateTaskInput {
  title: string; acceptance?: string; writeScopes?: string[]; decisionRefs?: string[]; assigneeRole?: string;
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
  gateHook?: TaskGateHook;
  /** 证据文件解析根目录；默认 process.cwd，测试可用仓库根而 board 落临时目录。 */
  evidenceRootDir?: string;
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
  return { ...task, writeScopes: [...task.writeScopes], evidence: [...task.evidence], ...(task.decisionRefs ? { decisionRefs: [...task.decisionRefs] } : {}) };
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
  private readonly gateHook?: TaskGateHook;
  private readonly evidenceRootDir: string;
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
    this.gateHook = options.gateHook;
    this.evidenceRootDir = path.resolve(options.evidenceRootDir ?? process.cwd());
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
        ...(normalizeDecisionRefs(input.decisionRefs).length ? { decisionRefs: normalizeDecisionRefs(input.decisionRefs) } : {}),
        ...(input.assigneeRole ? { assigneeRole: input.assigneeRole } : {}),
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
      const gate = this.gateHook?.(task, 'claim');
      if (gate?.blocked) return { ok: false, reason: `pre-read:${gate.reason ?? 'blocked'}` };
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
      for (const item of normalized) {
        if (!existsSync(path.resolve(this.evidenceRootDir, item))) return this.rejectCompletion(task, agentId, `missing-evidence-file:${item}`);
      }
      const gate = this.gateHook?.(task, 'complete');
      if (gate?.blocked) return this.rejectCompletion(task, agentId, `pre-read:${gate.reason ?? 'blocked'}`);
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
      this.events.append('task.completed', { task: taskId, agent: agentId, evidence: normalized, revision: updated.revision, ...(updated.decisionRefs ? { decisionRefs: updated.decisionRefs } : {}) }, ts);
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
    this.reconcileCompletionEvents();
  }

  private reconcileCompletionEvents(): void {
    for (const task of this.tasks.values()) {
      if (task.status !== 'completed') continue;
      if (hasTaskEvent(this.events.events, 'task.completed', task.id, task.revision)) continue;
      this.events.append('task.completed', { task: task.id, agent: task.ownerId ?? '', evidence: task.evidence, revision: task.revision, decisionRefs: task.decisionRefs, recovered: true }, task.completedAt ?? this.now());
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
