/**
 * UI-65 跨工作区拍板控制面：只读枚举 registry root、包装合并 decisions、在线 resolve 路由。
 *
 * - 事实源仍是各 root 的 `.chorus/decisions.jsonl`；本模块不写 journal、不改 DecisionRecord。
 * - 身份必须 `(workspaceId, decision.id)`；duplicate workspaceId 标冲突、不合并、不可拍。
 * - resolve 只在所属 daemon 健康时 POST 其 `/api/decisions/:id/resolve`，离线不写文件、不伪造成功。
 */
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import type { DecisionRecord, DecisionResolveInput, DecisionUpdateInput } from '../../contracts/decision/validation.js';
import { isTestDecision } from '../../contracts/decision/category-runtime.js';
import { parseResolveRequest, parseUpdateRequest } from './decisions-requests.js';
import { amendDecision, type AmendResult } from './decisions-amend.js';
import { ackEvidenceReview as proxyEvidenceReviewAck, type ReviewAckResult } from './decisions-review.js';
import { decisionFailure, proxyDecisionWrite, type DecisionProxyFailure } from './decisions-proxy.js';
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

export interface UpdateRequest extends DecisionUpdateInput {
  workspaceId: string;
  decisionId: string;
}

export type ResolveResult =
  | { ok: true; workspaceId: string; decision: DecisionRecord }
  | { ok: false; code: string; status: number; detail: string; decision?: DecisionRecord };

export type UpdateResult = ResolveResult;
export type { AmendResult } from './decisions-amend.js';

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
    const pending = readableEntry ? entry.decisions.filter((decision) => decision.status === 'pending' && !isTestDecision(decision)) : null;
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

  /** ???? workspace ? daemon URL;??/???/???????,????? */
  async resolveWorkspace(workspaceId: string, decisionId: string): Promise<{ ok: true; url: string; workspaceId: string } | { ok: false; failure: DecisionProxyFailure }> {
    const snapshot = await this.listAll();
    const workspace = snapshot.workspaces.find((entry) => entry.workspaceId === workspaceId && !entry.conflict);
    if (!workspace) {
      const conflict = snapshot.workspaces.some((entry) => entry.workspaceId === workspaceId && entry.conflict);
      return { ok: false, failure: decisionFailure(conflict ? 'workspace-conflict' : 'workspace-not-found', 404, 'workspace not found: ' + workspaceId) };
    }
    if (!workspace.readable) return { ok: false, failure: decisionFailure('workspace-unreadable', 503, 'workspace unreadable: ' + workspace.workspaceName) };
    const item = snapshot.items.find((entry) => entry.workspaceId === workspaceId && entry.decision.id === decisionId);
    if (!item) return { ok: false, failure: decisionFailure('not-found', 404, 'decision not found: ' + decisionId) };
    const url = this.onlineUrls.get(workspaceId);
    if (!workspace.online || !url) return { ok: false, failure: decisionFailure('workspace-offline', 503, 'workspace offline: ' + workspace.workspaceName) };
    return { ok: true, url, workspaceId };
  }

  async resolve(request: unknown): Promise<ResolveResult> {
    const parsed = parseResolveRequest(request);
    if (!parsed.ok) return { ok: false, code: 'invalid-request', status: 400, detail: parsed.detail };
    const value = parsed.value;
    const target = await this.resolveWorkspace(value.workspaceId, value.decisionId);
    if (!target.ok) return target.failure;
    return proxyDecisionWrite(this.options, target.url, target.workspaceId, value.decisionId, 'POST', { action: value.action, ...(value.optionId === undefined ? {} : { optionId: value.optionId }), ...(value.note === undefined ? {} : { note: value.note }) }, 'resolve-failed');
  }

  /** ?? pending ??:? resolve ??? workspace ??/????????? daemon PATCH? */
  async update(request: unknown): Promise<UpdateResult> {
    const parsed = parseUpdateRequest(request);
    if (!parsed.ok) return { ok: false, code: 'invalid-request', status: 400, detail: parsed.detail };
    const target = await this.resolveWorkspace(parsed.value.workspaceId, parsed.value.decisionId);
    if (!target.ok) return target.failure;
    return proxyDecisionWrite(this.options, target.url, target.workspaceId, parsed.value.decisionId, 'PATCH', { ...parsed.value }, 'update-failed');
  }

  /** task-256：resolved+未落地更正；仅当前 workspace 且在线可写，跨区只读。 */
  async amend(request: unknown): Promise<AmendResult> {
    return amendDecision(this.options, this, this.registry.activeId, request);
  }
  async ackEvidenceReview(request: unknown): Promise<ReviewAckResult> { return proxyEvidenceReviewAck(this.options, this, this.registry.activeId, request); }
}
