/** `chorus task run|schedule`：显式角色执行与确定性批量路由（D-149/D-150）。 */
import { createDefaultSliceFactories } from '../../daemon/commands/slice-factories.js';
import { runTaskWithRole } from '../../daemon/commands/task-orchestrator.js'; import { contextPacketForRole } from '../../daemon/commands/task-context.js';
import { MAX_SCHEDULE_CONCURRENCY, scheduleReadyTasks } from '../../daemon/commands/task-scheduler.js';
import { isFrozenRoleId, publicRoleViews } from '../../runtime/pool/roles.js';

const RUN_USAGE = 'usage: chorus task run --id <task-id> --role <roster-role-id> [--timeout-ms <n>]';
const SCHEDULE_USAGE = `usage: chorus task schedule [--limit <n>] [--concurrency 1-${MAX_SCHEDULE_CONCURRENCY}] [--timeout-ms <n>]`;

function parseFlags(argv: string[]): Map<string, string> | null {
  const values = new Map<string, string>();
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i]; const value = argv[i + 1];
    if (!flag?.startsWith('--') || value === undefined || value.startsWith('--')) return null;
    values.set(flag, value);
  }
  return values;
}
function positiveInt(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

async function runTask(argv: string[]): Promise<void> {
  const values = parseFlags(argv);
  const taskId = values?.get('--id')?.trim() ?? '';
  const roleId = values?.get('--role')?.trim() ?? '';
  const timeoutMs = positiveInt(values?.get('--timeout-ms'));
  const validRoleIds = publicRoleViews(process.cwd()).map((role) => role.id);
  if (!values || !taskId || !roleId || !isFrozenRoleId(process.cwd(), roleId) || (values.has('--timeout-ms') && timeoutMs === undefined)) {
    console.error(RUN_USAGE); console.error(`valid roles: ${validRoleIds.join(', ')}`); process.exitCode = 2; return;
  }
  const factories = createDefaultSliceFactories(process.cwd());
  try {
    if (!factories.roleRuntimeFactory) throw new Error('roleRuntimeFactory unavailable');
    const result = await runTaskWithRole({ rootDir: process.cwd(), taskId, roleId, runtimeFactory: factories.roleRuntimeFactory, timeoutMs, contextPacket: contextPacketForRole(process.cwd(), roleId, taskId) });
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exitCode = 1;
  } finally { await factories.close?.(); }
}

async function scheduleTasks(argv: string[]): Promise<void> {
  const values = parseFlags(argv);
  const limit = positiveInt(values?.get('--limit'));
  const timeoutMs = positiveInt(values?.get('--timeout-ms'));
  const concurrency = positiveInt(values?.get('--concurrency'));
  if (!values || (values.has('--limit') && limit === undefined) || (values.has('--timeout-ms') && timeoutMs === undefined)
    || (values.has('--concurrency') && (concurrency === undefined || concurrency > MAX_SCHEDULE_CONCURRENCY))) {
    console.error(SCHEDULE_USAGE); process.exitCode = 2; return;
  }
  const factories = createDefaultSliceFactories(process.cwd());
  try {
    if (!factories.roleRuntimeFactory) throw new Error('roleRuntimeFactory unavailable');
    const results = await scheduleReadyTasks({ rootDir: process.cwd(), runtimeFactory: factories.roleRuntimeFactory, limit, timeoutMs, concurrency, contextPacketForRole: (roleId, taskId) => contextPacketForRole(process.cwd(), roleId, taskId) });
    console.log(JSON.stringify(results, null, 2));
    if (results.some((item) => !item.ok)) process.exitCode = 1;
  } finally { await factories.close?.(); }
}

export async function runTaskCliCommand(argv: string[]): Promise<void> {
  if (argv[0] === 'schedule') await scheduleTasks(argv.slice(1));
  else await runTask(argv[0] === 'run' ? argv.slice(1) : argv);
}
