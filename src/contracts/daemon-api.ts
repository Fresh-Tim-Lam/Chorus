/**
 * Chorus daemon 数据层类型（S2-1）。
 *
 * 数据来自工作区 `.chorus/` 下四个来源：`workspace.json`（工作区 + 开发团队 roster）、
 * `tasks/board.jsonl`（任务板回放）、`metrics/events.jsonl`（时间线）、
 * `commands.jsonl`（用户命令）。这里只描述只读视图与 API 传输形状，不包含 HTTP 细节。
 * B2：contracts 不依赖 daemon/runtime/tasks 实现，TaskView 仅以同形 DTO 表达。
 */

/** 工作区元数据文件 schema（tracked seed：.chorus/workspace.json）。 */
export const WORKSPACE_SCHEMA = 'chorus/workspace/v1';
/** `/api/workspace` 快照 schema。 */
export const SNAPSHOT_SCHEMA = 'chorus/workspace-snapshot/v1';

/** 开发团队成员（当前 DSH 过渡团队；S3 起用 taskTeams 替换）。 */
export interface TeamMember {
  id: string;
  name: string;
  role: string;
  domain: string;
  status: string;
}

/** 任务团队（S3 迁移后启用；S2 种子为空数组）。 */
export interface TaskTeam {
  id: string; name: string;
  status?: string;
  members?: string[];
  claimMode?: 'lead-assigned' | 'autonomous'; // chorus-dev 自主接单模式
}

export interface WorkspaceMeta {
  schema: string;
  id: string;
  name: string;
  /** 工作区根相对路径（相对仓库根，当前为 "."）。 */
  root: string;
  status: string;
  createdAt?: number;
  updatedAt?: number;
  developmentTeam: TeamMember[];
  taskTeams: TaskTeam[];
  notes: string[];
}

/** 任务板回放的只读任务形状（B2：与 tasks/task-store StoredTask 同形，contracts 不依赖任务实现）。 */
export interface TaskView { id: string; title: string; acceptance?: string; writeScopes: string[]; evidence: string[]; status: 'ready' | 'in_progress' | 'completed'; revision: number; attempts: number; createdAt: number; readyAt?: number; ownerId?: string; claimedAt?: number; completedAt?: number; }

/** 时间线事件（.chorus/metrics/events.jsonl 一行，ts 为 epoch ms）。 */
export interface TimelineEvent {
  ts: number;
  kind: string;
  [key: string]: unknown;
}

/** 用户命令（append-only .chorus/commands.jsonl 一行）。 */
export interface CommandRecord {
  id: string;
  text: string;
  actor: string;
  status: 'pending';
  ts: number;
  /** S3-3c 队列：runtime=自动切片队列；缺省/legacy=旧手工路径（不自动执行）。 */
  channel?: 'legacy' | 'runtime';
}

export interface WorkspaceCounts {
  tasks: number;
  byStatus: Record<string, number>;
  events: number;
  commands: number;
  commandsPending: number;
}

/** 读取容错时的自检信息：坏行计数 / 缺失文件 / workspace.json 是否非法。 */
export interface WorkspaceWarnings {
  corruptJsonLines: number;
  missingFiles: string[];
  invalidWorkspaceJson: boolean;
}

export interface TeamView {
  developmentTeam: TeamMember[];
  taskTeams: TaskTeam[];
}

/** `GET /api/workspace` 返回的快照。 */
export interface WorkspaceSnapshot {
  schema: typeof SNAPSHOT_SCHEMA;
  generatedAt: number;
  workspace: WorkspaceMeta;
  team: TeamView;
  counts: WorkspaceCounts;
  recentEvents: TimelineEvent[];
  recentCommands: CommandRecord[];
  warnings: WorkspaceWarnings;
}
