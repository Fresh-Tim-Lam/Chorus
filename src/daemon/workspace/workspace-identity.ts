/** 工作区显示身份（task-83 `/api/state` additive）：不读 secret，不返回绝对路径。 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { readJsonObjectTolerant } from '../../runtime/dispatch/jsonl.js';

export const DEFAULT_WORKSPACE_ID = 'chorus';
export const DEFAULT_WORKSPACE_NAME = 'Chorus';

export interface WorkspaceIdentity {
  id: string;
  name: string;
  kind: 'chorus' | 'plain';
}

/** 从 workspace root 的 `.chorus/workspace.json` 读取 id/name；缺失时用目录 basename 作显示名。 */
export function readWorkspaceIdentity(workspaceRoot: string): WorkspaceIdentity {
  const root = path.resolve(workspaceRoot);
  const file = path.join(root, '.chorus', 'workspace.json');
  if (!existsSync(file)) return { id: DEFAULT_WORKSPACE_ID, name: path.basename(root) || DEFAULT_WORKSPACE_NAME, kind: 'plain' };
  const result = readJsonObjectTolerant(file);
  const record = result.value;
  const id = typeof record?.id === 'string' && record.id.trim() !== '' ? record.id : DEFAULT_WORKSPACE_ID;
  const name = typeof record?.name === 'string' && record.name.trim() !== '' ? record.name : path.basename(root) || DEFAULT_WORKSPACE_NAME;
  return { id, name, kind: result.invalid ? 'plain' : 'chorus' };
}
