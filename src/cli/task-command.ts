/**
 * `chorus task`：持久任务板 CLI（B0-1 / D-144）。
 * create/list/show/claim/complete 只做参数解析与输出；状态机与校验在 task-store。
 * 退出码：0 成功；1 业务失败；2 用法错误。
 */
import { TaskStore, type StoredTask } from '../tasks/task-store.js';
import { isWorkspaceRelativePath } from '../tasks/workspace-path.js';
import { normalizeDecisionRefs } from '../contracts/decision/execution-signal.js';
import { applyTaskCompletionSignals } from '../daemon/decisions/task-completion-signal.js';
import { taskGateHook } from '../daemon/pre-read/gate-runtime.js';

const USAGE = [
  'usage: chorus task <command>',
  '',
  '  create --title <t> [--acceptance <a>] [--write-scope <p>]... [--decision-ref D-0001]...  创建任务',
  '  list [--json]                                                 列出任务',
  '  show <task-id>                                                查看任务详情',
  '  claim <task-id> --agent <name>                                认领任务',
  '  complete <task-id> --agent <name> --evidence <path>...        完成任务（evidence 必须为 workspace 相对路径）',
  '',
  'exit code: 0 success / 1 business rejection / 2 usage or argument error',
].join('\n');

interface ParsedArgs {
  positionals: string[];
  values: Map<string, string[]>;
  booleans: Set<string>;
}

class UsageError extends Error {}

function parseArgs(argv: string[], valueFlags: string[], booleanFlags: string[]): ParsedArgs {
  const values = new Map<string, string[]>();
  const booleans = new Set<string>();
  const positionals: string[] = [];
  let index = 0;
  while (index < argv.length) {
    const token = argv[index] ?? '';
    if (token.startsWith('--')) {
      if (booleanFlags.includes(token)) {
        booleans.add(token);
        index += 1;
        continue;
      }
      if (!valueFlags.includes(token)) throw new UsageError(`unknown flag: ${token}`);
      const value = argv[index + 1];
      if (value === undefined || value.startsWith('--')) throw new UsageError(`${token} requires a value`);
      const bucket = values.get(token) ?? [];
      bucket.push(value);
      values.set(token, bucket);
      index += 2;
      continue;
    }
    positionals.push(token);
    index += 1;
  }
  return { positionals, values, booleans };
}

function lastValue(parsed: ParsedArgs, flag: string): string | undefined {
  const bucket = parsed.values.get(flag);
  return bucket?.[bucket.length - 1];
}

function requireTaskId(parsed: ParsedArgs, command: string): string {
  if (parsed.positionals.length !== 1) throw new UsageError(`${command} requires exactly one <task-id>`);
  return parsed.positionals[0] ?? '';
}

function formatTimestamp(ms: number): string {
  return new Date(ms).toISOString();
}

function createCommand(store: TaskStore, argv: string[]): void {
  const parsed = parseArgs(argv, ['--title', '--acceptance', '--write-scope', '--decision-ref'], []);
  if (parsed.positionals.length > 0) {
    throw new UsageError(`create takes no positional arguments: ${parsed.positionals.join(' ')}`);
  }
  const title = lastValue(parsed, '--title');
  if (!title || title.trim().length === 0) throw new UsageError('create requires a non-empty --title');
  // 参数语义错误归 usage（exit 2）：非法 write-scope 不应走到 store 再以业务错误（exit 1）收场。
  const writeScopes = parsed.values.get('--write-scope') ?? [];
  for (const scope of writeScopes) {
    if (!isWorkspaceRelativePath(scope)) {
      throw new UsageError(`--write-scope must be a workspace-relative path: ${scope}`);
    }
  }
  const decisionRefs = normalizeDecisionRefs(parsed.values.get('--decision-ref'));
  const suppliedRefs = parsed.values.get('--decision-ref') ?? [];
  if (decisionRefs.length !== suppliedRefs.length) throw new UsageError('--decision-ref must be a decision id like D-0001');
  const task = store.create({
    title,
    acceptance: lastValue(parsed, '--acceptance'),
    writeScopes,
    decisionRefs,
  });
  console.log(`created ${task.id}: ${task.title}`);
}

