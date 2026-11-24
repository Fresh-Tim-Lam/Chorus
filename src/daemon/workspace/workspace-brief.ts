/**
 * 只读工作区简报 + Lead prompt wrapper（S3-3c）。
 *
 * 目的：用户问「总结当前任务/团队状态」时，Lead 不应为了解工作区去调工具/枚举文件，
 * 也不应被 1024 maxTokens 截断；派发时把 workspace 的只读快照压成 ≤4KB 简报注入 prompt，
 * 明确标注「派发时快照、不是实时、不要修改文件」。简报只读 `.chorus/` 聚合，
 * 不读 `.env`/凭证，不含 key。
 */
import { Buffer } from 'node:buffer';
import { WorkspaceStore, type WorkspaceStoreOptions } from './workspace-store.js';
import type { CommandRecord, TaskView, TeamMember, TaskTeam } from '../../contracts/daemon-api.js';

export const BRIEF_MAX_BYTES = 4096;
const CLEAN_MAX = 160;

export interface WorkspaceBrief {
  text: string;
  bytes: number;
  truncated: boolean;
  generatedAt: number;
}

export interface WorkspaceBriefOptions {
  rootDir: string;
  now?: () => number;
  maxBytes?: number;
}

/** 去掉控制字符/换行、折叠空白、按字符截断（避免把多行原始数据注入 prompt）。 */
function clean(value: unknown, max = CLEAN_MAX): string {
  const text = String(value ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function iso(ts: unknown): string {
  const value = typeof ts === 'number' && Number.isFinite(ts) ? ts : Date.parse(String(ts));
  return Number.isFinite(value) ? new Date(value).toISOString() : '—';
}

function taskLine(task: TaskView): string {
  const owner = task.ownerId ? `owner=${clean(task.ownerId, 40)}` : 'owner=—';
  const updated = task.completedAt ?? task.claimedAt ?? task.readyAt ?? task.createdAt;
  return `- ${clean(task.id, 20)} [${clean(task.status, 20)}] ${clean(task.title, 72)} · ${owner} · updated=${iso(updated)}`;
}

function memberLine(member: TeamMember): string {
  return `${clean(member.name, 32)}(${clean(member.role, 28)}/${clean(member.domain, 16)}/${clean(member.status, 16)})`;
}

function teamLine(team: TaskTeam): string {
  const members = team.members && team.members.length > 0 ? `members=${team.members.length}:${team.members.slice(0, 8).map((id) => clean(id, 24)).join(',')}` : 'members=—';
  return `- ${clean(team.id, 24)} name=${clean(team.name, 40)} status=${clean(team.status ?? '—', 16)} claim=${clean(team.claimMode ?? 'lead-assigned', 12)} ${members}`;
}

function buildSections(store: WorkspaceStore, generatedAt: number, limits: { tasks: number; events: number; commands: number; team: boolean }): string[] {
  const snapshot = store.getSnapshot();
  const tasks = store.listTasks();
  const byStatus = Object.entries(snapshot.counts.byStatus).filter(([, count]) => count > 0).map(([status, count]) => `${clean(status, 20)}=${count}`).join(', ') || '—';
  const sections: string[] = [
    '[Chorus 只读工作区简报]',
    `生成时间: ${new Date(generatedAt).toISOString()}（派发时快照，不是实时数据）`,
    `工作区: id=${clean(snapshot.workspace.id)} name=${clean(snapshot.workspace.name)} root=${clean(snapshot.workspace.root)} status=${clean(snapshot.workspace.status)}`,
    `计数: tasks=${snapshot.counts.tasks}${byStatus === '—' ? '' : ` (${byStatus})`} · events=${snapshot.counts.events} · commands=${snapshot.counts.commands} (pending=${snapshot.counts.commandsPending})`,
  ];
  if (limits.team) {
    const team = store.getTeam();
    sections.push(`开发团队(${team.developmentTeam.length}): ${team.developmentTeam.map(memberLine).join(' · ') || '—'}`);
    sections.push(`任务团队(${team.taskTeams.length}):`);
    if (team.taskTeams.length === 0) sections.push('- —');
    else for (const taskTeam of team.taskTeams) sections.push(teamLine(taskTeam));
  }
  if (limits.tasks > 0 && tasks.length > 0) {
    const shown = tasks.slice(-limits.tasks);
    sections.push(`任务简表(${shown.length}/${tasks.length}，最近优先):`);
    for (const task of shown) sections.push(taskLine(task));
    if (tasks.length > shown.length) sections.push(`- …另有 ${tasks.length - shown.length} 条任务未列出`);
  } else {
    sections.push('任务简表: —');
  }
  const events = store.listEvents(limits.events);
  sections.push(`最近事件(${events.length}):`);
  if (events.length === 0) sections.push('- —');
  else for (const event of events) sections.push(`- ${iso(event.ts)} ${clean(event.kind, 40)} ${clean((event as { id?: unknown }).id ?? (event as { taskId?: unknown }).taskId ?? '', 40)}`.trim());
  const commands = store.listCommands();
  const recentCommands = limits.commands > 0 ? commands.slice(-limits.commands) : [];
  sections.push(`最近命令(${recentCommands.length}):`);
  if (recentCommands.length === 0) sections.push('- —');
  else for (const command of recentCommands) sections.push(`- ${clean(command.id, 16)} [${clean(command.status, 12)}] ${clean(command.actor, 32)} ${clean(command.text, 88)}`);
  sections.push('[注意] 以上是派发时只读快照，可能不是最新；禁止修改文件、禁止执行 shell 写操作。');
  return sections;
}

function truncateToBytes(text: string, maxBytes: number): string {
  const marker = '\n[简报已截断]\n';
  const markerBytes = Buffer.byteLength(marker, 'utf8');
  if (markerBytes >= maxBytes) return marker.slice(0, maxBytes);
  let output = text;
  while (Buffer.byteLength(output, 'utf8') > maxBytes - markerBytes) {
    output = output.slice(0, Math.max(0, output.length - 64));
  }
  return `${output}${marker}`;
}

/** 构造只读工作区简报；超长时先逐级裁剪章节，最后按字节硬截断（始终 ≤ maxBytes）。 */
export function buildWorkspaceBrief(options: WorkspaceBriefOptions): WorkspaceBrief {
  const maxBytes = Math.max(256, options.maxBytes ?? BRIEF_MAX_BYTES);
  const now = options.now ?? Date.now;
  const generatedAt = now();
  const storeOptions: WorkspaceStoreOptions = { rootDir: options.rootDir, now };
  const store = new WorkspaceStore(storeOptions);
  const limits = [
    { tasks: 20, events: 10, commands: 10, team: true },
    { tasks: 10, events: 10, commands: 10, team: true },
    { tasks: 6, events: 6, commands: 6, team: true },
    { tasks: 3, events: 3, commands: 3, team: false },
    { tasks: 0, events: 2, commands: 2, team: false },
    { tasks: 0, events: 0, commands: 0, team: false },
  ];
  let text = '';
  for (const [index, level] of limits.entries()) {
    text = buildSections(store, generatedAt, level).join('\n');
    const marker = '\n[简报已截断]';
    const candidate = index === 0 ? text : Buffer.byteLength(text + marker, 'utf8') <= maxBytes ? text + marker : text;
    if (Buffer.byteLength(candidate, 'utf8') <= maxBytes) {
      return { text: candidate, bytes: Buffer.byteLength(candidate, 'utf8'), truncated: index !== 0, generatedAt };
    }
  }
  text = truncateToBytes(text, maxBytes);
  return { text, bytes: Buffer.byteLength(text, 'utf8'), truncated: true, generatedAt };
}

export interface LeadDispatchPrompt {
  prompt: string;
  briefBytes: number;
  briefTruncated: boolean;
  generatedAt: number;
}

/** Lead prompt wrapper：只读单轮 + 优先直接回答 + 总结类不调工具 + 不修改文件。 */
export function buildLeadDispatchPrompt(options: { rootDir: string; commandText: string; now?: () => number; maxBytes?: number }): LeadDispatchPrompt {
  const brief = buildWorkspaceBrief({ rootDir: options.rootDir, now: options.now, maxBytes: options.maxBytes });
  const command = clean(options.commandText, 2000);
  const prompt = `你是 Chorus Lead（只读单轮，运行在用户工作区）。

[只读工作区简报 | 派发时快照，可能不是最新]
<workspace-brief>
${brief.text}
</workspace-brief>

[用户命令]
${command}

[执行要求]
1. 只读单轮：优先直接用上面的工作区简报销回答；总结/状态类问题不要调用工具（简报已包含任务、团队、事件、命令要点）。
2. 不要修改任何文件、不要执行 shell 写操作；工具权限在 sandbox 层已限制为 read-only。
3. 回答简洁、结构化（可用短列表），使用中文；任务/团队状态请引用简报中的真实 id、状态与成员。
4. 如果简报缺少完成回答所需的关键信息，如实说明信息不足，不要编造。`;
  return { prompt, briefBytes: brief.bytes, briefTruncated: brief.truncated, generatedAt: brief.generatedAt };
}

/** 兼容导出：最近命令渲染（测试可复用）。 */
export function formatRecentCommand(command: CommandRecord): string {
  return `${clean(command.id, 16)} [${clean(command.status, 12)}] ${clean(command.actor, 32)} ${clean(command.text, 88)}`;
}
