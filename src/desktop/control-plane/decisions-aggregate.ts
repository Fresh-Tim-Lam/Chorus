/**
 * UI-65 跨工作区拍板控制面：只读枚举 registry root、包装合并 decisions、在线 resolve 路由。
 *
 * - 事实源仍是各 root 的 `.chorus/decisions.jsonl`；本模块不写 journal、不改 DecisionRecord。
 * - 身份必须 `(workspaceId, decision.id)`；duplicate workspaceId 标冲突、不合并、不可拍。
 * - resolve 只在所属 daemon 健康时 POST 其 `/api/decisions/:id/resolve`，离线不写文件、不伪造成功。
 */
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import type { DecisionRecord, DecisionResolveInput } from '../../contracts/decision/validation.js';
import { DecisionStore } from '../../daemon/decisions/decision-store.js';
import { readJsonObjectTolerant } from '../../runtime/dispatch/jsonl.js';
import type { WorkspaceRegistration, WorkspaceRegistrySnapshot } from './workspace-registry.js';

export type WorkspaceDaemonStatus = 'online' | 'offline' | 'unreadable' | 'conflict';
export type WorkspaceIdSource = 'workspace-json' | 'inferred';

export interface AggregatedWorkspace {
  workspaceKey: string;
  workspaceId: string;
  workspaceName: string;
  rootLabel: string;
  workspaceIdSource: WorkspaceIdSource;
  active: boolean;
  readable: boolean;
  conflict: boolean;
  online: boolean;
  daemonStatus: WorkspaceDaemonStatus;
  degraded: boolean;
  skippedLines: number;
  pending: number | null;
  blocking: number | null;
  total: number | null;
}

export interface AggregatedDecisionItem {
  workspaceKey: string;
  workspaceId: string;
  workspaceName: string;
  workspaceOnline: boolean;
  workspaceIdSource: WorkspaceIdSource;
  decision: DecisionRecord;
}

export interface DecisionsSnapshot {
  generatedAt: number;
  activeWorkspaceId: string;
  workspaces: AggregatedWorkspace[];
  items: AggregatedDecisionItem[];
  skippedLines: number;
  unreadable: number;
  conflicts: number;
  warnings: string[];
}

export interface WorkspaceDaemonProbe {
  healthy: boolean;
  url: string;
}

export interface ResolveRequest extends DecisionResolveInput {
  workspaceId: string;
  decisionId: string;
}

export type ResolveResult =
  | { ok: true; workspaceId: string; decision: DecisionRecord }
  | { ok: false; code: string; status: number; detail: string };

export interface AggregatorOptions {
  detectDaemon: (root: string) => Promise<WorkspaceDaemonProbe | null>;
  fetchImpl?: typeof fetch;
  now?: () => number;
  store?: (root: string) => Pick<DecisionStore, 'read'>;
}

interface WorkspaceRead {
  registration: WorkspaceRegistration;
  workspaceId: string;
  workspaceName: string;
  source: WorkspaceIdSource;
  readable: boolean;
  hostile: boolean;
  decisions: DecisionRecord[];
  skippedLines: number;
  degraded: boolean;
  online: boolean;
  url: string;
}

const MAX_NAME = 120;
function cleanText(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() !== '' ? value.trim().slice(0, MAX_NAME) : fallback;
}
function rootLabel(root: string): string { return path.basename(path.resolve(root)) || 'workspace'; }

function readWorkspaceFile(root: string): { id?: string; name?: string; degraded: boolean } {
  const result = readJsonObjectTolerant(path.join(root, '.chorus', 'workspace.json'));
  if (result.value === undefined) return { degraded: result.invalid };
  return {
    id: cleanText(result.value.id, ''),
    name: cleanText(result.value.name, ''),
    degraded: false,
  };
}

function readDecisions(root: string, store: (root: string) => Pick<DecisionStore, 'read'>): { readable: boolean; decisions: DecisionRecord[]; skippedLines: number } {
  const file = path.join(path.resolve(root), '.chorus', 'decisions.jsonl');
  if (!existsSync(file)) return { readable: true, decisions: [], skippedLines: 0 };
  try {
    if (!statSync(file).isFile()) return { readable: false, decisions: [], skippedLines: 0 };
    const result = store(root).read();
    if (result.missing) return { readable: false, decisions: [], skippedLines: 0 };
    return { readable: true, decisions: result.decisions, skippedLines: result.skippedLines };
  } catch {
    return { readable: false, decisions: [], skippedLines: 0 };
  }
}

