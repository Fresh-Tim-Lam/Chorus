/**
 * 任务板：任务状态与 CAS 认领的最小实现（N1 骨架）。
 *
 * 状态：pending → ready → in_progress → completed；另有 skipped（拒绝/放弃）。
 * 每次变更 revision+1；claim 必须基于当前 revision（单线程调用方仍保留 CAS 语义）。
 * 写域只做告警数据来源，不在这里加锁；并发由调度方串行化。
 */
import type { EventLog } from '../metrics/event-log.js';

export type TaskStatus = 'pending' | 'ready' | 'in_progress' | 'completed' | 'skipped';

export interface TaskDefinition {
  id: string;
  class: string;
  title: string;
  evidence: string[];
  writeScopes?: string[];
  scenario?: string;
}

export interface TaskState extends TaskDefinition {
  status: TaskStatus;
  revision: number;
  ownerId?: string;
  attempts: number;
  readyAt?: number;
  claimedAt?: number;
  completedAt?: number;
  finalEvidence?: string[];
  skipReason?: string;
}

export interface ClaimResult {
  ok: boolean;
  task?: TaskState;
  reason?: string;
}

export interface CompleteResult {
  ok: boolean;
  task?: TaskState;
  reason?: string;
}

export class TaskBoard {
  private readonly tasks = new Map<string, TaskState>();

  constructor(
    private readonly events: EventLog,
    private readonly now: () => number,
  ) {}

  add(definition: TaskDefinition): TaskState {
    const task: TaskState = {
      ...definition,
      evidence: definition.evidence,
      writeScopes: definition.writeScopes ?? [],
      status: 'pending',
      revision: 0,
      attempts: 0,
    };
    this.tasks.set(task.id, task);
    this.events.append('task_created', { task: task.id, class: task.class }, this.now());
    return this.copy(task);
  }

  markReady(id: string): TaskState {
    const task = this.require(id);
    if (task.status !== 'pending') throw new Error(`markReady: ${id} is ${task.status}`);
    task.status = 'ready';
    task.readyAt = this.now();
    task.revision += 1;
    this.events.append('task_ready', { task: id, class: task.class }, this.now());
    return this.copy(task);
  }

  claim(id: string, agentId: string): ClaimResult {
    const task = this.require(id);
    if (task.status !== 'ready') return { ok: false, reason: `not-ready:${task.status}` };
    if (task.ownerId !== undefined) return { ok: false, reason: 'already-owned' };
    task.status = 'in_progress';
    task.ownerId = agentId;
    task.claimedAt = this.now();
    task.attempts += 1;
    task.revision += 1;
    this.events.append('claim', { task: id, agent: agentId, attempt: task.attempts, revision: task.revision }, this.now());
    return { ok: true, task: this.copy(task) };
  }

  complete(id: string, agentId: string, evidence: string[]): CompleteResult {
    const task = this.require(id);
    if (task.status !== 'in_progress' || task.ownerId !== agentId) {
      return { ok: false, reason: 'not-owner' };
    }
    if (evidence.length === 0) {
      this.events.append('complete_rejected', { task: id, agent: agentId, reason: 'missing-evidence' }, this.now());
      return { ok: false, reason: 'missing-evidence' };
    }
    task.status = 'completed';
    task.completedAt = this.now();
    task.finalEvidence = [...evidence];
    task.revision += 1;
    this.events.append('complete', { task: id, agent: agentId, evidence, revision: task.revision }, this.now());
    return { ok: true, task: this.copy(task) };
  }

  reopen(id: string, agentId: string, reason: string): TaskState {
    const task = this.require(id);
    if (task.status !== 'in_progress') throw new Error(`reopen: ${id} is ${task.status}`);
    task.status = 'ready';
    task.ownerId = undefined;
    task.readyAt = this.now();
    task.revision += 1;
    this.events.append('reopen', { task: id, agent: agentId, reason, revision: task.revision }, this.now());
    return this.copy(task);
  }

  skip(id: string, reason: string): TaskState {
    const task = this.require(id);
    task.status = 'skipped';
    task.skipReason = reason;
    task.revision += 1;
    this.events.append('task_skipped', { task: id, reason }, this.now());
    return this.copy(task);
  }

  get(id: string): TaskState {
    return this.copy(this.require(id));
  }

  list(): TaskState[] {
    return [...this.tasks.values()].map((task) => this.copy(task));
  }

  listReady(): TaskState[] {
    return this.list().filter((task) => task.status === 'ready');
  }

  listInFlight(): TaskState[] {
    return this.list().filter((task) => task.status === 'in_progress');
  }

  private require(id: string): TaskState {
    const task = this.tasks.get(id);
    if (!task) throw new Error(`unknown task ${id}`);
    return task;
  }

  private copy(task: TaskState): TaskState {
    return { ...task, evidence: [...task.evidence], writeScopes: [...(task.writeScopes ?? [])] };
  }
}
