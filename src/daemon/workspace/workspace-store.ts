/**
 * Chorus workspace 数据层（S2-1）：只读聚合 `.chorus/` 下的工作区状态。
 *
 * 数据源：`workspace.json`（工作区 + 开发团队 roster + taskTeams）、`tasks/board.jsonl`
 * （任务板 last-write-wins 只读回放）、`metrics/events.jsonl`（时间线）、`commands.jsonl`
 * （CommandStore）。所有读取容错：缺失返回空集并登记 warning，坏行跳过计数，不抛错。
 * 写入只经 CommandStore.appendCommand；本层不修改任务板/事件流。
 */
import path from 'node:path';
import { CommandStore } from '../../runtime/dispatch/command-store.js';
import { isRecord, readJsonlTolerant, readJsonObjectTolerant } from '../../runtime/dispatch/jsonl.js';
import {
  SNAPSHOT_SCHEMA,
  WORKSPACE_SCHEMA,
  type CommandRecord,
  type TaskTeam,
  type TaskView,
  type TeamMember,
  type TeamView,
  type TimelineEvent,
  type WorkspaceCounts,
  type WorkspaceMeta,
  type WorkspaceSnapshot,
  type WorkspaceWarnings,
} from '../../contracts/daemon-api.js';

export const DEFAULT_WORKSPACE_ID = 'chorus';
export const DEFAULT_WORKSPACE_NAME = 'Chorus';
export const DEFAULT_WORKSPACE_ROOT = '.';
export const DEFAULT_EVENT_LIMIT = 50;
export const MAX_EVENT_LIMIT = 500;
export const SNAPSHOT_EVENT_LIMIT = 10;
export const SNAPSHOT_COMMAND_LIMIT = 5;

export interface WorkspaceStoreOptions {
  /** 工作区根目录（仓库根）。 */
  rootDir: string;
  /** 时间来源（测试注入），默认 Date.now。 */
  now?: () => number;
  lockTimeoutMs?: number;
}

export interface TaskReadResult {
  tasks: TaskView[];
  skippedLines: number;
  missing: boolean;
}

export interface EventReadResult {
  events: TimelineEvent[];
  skippedLines: number;
  missing: boolean;
}

/** 会改变任务状态的任务板记录类型（completion_rejected 只审计、不改状态）。 */
const STATEFUL_TASK_RECORDS = new Set(['created', 'claimed', 'completed']);

function asTeamMember(value: unknown): TeamMember | undefined {
  if (!isRecord(value)) return undefined;
  const { id, name, role, domain, status } = value;
  if (typeof id !== 'string' || typeof name !== 'string' || typeof role !== 'string') return undefined;
  if (typeof domain !== 'string' || typeof status !== 'string') return undefined;
  return { id, name, role, domain, status };
}

function asTaskTeam(value: unknown): TaskTeam | undefined {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') return undefined;
  const team: TaskTeam = { id: value.id, name: value.name };
  if (typeof value.status === 'string') team.status = value.status; if (value.claimMode === 'autonomous' || value.claimMode === 'lead-assigned') team.claimMode = value.claimMode;
  if (Array.isArray(value.members)) {
    team.members = value.members.filter((member): member is string => typeof member === 'string');
  }
  return team;
}

function asTimelineEvent(value: unknown): TimelineEvent | undefined {
  if (!isRecord(value)) return undefined;
  if (typeof value.kind !== 'string' || typeof value.ts !== 'number' || !Number.isFinite(value.ts)) return undefined;
  return value as TimelineEvent;
}

export class WorkspaceStore {
  readonly rootDir: string;
  readonly workspaceFile: string;
  readonly boardFile: string;
  readonly eventsFile: string;
  readonly commands: CommandStore;

  private readonly now: () => number;

  constructor(options: WorkspaceStoreOptions) {
    this.rootDir = path.resolve(options.rootDir);
    this.workspaceFile = path.join(this.rootDir, '.chorus', 'workspace.json');
    this.boardFile = path.join(this.rootDir, '.chorus', 'tasks', 'board.jsonl');
    this.eventsFile = path.join(this.rootDir, '.chorus', 'metrics', 'events.jsonl');
    this.now = options.now ?? Date.now;
    this.commands = new CommandStore({ rootDir: this.rootDir, now: options.now, lockTimeoutMs: options.lockTimeoutMs });
  }

  /** 读取工作区元数据；缺失/非法时回退到默认空工作区并标记 invalid。 */
  readWorkspace(): { workspace: WorkspaceMeta; invalid: boolean } {
    const fallback: WorkspaceMeta = {
      schema: WORKSPACE_SCHEMA,
      id: DEFAULT_WORKSPACE_ID,
      name: DEFAULT_WORKSPACE_NAME,
      root: DEFAULT_WORKSPACE_ROOT,
      status: 'unknown',
      developmentTeam: [],
      taskTeams: [],
      notes: [],
    };
    const result = readJsonObjectTolerant(this.workspaceFile);
    if (result.value === undefined) return { workspace: fallback, invalid: result.invalid || result.missing };
    const raw = result.value;
    const workspace: WorkspaceMeta = {
      schema: typeof raw.schema === 'string' ? raw.schema : WORKSPACE_SCHEMA,
      id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : DEFAULT_WORKSPACE_ID,
      name: typeof raw.name === 'string' && raw.name.length > 0 ? raw.name : DEFAULT_WORKSPACE_NAME,
      root: typeof raw.root === 'string' ? raw.root : DEFAULT_WORKSPACE_ROOT,
      status: typeof raw.status === 'string' ? raw.status : 'unknown',
      developmentTeam: Array.isArray(raw.developmentTeam)
        ? raw.developmentTeam.map(asTeamMember).filter((member): member is TeamMember => member !== undefined)
        : [],
      taskTeams: Array.isArray(raw.taskTeams)
        ? raw.taskTeams.map(asTaskTeam).filter((team): team is TaskTeam => team !== undefined)
        : [],
      notes: Array.isArray(raw.notes) ? raw.notes.filter((note): note is string => typeof note === 'string') : [],
    };
    if (typeof raw.createdAt === 'number') workspace.createdAt = raw.createdAt;
    if (typeof raw.updatedAt === 'number') workspace.updatedAt = raw.updatedAt;
    return { workspace, invalid: false };
  }

