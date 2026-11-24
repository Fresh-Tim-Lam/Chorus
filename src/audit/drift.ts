/**
 * P0-9 漂移审计纯函数库（D-146）。
 *
 * 输入全部可注入；不读文件、不执行命令、不写状态。脚本负责采集仓库事实，
 * 本文件只按 AGENTS.md §0.5 / §5 的机器口径推出 findings。
 */
export type AuditRuleId = 'A1' | 'A2' | 'A3' | 'A4' | 'A5' | 'A6' | 'A7' | 'A8';
export type FindingStatus = 'pass' | 'fail' | 'skipped' | 'error';

export interface AuditFinding {
  id: string;
  rule: AuditRuleId;
  status: FindingStatus;
  details: string[];
  evidence: string[];
}

export interface AuditCommit {
  hash: string;
  subject: string;
  body: string;
  files: string[];
}

export interface AuditInput {
  dispatchRows?: unknown[];
  taskBoardRows?: unknown[];
  commits?: AuditCommit[];
  versionSource?: string;
  packageJson?: string;
}

export interface AuditReport {
  schema: 'chorus/drift-audit/v1';
  findings: AuditFinding[];
  summary: Record<FindingStatus, number>;
}

type Row = Record<string, unknown>;

const isRecord = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value);
const hasText = (value: unknown): boolean => typeof value === 'string' && value.trim() !== '';
const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const label = (value: unknown, index: number): string => {
  if (!isRecord(value)) return `row#${index + 1}`;
  return text(value.id) || text(value.ts) || `row#${index + 1}`;
};

/** 严格解析 JSONL：任何坏行都抛出，位置精确到行号。 */
export function parseJsonl(input: string, labelName: string): unknown[] {
  const rows: unknown[] = [];
  input.split(/\r?\n/).forEach((line, index) => {
    if (line.trim() === '') return;
    try {
      rows.push(JSON.parse(line));
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(`${labelName}: invalid JSON at line ${index + 1}: ${detail}`);
    }
  });
  return rows;
}

function finding(rule: AuditRuleId, id: string, status: FindingStatus, details: string[], evidence: string[]): AuditFinding {
  return { id, rule, status, details, evidence };
}

function rowsWithPhase(rows: unknown[], phase: string): Array<{ row: Row; name: string }> {
  const result: Array<{ row: Row; name: string }> = [];
  rows.forEach((value, index) => {
    if (isRecord(value) && text(value.phase) === phase) result.push({ row: value, name: label(value, index) });
  });
  return result;
}

function auditSpawnField(rows: unknown[], field: 'mode' | 'task'): AuditFinding {
  const rule: AuditRuleId = field === 'mode' ? 'A1' : 'A2';
  const missing = rowsWithPhase(rows, 'spawn').filter(({ row }) => !hasText(row[field]));
  return finding(
    rule,
    `${rule}-spawn-${field}`,
    missing.length === 0 ? 'pass' : 'fail',
    missing.length === 0
      ? [`所有 spawn 行均带 ${field}`]
      : missing.map(({ row, name }) => `${name}: spawn missing ${field}${text(row.target) ? ` (target=${text(row.target)})` : ''}`),
    missing.map(({ name }) => `team/dispatch-log.jsonl:${name}`),
  );
}

function auditDone(rows: unknown[]): AuditFinding {
  const missing = rowsWithPhase(rows, 'done').filter(({ row }) => !hasText(row.evidence) || !hasText(row.verdict));
  return finding(
    'A3',
    'A3-done-evidence-verdict',
    missing.length === 0 ? 'pass' : 'fail',
    missing.length === 0
      ? ['所有 done 行均带 evidence 与 verdict']
      : missing.map(({ row, name }) => {
          const absent = [!hasText(row.evidence) ? 'evidence' : '', !hasText(row.verdict) ? 'verdict' : ''].filter(Boolean).join(', ');
          return `${name}: done missing ${absent}`;
        }),
    missing.map(({ name }) => `team/dispatch-log.jsonl:${name}`),
  );
}

function touchesSourceOrContract(file: string): boolean {
  const normalized = file.replace(/\\/g, '/');
  return /(^|\/)src\//.test(normalized) || /(^|\/)contracts\//.test(normalized);
}