async function readWorkspace(registration: WorkspaceRegistration, options: AggregatorOptions): Promise<WorkspaceRead> {
  const root = path.resolve(registration.root);
  const label = rootLabel(root);
  const fallbackId = label;
  const base: WorkspaceRead = {
    registration,
    workspaceId: fallbackId,
    workspaceName: registration.name || label,
    source: 'inferred',
    readable: true,
    hostile: false,
    decisions: [],
    skippedLines: 0,
    degraded: false,
    online: false,
    url: '',
  };
  try {
    if (!statSync(root).isDirectory()) return { ...base, readable: false, hostile: true };
  } catch {
    return { ...base, readable: false, hostile: true };
  }
  const file = readWorkspaceFile(root);
  const workspaceId = file.id || fallbackId;
  const workspaceName = file.name || registration.name || label;
  const journal = readDecisions(root, options.store ?? ((workspaceRoot) => new DecisionStore({ rootDir: workspaceRoot })));
  let probe: WorkspaceDaemonProbe | null = null;
  try { probe = await options.detectDaemon(root); } catch { probe = null; }
  return {
    ...base,
    workspaceId,
    workspaceName,
    source: file.id ? 'workspace-json' : 'inferred',
    readable: journal.readable,
    decisions: journal.decisions,
    skippedLines: journal.skippedLines,
    degraded: file.degraded || journal.skippedLines > 0,
    online: probe?.healthy === true,
    url: probe?.url ?? '',
  };
}

function sortWorkspaces(workspaces: AggregatedWorkspace[]): AggregatedWorkspace[] {
  const rank: Record<WorkspaceDaemonStatus, number> = { online: 0, offline: 1, unreadable: 2, conflict: 3 };
  return [...workspaces].sort((left, right) => Number(right.active) - Number(left.active) || rank[left.daemonStatus] - rank[right.daemonStatus] || left.workspaceName.localeCompare(right.workspaceName));
}

function aggregate(read: WorkspaceRead[], activeId: string, now: () => number): { workspaces: AggregatedWorkspace[]; items: AggregatedDecisionItem[]; snapshot: DecisionsSnapshot } {
  const readable = read.filter((entry) => entry.readable);
  const idCounts = new Map<string, number>();
  for (const entry of readable) idCounts.set(entry.workspaceId, (idCounts.get(entry.workspaceId) ?? 0) + 1);
  const workspaces: AggregatedWorkspace[] = [];
  const items: AggregatedDecisionItem[] = [];
  let skippedLines = 0;
  for (const entry of read) {
    const duplicate = readable.length > 0 && idCounts.get(entry.workspaceId)! > 1;
    const conflict = duplicate;
    const readableEntry = entry.readable && !conflict;
    const pending = readableEntry ? entry.decisions.filter((decision) => decision.status === 'pending') : null;
    const workspaceKey = conflict ? `${entry.workspaceId}#${rootLabel(entry.registration.root)}` : entry.workspaceId;
    const status: WorkspaceDaemonStatus = !entry.readable ? 'unreadable' : conflict ? 'conflict' : entry.online ? 'online' : 'offline';
    workspaces.push({
      workspaceKey,
      workspaceId: entry.workspaceId,
      workspaceName: entry.workspaceName,
      rootLabel: rootLabel(entry.registration.root),
      workspaceIdSource: entry.source,
      active: entry.workspaceId === activeId,
      readable: entry.readable,
      conflict,
      online: readableEntry && entry.online,
      daemonStatus: status,
      degraded: entry.degraded,
      skippedLines: entry.skippedLines,
      pending: pending === null ? null : pending.length,
      blocking: pending === null ? null : pending.filter((decision) => decision.blocking === true).length,
      total: readableEntry ? entry.decisions.length : null,
    });
    skippedLines += entry.skippedLines;
    if (!readableEntry) continue;
    for (const decision of entry.decisions) {
      items.push({
        workspaceKey,
        workspaceId: entry.workspaceId,
        workspaceName: entry.workspaceName,
        workspaceOnline: entry.online,
        workspaceIdSource: entry.source,
        decision,
      });
    }
  }
  const sorted = sortWorkspaces(workspaces);
  const snapshot: DecisionsSnapshot = {
    generatedAt: now(),
    activeWorkspaceId: activeId,
    workspaces: sorted,
    items,
    skippedLines,
    unreadable: workspaces.filter((workspace) => workspace.daemonStatus === 'unreadable').length,
    conflicts: workspaces.filter((workspace) => workspace.conflict).length,
    warnings: [],
  };
  return { workspaces: sorted, items, snapshot };
}

export class DecisionsAggregator {
  private readonly registry: WorkspaceRegistrySnapshot;
  private readonly options: AggregatorOptions;
  private onlineUrls = new Map<string, string>();