  getTeam(): TeamView {
    const { workspace } = this.readWorkspace();
    return { developmentTeam: workspace.developmentTeam, taskTeams: workspace.taskTeams };
  }

  /** 只读回放任务板：每个 task.id 取最后一条快照；completion_rejected 不改状态；坏行计数。 */
  readTasks(): TaskReadResult {
    const result = readJsonlTolerant<Record<string, unknown>>(this.boardFile);
    const byId = new Map<string, TaskView>();
    let skippedLines = result.skippedLines;
    for (const record of result.records) {
      const { type, task } = record;
      if (typeof type !== 'string' || !isRecord(task) || typeof task.id !== 'string' || task.id.length === 0) {
        skippedLines += 1;
        continue;
      }
      if (type === 'completion_rejected') continue;
      if (!STATEFUL_TASK_RECORDS.has(type)) {
        skippedLines += 1;
        continue;
      }
      byId.set(task.id, task as unknown as TaskView);
    }
    const tasks = [...byId.values()].sort(
      (left, right) => (left.createdAt ?? 0) - (right.createdAt ?? 0) || left.id.localeCompare(right.id),
    );
    return { tasks, skippedLines, missing: result.missing };
  }

  listTasks(): TaskView[] {
    return this.readTasks().tasks;
  }

  getTask(id: string): TaskView | undefined {
    const taskId = id.trim();
    if (taskId === '') return undefined;
    return this.listTasks().find((task) => task.id === taskId);
  }

  readEvents(): EventReadResult {
    const result = readJsonlTolerant<TimelineEvent>(this.eventsFile);
    const events: TimelineEvent[] = [];
    let skippedLines = result.skippedLines;
    for (const record of result.records) {
      const event = asTimelineEvent(record);
      if (event) events.push(event);
      else skippedLines += 1;
    }
    return { events, skippedLines, missing: result.missing };
  }

  /** 时间线：新的在前；limit 夹在 1..MAX_EVENT_LIMIT。 */
  listEvents(limit: number = DEFAULT_EVENT_LIMIT): TimelineEvent[] {
    const requested = Number.isFinite(limit) ? Math.trunc(limit) : DEFAULT_EVENT_LIMIT;
    const safeLimit = Math.min(Math.max(requested, 1), MAX_EVENT_LIMIT);
    return [...this.readEvents().events].sort((left, right) => right.ts - left.ts).slice(0, safeLimit);
  }

  listCommands(): CommandRecord[] {
    return this.commands.listCommands();
  }

  /** 5 屏首页快照：工作区/团队/计数/最近事件/最近命令/读取 warning。 */
  getSnapshot(): WorkspaceSnapshot {
    const { workspace, invalid } = this.readWorkspace();
    const taskResult = this.readTasks();
    const eventResult = this.readEvents();
    const commandResult = this.commands.read();
    const byStatus: Record<string, number> = {};
    for (const task of taskResult.tasks) byStatus[task.status] = (byStatus[task.status] ?? 0) + 1;
    const missingFiles: string[] = [];
    if (taskResult.missing) missingFiles.push('.chorus/tasks/board.jsonl');
    if (eventResult.missing) missingFiles.push('.chorus/metrics/events.jsonl');
    if (commandResult.missing) missingFiles.push('.chorus/commands.jsonl');
    const counts: WorkspaceCounts = {
      tasks: taskResult.tasks.length,
      byStatus,
      events: eventResult.events.length,
      commands: commandResult.commands.length,
      commandsPending: commandResult.commands.filter((command) => command.status === 'pending').length,
    };
    const warnings: WorkspaceWarnings = {
      corruptJsonLines: taskResult.skippedLines + eventResult.skippedLines + commandResult.skippedLines,
      missingFiles,
      invalidWorkspaceJson: invalid,
    };
    const recentEvents = [...eventResult.events].sort((left, right) => right.ts - left.ts).slice(0, SNAPSHOT_EVENT_LIMIT);
    const recentCommands = commandResult.commands.slice(-SNAPSHOT_COMMAND_LIMIT).reverse();
    return {
      schema: SNAPSHOT_SCHEMA,
      generatedAt: this.now(),
      workspace,
      team: { developmentTeam: workspace.developmentTeam, taskTeams: workspace.taskTeams },
      counts,
      recentEvents,
      recentCommands,
      warnings,
    };
  }
}
