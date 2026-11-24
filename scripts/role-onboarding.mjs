/** D-175：生成角色派发接入包，让角色规范进入派发上下文。 */
import { existsSync, readFileSync } from 'node:fs';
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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const role = process.argv[2];
  const task = process.argv[3] ?? '';
  if (!role) { console.error('usage: node scripts/role-onboarding.mjs <role> [task-id]'); process.exitCode = 2; }
  else {
    try { console.log(buildOnboardingPacket({ roleId: role, taskId: task })); }
    catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 2; }
  }
}
