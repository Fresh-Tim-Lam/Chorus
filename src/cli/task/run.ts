/** `chorus task run --id T-0001 --role dev-implementer`：显式角色执行任务（D-149）。 */
import { createDefaultSliceFactories } from '../../daemon/commands/slice-factories.js';
import { runTaskWithRole } from '../../daemon/commands/task-orchestrator.js';
import { loadRoles } from '../../runtime/pool/roles.js';

const USAGE = 'usage: chorus task run --id <task-id> --role <roster-role-id> [--timeout-ms <n>]';

export async function runTaskRunCommand(argv: string[]): Promise<void> {
  const values = new Map<string, string>();
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (!flag?.startsWith('--') || value === undefined || value.startsWith('--')) {
      console.error(USAGE); process.exitCode = 2; return;
    }
    values.set(flag, value);
  }
  const taskId = values.get('--id')?.trim() ?? '';
  const roleId = values.get('--role')?.trim() ?? '';
  const timeoutArg = values.get('--timeout-ms');
  const timeoutMs = timeoutArg === undefined ? undefined : Number(timeoutArg);
  const validRoles = new Set(loadRoles(process.cwd()).map((role) => role.id));
  if (!taskId || !roleId || !validRoles.has(roleId) || (timeoutMs !== undefined && (!Number.isInteger(timeoutMs) || timeoutMs < 1))) {
    console.error(USAGE); console.error(`valid roles: ${[...validRoles].join(', ')}`); process.exitCode = 2; return;
  }
  const factories = createDefaultSliceFactories(process.cwd());
  try {
    if (!factories.roleRuntimeFactory) throw new Error('roleRuntimeFactory unavailable');
    const result = await runTaskWithRole({
      rootDir: process.cwd(), taskId, roleId,
      runtimeFactory: factories.roleRuntimeFactory, timeoutMs,
    });
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exitCode = 1;
  } finally {
    await factories.close?.();
  }
}
