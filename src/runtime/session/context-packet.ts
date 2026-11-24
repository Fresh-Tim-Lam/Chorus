/** D-179：把 DSH 记忆卡与当前事实源转成可注入的 Chorus 角色上下文包。 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const MAX_CHARS = 30_000;

export interface ContextPacketOptions {
  repoRoot: string;
  memoryCardPath: string;
  taskId?: string;
}

function readLimited(file: string, max = MAX_CHARS): string {
  if (!existsSync(file)) return '';
  const text = readFileSync(file, 'utf8');
  return text.length > max ? `${text.slice(0, max)}\n[TRUNCATED]` : text;
}

export function buildRoleContextPacket(options: ContextPacketOptions): { text: string; sha256: string; sources: string[] } {
  const manifest = JSON.parse(readFileSync(path.join(options.repoRoot, 'team', 'roles', 'manifest.json'), 'utf8')) as {
    roles: Record<string, { memoryCard?: string }>;
  };
  const card = path.resolve(options.repoRoot, options.memoryCardPath);
  const sources = ['AGENTS.md', 'team/roles/manifest.json', options.memoryCardPath, 'todo/plan.md', 'todo/decisions.md'];
  const text = [
    '# Chorus 角色上下文包（来源受限；先验证再采信）',
    '',
    '## 共同契约摘要',
    '- AGENTS.md 是共同元规范；角色规范见 team/roles/。',
    '- 记忆卡不是客观事实；必须与源码/证据/决策交叉验证。',
    '',
    '## 该角色的 DSH 记忆卡',
    readLimited(card),
    '',
    '## 当前计划与决策索引（末尾片段）',
    readLimited(path.join(options.repoRoot, 'todo', 'plan.md')).slice(-2000),
    readLimited(path.join(options.repoRoot, 'todo', 'decisions.md')).slice(-2000),
    ...(options.taskId ? ['', `## 本次任务卡：${options.taskId}`] : []),
  ].join('\n');
  return { text, sha256: createHash('sha256').update(text).digest('hex'), sources };
}

export function buildTeamContextPacket(options: { repoRoot: string; activeRoleId?: string; taskId?: string }): { text: string; sha256: string; sources: string[] } {
  const root = options.repoRoot;
  const manifest = JSON.parse(readFileSync(path.join(root, 'team', 'roles', 'manifest.json'), 'utf8')) as {
    roles: Record<string, { memoryCard?: string }>;
  };
  const sources = Object.values(manifest.roles).map((role) => role.memoryCard).filter((value): value is string => Boolean(value));
  const sections = Object.entries(manifest.roles).map(([roleId, role]) => {
    const cardPath = role.memoryCard ?? `team/memory/${roleId}.md`;
    const absolute = path.resolve(root, cardPath);
    const raw = existsSync(absolute) ? readFileSync(absolute, 'utf8') : '';
    const digest = createHash('sha256').update(raw).digest('hex');
    return [`### ${roleId}${roleId === options.activeRoleId ? '（当前执行角色）' : ''}`, `path: ${cardPath}`, `sha256: ${digest}`, readLimited(absolute, 2_500)].join('\n');
  });
  const text = [
    '# Chorus 团队上下文包（12 人记忆迁移；先验证再采信）',
    '',
    '- 本包包含全部 roster 角色的记忆摘要；不是单个 agent 的记忆。',
    `- 当前执行角色：${options.activeRoleId ?? '未指定'}`,
    ...(options.taskId ? [`- 当前任务：${options.taskId}`] : []),
    '',
    '## 全队记忆卡摘要',
    ...sections,
    '',
    '## 共同约束',
    '- 记忆卡不是客观事实；必须与源码、证据、决策交叉验证。',
    '- 未提供的读取能力不得伪装成已验证环境事实。',
  ].join('\n');
  return { text, sha256: createHash('sha256').update(text).digest('hex'), sources };
}

export function inferMemoryCard(repoRoot: string, roleId: string): string {
  const manifest = JSON.parse(readFileSync(path.join(repoRoot, 'team', 'roles', 'manifest.json'), 'utf8')) as {
    roles: Record<string, { memoryCard?: string }>;
  };
  return manifest.roles[roleId]?.memoryCard ?? `team/memory/${roleId}.md`;
}