function auditCommitDecision(commits?: unknown[]): AuditFinding {
  if (!Array.isArray(commits)) return finding('A6', 'A6-commit-decision', 'skipped', ['commits input absent'], []);
  const missing: string[] = [];
  let checked = 0;
  for (const value of commits) {
    if (!isRecord(value)) continue;
    const files = Array.isArray(value.files) ? value.files.filter((file): file is string => typeof file === 'string') : [];
    if (!files.some(touchesSourceOrContract)) continue;
    checked += 1;
    const hash = text(value.hash) || 'unknown-commit';
    const message = `${text(value.subject)}\n${text(value.body)}`;
    if (!/\bDecision\s*:/i.test(message)) missing.push(`${hash}: src/contract commit missing Decision:`);
  }
  return finding(
    'A6',
    'A6-commit-decision',
    missing.length === 0 ? 'pass' : 'fail',
    missing.length === 0 ? [`${checked} src/contract commits checked; all carry Decision:`] : missing,
    missing.map((detail) => `git:${detail.split(':')[0]}`),
  );
}

function collectOwners(rows: unknown[]): string[] {
  const owners = new Set<string>();
  for (const value of rows) {
    if (!isRecord(value)) continue;
    const task = isRecord(value.task) ? value.task : null;
    const owner = task ? text(task.ownerId) || text(task.owner) : '';
    if (owner) owners.add(owner);
  }
  return [...owners].sort();
}

function dispatchIdentities(rows: unknown[]): Set<string> {
  const identities = new Set<string>();
  for (const value of rows) {
    if (!isRecord(value)) continue;
    for (const key of ['actor', 'target', 'member', 'owner'] as const) {
      const item = value[key];
      if (typeof item === 'string' && item.trim()) identities.add(item.trim());
      if (Array.isArray(item)) for (const entry of item) if (typeof entry === 'string' && entry.trim()) identities.add(entry.trim());
    }
  }
  return identities;
}

function auditGhostOwners(dispatchRows: unknown[], taskBoardRows?: unknown[]): AuditFinding {
  if (!Array.isArray(taskBoardRows)) return finding('A7', 'A7-ghost-owner', 'skipped', ['taskBoardRows input absent'], []);
  const owners = collectOwners(taskBoardRows);
  const identities = dispatchIdentities(dispatchRows);
  const ghosts = owners.filter((owner) => !identities.has(owner));
  return finding(
    'A7',
    'A7-ghost-owner',
    ghosts.length === 0 ? 'pass' : 'fail',
    ghosts.length === 0 ? [`${owners.length} task owners all appear in dispatch log`] : ghosts.map((owner) => `ghost owner: ${owner}`),
    ghosts.map((owner) => `.chorus/tasks/board.jsonl:${owner}`),
  );
}

function auditVersion(source: string | undefined, pkgText: string | undefined): AuditFinding {
  if (typeof source !== 'string' || typeof pkgText !== 'string') {
    return finding('A8', 'A8-version-sync', 'skipped', ['versionSource or packageJson input absent'], []);
  }
  const match = /export\s+const\s+VERSION\s*=\s*['"]([^'"]+)['"]/.exec(source);
  if (!match) return finding('A8', 'A8-version-sync', 'error', ['cannot parse VERSION from src/version.ts'], ['src/version.ts']);
  let packageVersion: unknown;
  try {
    packageVersion = JSON.parse(pkgText).version;
  } catch {
    return finding('A8', 'A8-version-sync', 'error', ['cannot parse package.json'], ['package.json']);
  }
  const sourceVersion = match[1];
  return finding(
    'A8',
    'A8-version-sync',
    sourceVersion === packageVersion ? 'pass' : 'fail',
    sourceVersion === packageVersion
      ? [`version consistent: ${sourceVersion}`]
      : [`version mismatch: src/version.ts=${sourceVersion}, package.json=${String(packageVersion)}`],
    ['src/version.ts', 'package.json'],
  );
}

/** 主审计入口：纯函数，不读文件、不执行命令。 */
export function auditDrift(input: AuditInput = {}): AuditReport {
  const dispatchRows = Array.isArray(input.dispatchRows) ? input.dispatchRows : [];
  const findings: AuditFinding[] = [
    auditSpawnField(dispatchRows, 'mode'),
    auditSpawnField(dispatchRows, 'task'),
    auditDone(dispatchRows),
    finding('A4', 'A4-tag-parity', 'skipped', ['tag 指向远端一致检查待实现'], ['AGENTS.md §5 A4']),
    finding('A5', 'A5-plan-freshness', 'skipped', ['计划新鲜度检查待实现'], ['AGENTS.md §5 A5']),
    auditCommitDecision(input.commits === undefined ? undefined : input.commits),
    auditGhostOwners(dispatchRows, input.taskBoardRows === undefined ? undefined : input.taskBoardRows),
    auditVersion(input.versionSource, input.packageJson),
  ];
  const summary = { pass: 0, fail: 0, skipped: 0, error: 0 } as Record<FindingStatus, number>;
  for (const item of findings) summary[item.status] += 1;
  return { schema: 'chorus/drift-audit/v1', findings, summary };
}
