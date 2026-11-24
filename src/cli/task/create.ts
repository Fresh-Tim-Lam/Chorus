/** D-157：`chorus task create` 实现；支持显式 assigneeRole，角色必须来自冻结 roster。 */
import { normalizeDecisionRefs } from '../../contracts/decision/execution-signal.js';
import { loadRoles } from '../../runtime/pool/roles.js';
import type { TaskStore } from '../../tasks/task-store.js';
import { isWorkspaceRelativePath } from '../../tasks/workspace-path.js';
import { lastValue, parseArgs, UsageError } from './args.js';

export function createTaskFromArgs(store: TaskStore, argv: string[]): void {
  const parsed = parseArgs(argv, ['--title', '--acceptance', '--write-scope', '--decision-ref', '--assignee-role']);
  if (parsed.positionals.length > 0) throw new UsageError(`create takes no positional arguments: ${parsed.positionals.join(' ')}`);
  const title = lastValue(parsed, '--title');
  if (!title || title.trim().length === 0) throw new UsageError('create requires a non-empty --title');

  const writeScopes = parsed.values.get('--write-scope') ?? [];
  for (const scope of writeScopes) if (!isWorkspaceRelativePath(scope)) throw new UsageError(`--write-scope must be a workspace-relative path: ${scope}`);
  const decisionRefs = normalizeDecisionRefs(parsed.values.get('--decision-ref'));
  const suppliedRefs = parsed.values.get('--decision-ref') ?? [];
  if (decisionRefs.length !== suppliedRefs.length) throw new UsageError('--decision-ref must be a decision id like D-0001');

  const assigneeRole = lastValue(parsed, '--assignee-role');
  const validRoles = new Set(loadRoles(process.cwd()).map((role) => role.id));
  if (assigneeRole && !validRoles.has(assigneeRole)) throw new UsageError(`--assignee-role must be one of ${[...validRoles].join(', ')}`);

  const task = store.create({ title, acceptance: lastValue(parsed, '--acceptance'), writeScopes, decisionRefs, ...(assigneeRole ? { assigneeRole } : {}) });
  console.log(`created ${task.id}: ${task.title}`);
}
