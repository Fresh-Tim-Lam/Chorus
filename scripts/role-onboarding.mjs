/** D-175：生成角色派发接入包，让角色规范进入派发上下文。 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const MANIFEST = 'team/roles/manifest.json';
const BOARD = '.chorus/tasks/board.jsonl';
const read = (root, relative) => readFileSync(path.join(root, relative), 'utf8');
const lines = (text) => text.trim().split(/\r?\n/).filter(Boolean);

function loadManifest(rootDir) {
  const value = JSON.parse(read(rootDir, MANIFEST));
  if (value?.schema !== 'chorus/role-manifest/v1' || !value.roles || typeof value.roles !== 'object') throw new Error('invalid role manifest');
  return value;
}

function readTask(rootDir, taskId) {
  const file = path.join(rootDir, BOARD);
  if (!taskId || !existsSync(file)) return null;
  let found = null;
  for (const line of lines(readFileSync(file, 'utf8'))) {
    try {
      const record = JSON.parse(line);
      if (record?.task?.id === taskId && record.type !== 'completion_rejected') found = record.task;
    } catch { /* 坏行不伪装成任务 */ }
  }
  return found;
}

export function buildOnboardingPacket({ rootDir = process.cwd(), roleId, taskId = '' } = {}) {
  const manifest = loadManifest(rootDir);
  const role = manifest.roles[roleId];
  if (!role) throw new Error(`unknown role: ${roleId}`);
  const missing = [role.spec, ...manifest.common, manifest.missionContract].filter((file) => !existsSync(path.join(rootDir, file)));
  if (missing.length) throw new Error(`onboarding sources missing: ${missing.join(', ')}`);
  const task = readTask(rootDir, taskId);
  const memory = existsSync(path.join(rootDir, role.memoryCard ?? '')) ? role.memoryCard : null;
  const list = (items) => items.map((item) => `- ${item}`).join('\n');
  return [
    `# 派发接入包：${roleId}`,
    '',
    '## 共同契约',
    list(manifest.common),
    '',
    '## 角色规范',
    `- 规范：${role.spec}`,
    `- 写域：${role.writeScopes.join(', ') || '（无）'}`,
    '必读：',
    list(role.requiredReads),
    '',
    '## 当前任务',
    task ? `- ${task.id} · ${task.title ?? ''} · ${task.status ?? 'unknown'}\n- 验收：${task.acceptance ?? '（未提供）'}\n- 写域：${(task.writeScopes ?? []).join(', ') || '（无）'}` : '（未提供 taskId；派发前必须绑定任务卡）',
    '',
    '## 记忆卡',
    memory ? `- ${memory}\n- ${manifest.memoryDisclaimer}` : `- 暂无记忆卡\n- ${manifest.memoryDisclaimer}`,
    '',
    '## 运行时团队边界',
    `- ${manifest.missionContract}`,
    '- AGENTS.md 不约束 Chorus 运行时任务团队；本包用于开发团队角色。',
    '',
  ].join('\n');
}

export function buildDispatchEntry({ rootDir = process.cwd(), roleId, taskId = '', now = () => new Date().toISOString(), proposedMode = 'standard' } = {}) {
  const manifest = loadManifest(rootDir);
  const role = manifest.roles[roleId];
  if (!role) throw new Error(`unknown role: ${roleId}`);
  const packet = buildOnboardingPacket({ rootDir, roleId, taskId });
  return {
    ts: now(), actor: 'lead', phase: 'lead-onboarding', target: roleId,
    desc: 'role onboarding packet attached; not an actual spawn',
    ...(taskId ? { task: taskId } : {}),
    proposedMode, writeScopes: role.writeScopes,
    onboardingSha256: `sha256:${createHash('sha256').update(packet).digest('hex')}`,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const role = process.argv[2];
  const task = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : '';
  const append = process.argv.includes('--append-dispatch');
  if (!role) { console.error('usage: node scripts/role-onboarding.mjs <role> [task-id] [--append-dispatch]'); process.exitCode = 2; }
  else {
    try {
      const packet = buildOnboardingPacket({ roleId: role, taskId: task });
      if (append) {
        const entry = buildDispatchEntry({ roleId: role, taskId: task });
        appendFileSync(path.join(process.cwd(), 'team/dispatch-log.jsonl'), `${JSON.stringify(entry)}\n`);
        console.error(`[onboarding] appended lead-onboarding for ${role}: ${entry.onboardingSha256}`);
      }
      console.log(packet);
    } catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 2; }
  }
}
