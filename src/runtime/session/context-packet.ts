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

const IMPORT_ROOT = '.chorus/context/imports/dsh-2026-11-24';
function readVerbatim(root: string, relative: string, max = MAX_CHARS): string {
  const imported = path.join(root, IMPORT_ROOT, relative);
  const file = existsSync(imported) ? imported : path.join(root, relative);
  if (!existsSync(file)) return '[MISSING]';
  const text = readFileSync(file, 'utf8');
  return text.length > max ? `[EXACT-EXCERPT:tail]\n${text.slice(-max)}` : `[VERBATIM]\n${text}`;
}

export function buildTeamContextPacket(options: { repoRoot: string; activeRoleId?: string; taskId?: string }): { text: string; sha256: string; sources: string[] } {
  const root = options.repoRoot;
  const roster = JSON.parse(readFileSync(path.join(root, 'team', 'roles', 'manifest.json'), 'utf8')) as {
    roles: Record<string, { memoryCard?: string }>;
  };
  const sources = Object.values(roster.roles).map((role) => role.memoryCard).filter((value): value is string => Boolean(value));
  const sections = Object.entries(roster.roles).map(([roleId, role]) => {
    const cardPath = role.memoryCard ?? `team/memory/${roleId}.md`;
    const raw = readFileSync(path.join(root, IMPORT_ROOT, cardPath), 'utf8');
    return [`### ${roleId}${roleId === options.activeRoleId ? '（当前执行角色）' : ''}`, `source: ${cardPath}`, `sha256: ${createHash('sha256').update(raw).digest('hex')}`, readVerbatim(root, cardPath)].join('\n');
  });
  const activeRole = options.activeRoleId ? roster.roles[options.activeRoleId] : undefined;
  const sessionRel = activeRole ? path.join('.chorus', 'runtime', `${options.activeRoleId}-session.json`) : '';
  const sessionText = sessionRel ? readVerbatim(root, sessionRel, 12_000) : '[NO-ACTIVE-ROLE]';
  const text = [
    '# Chorus 团队上下文包（DSH 原样移植；VERBATIM / EXACT-EXCERPT）',
    '',
    '- 本包为 DSH 上下文导入区原文字节；不重写、不摘要化。',
    `- 当前执行角色：${options.activeRoleId ?? '未指定'}`,
    ...(options.taskId ? [`- 当前任务：${options.taskId}`] : []),
    '',
    '## 全队记忆卡（原样）',
    ...sections,
    '',
    '## 当前角色 session（原文或精确尾部摘录）',
    sessionText,
    '',
    '## 共同约束',
    '- VERBATIM=完整原文；EXACT-EXCERPT:tail=按文件尾部精确截取，不改写字节。',
    '- 记忆与 session 仍是线索；具体事实须与源码/证据/决策交叉验证。',
  ].join('\n');
  return { text, sha256: createHash('sha256').update(text).digest('hex'), sources };
}

export function inferMemoryCard(repoRoot: string, roleId: string): string {
  const manifest = JSON.parse(readFileSync(path.join(repoRoot, 'team', 'roles', 'manifest.json'), 'utf8')) as {
    roles: Record<string, { memoryCard?: string }>;
  };
  return manifest.roles[roleId]?.memoryCard ?? `team/memory/${roleId}.md`;
}