function listCommand(store: TaskStore, argv: string[]): void {
  const parsed = parseArgs(argv, [], ['--json']);
  if (parsed.positionals.length > 0) throw new UsageError(`list takes no positional arguments: ${parsed.positionals.join(' ')}`);
  const tasks = store.list();
  if (parsed.booleans.has('--json')) {
    console.log(JSON.stringify(tasks, null, 2));
    return;
  }
  if (tasks.length === 0) {
    console.log('no tasks');
    return;
  }
  for (const task of tasks) {
    const owner = task.ownerId ?? '-';
    console.log(`${task.id}  ${task.status.padEnd(12)}  ${owner.padEnd(12)}  ${task.title}`);
  }
}

function showCommand(store: TaskStore, argv: string[]): void {
  const parsed = parseArgs(argv, [], []);
  const taskId = requireTaskId(parsed, 'show');
  const task = store.get(taskId);
  if (!task) throw new Error(`unknown task ${taskId}`);
  console.log(formatTaskDetail(task));
}

function claimCommand(store: TaskStore, argv: string[]): void {
  const parsed = parseArgs(argv, ['--agent'], []);
  const taskId = requireTaskId(parsed, 'claim');
  const agent = lastValue(parsed, '--agent');
  if (!agent) throw new UsageError('claim requires --agent');
  const result = store.claim(taskId, agent);
  if (!result.ok || !result.task) {
    console.error(`claim rejected: ${result.reason ?? 'unknown'}`);
    process.exitCode = 1;
    return;
  }
  console.log(`claimed ${result.task.id} by ${agent} (status ${result.task.status}, revision ${result.task.revision})`);
}

function completeCommand(store: TaskStore, argv: string[]): void {
  const parsed = parseArgs(argv, ['--agent', '--evidence'], []);
  const taskId = requireTaskId(parsed, 'complete');
  const agent = lastValue(parsed, '--agent');
  if (!agent) throw new UsageError('complete requires --agent');
  // evidence 为空时交给 store 拒绝：保证 task.completion_rejected 事件落盘（可审计）。
  const evidence = parsed.values.get('--evidence') ?? [];
  const result = store.complete(taskId, agent, evidence);
  if (!result.ok || !result.task) {
    console.error(`completion rejected: ${result.reason ?? 'unknown'}`);
    process.exitCode = 1;
    return;
  }
  console.log(`completed ${result.task.id} (revision ${result.task.revision}, evidence ${result.task.evidence.length})`);
}

function formatTaskDetail(task: StoredTask): string {
  const lines = [
    `id: ${task.id}`,
    `title: ${task.title}`,
    `status: ${task.status}`,
    `revision: ${task.revision}`,
    `attempts: ${task.attempts}`,
    `owner: ${task.ownerId ?? '-'}`,
    `acceptance: ${task.acceptance ?? '-'}`,
    `writeScopes: ${task.writeScopes.length > 0 ? task.writeScopes.join(', ') : '-'}`,
    `evidence: ${task.evidence.length > 0 ? task.evidence.join(', ') : '-'}`,
    `createdAt: ${formatTimestamp(task.createdAt)}`,
    `readyAt: ${task.readyAt === undefined ? '-' : formatTimestamp(task.readyAt)}`,
    `claimedAt: ${task.claimedAt === undefined ? '-' : formatTimestamp(task.claimedAt)}`,
    `completedAt: ${task.completedAt === undefined ? '-' : formatTimestamp(task.completedAt)}`,
  ];
  return lines.join('\n');
}

type Handler = (store: TaskStore, argv: string[]) => void;

const HANDLERS: Record<string, Handler> = {
  create: createCommand,
  list: listCommand,
  show: showCommand,
  claim: claimCommand,
  complete: completeCommand,
};

export function runTaskCommand(argv: string[]): void {
  const [subcommand, ...rest] = argv;
  if (subcommand === 'help' || subcommand === '--help') {
    console.log(USAGE);
    return;
  }
  if (!subcommand) {
    console.error(USAGE);
    process.exitCode = 2;
    return;
  }
  const handler = HANDLERS[subcommand];
  if (!handler) {
    console.error(`chorus task: unknown subcommand: ${subcommand}`);
    console.error(USAGE);
    process.exitCode = 2;
    return;
  }
  try {
    const store = new TaskStore({ gateHook: taskGateHook(process.cwd(), 'worker') });
    handler(store, rest);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (error instanceof UsageError) {
      console.error(`chorus task: ${message}`);
      console.error(USAGE);
      process.exitCode = 2;
      return;
    }
    console.error(`chorus task: ${message}`);
    process.exitCode = 1;
  }
}