  constructor(registry: WorkspaceRegistrySnapshot, options: AggregatorOptions) {
    this.registry = registry;
    this.options = options;
  }

  async listAll(): Promise<DecisionsSnapshot> {
    const read = await Promise.all(this.registry.workspaces.map((entry) => readWorkspace(entry, this.options)));
    this.onlineUrls = new Map();
    for (const entry of read) {
      const workspaceId = entry.workspaceId;
      const duplicate = read.filter((other) => other.readable && other.workspaceId === workspaceId).length > 1;
      if (entry.readable && !duplicate && entry.online && entry.url) this.onlineUrls.set(workspaceId, entry.url);
    }
    const { snapshot } = aggregate(read, this.registry.activeId, this.options.now ?? Date.now);
    snapshot.warnings = [...this.registry.warnings];
    return snapshot;
  }

  async resolve(request: unknown): Promise<ResolveResult> {
    const parsed = parseResolveRequest(request);
    if (!parsed.ok) return { ok: false, code: 'invalid-request', status: 400, detail: parsed.detail };
    const value = parsed.value;
    const snapshot = await this.listAll();
    const workspace = snapshot.workspaces.find((entry) => entry.workspaceId === value.workspaceId && !entry.conflict);
    if (!workspace) {
      const conflict = snapshot.workspaces.some((entry) => entry.workspaceId === value.workspaceId && entry.conflict);
      return { ok: false, code: conflict ? 'workspace-conflict' : 'workspace-not-found', status: 404, detail: `workspace not found: ${value.workspaceId}` };
    }
    if (!workspace.readable) return { ok: false, code: 'workspace-unreadable', status: 503, detail: `workspace unreadable: ${workspace.workspaceName}` };
    const item = snapshot.items.find((entry) => entry.workspaceId === value.workspaceId && entry.decision.id === value.decisionId);
    if (!item) return { ok: false, code: 'not-found', status: 404, detail: `decision not found: ${value.decisionId}` };
    if (!workspace.online) return { ok: false, code: 'workspace-offline', status: 503, detail: `workspace offline: ${workspace.workspaceName}` };
    const url = this.onlineUrls.get(value.workspaceId);
    if (!url) return { ok: false, code: 'workspace-offline', status: 503, detail: `workspace offline: ${workspace.workspaceName}` };
    const fetchImpl = this.options.fetchImpl ?? fetch;
    let response: Response;
    try {
      response = await fetchImpl(`${url}/api/decisions/${encodeURIComponent(value.decisionId)}/resolve`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ action: value.action, ...(value.optionId === undefined ? {} : { optionId: value.optionId }), ...(value.note === undefined ? {} : { note: value.note }), actor: 'user' }),
      });
    } catch (error) {
      return { ok: false, code: 'workspace-offline', status: 503, detail: `workspace daemon unavailable: ${error instanceof Error ? error.message : String(error)}` };
    }
    let body: Record<string, unknown> = {};
    try { body = (await response.json()) as Record<string, unknown>; } catch { body = {}; }
    if (!response.ok) return { ok: false, code: typeof body.error === 'string' ? body.error : 'resolve-failed', status: response.status, detail: typeof body.detail === 'string' ? body.detail : `HTTP ${response.status}` };
    const decision = body.decision as DecisionRecord | undefined;
    if (!decision || decision.id !== value.decisionId) return { ok: false, code: 'invalid-response', status: 502, detail: 'daemon response is missing decision' };
    return { ok: true, workspaceId: value.workspaceId, decision };
  }
}

function parseResolveRequest(value: unknown): { ok: true; value: ResolveRequest } | { ok: false; detail: string } {
  if (typeof value !== 'object' || value === null) return { ok: false, detail: 'payload must be an object' };
  const input = value as Record<string, unknown>;
  if (typeof input.workspaceId !== 'string' || input.workspaceId.trim() === '') return { ok: false, detail: 'workspaceId required' };
  if (typeof input.decisionId !== 'string' || input.decisionId.trim() === '') return { ok: false, detail: 'decisionId required' };
  if (!['approve', 'reject', 'choose', 'request_changes'].includes(String(input.action))) return { ok: false, detail: 'invalid action' };
  if (input.optionId !== undefined && typeof input.optionId !== 'string') return { ok: false, detail: 'optionId must be string' };
  if (input.note !== undefined && typeof input.note !== 'string') return { ok: false, detail: 'note must be string' };
  return { ok: true, value: { workspaceId: input.workspaceId.trim(), decisionId: input.decisionId.trim(), action: input.action as ResolveRequest['action'], ...(typeof input.optionId === 'string' ? { optionId: input.optionId } : {}), ...(typeof input.note === 'string' ? { note: input.note } : {}) } };
}
