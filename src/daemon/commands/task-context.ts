/** 任务执行时的角色记忆注入：从冻结 roster/manifest 取对应 DSH 记忆卡；测试/空工作区无资料时返回空包。 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { buildRoleContextPacket, inferMemoryCard } from '../../runtime/session/context-packet.js';

export function contextPacketForRole(rootDir: string, roleId: string, taskId: string): string {
  const manifest = path.join(rootDir, 'team', 'roles', 'manifest.json');
  if (!existsSync(manifest)) return '';
  try {
    return buildRoleContextPacket({ repoRoot: rootDir, memoryCardPath: inferMemoryCard(rootDir, roleId), taskId }).text;
  } catch { return ''; }
}
