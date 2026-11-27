/**
 * T-0035 / D-238 — the only programmatic writer of team/agent-bindings.json.
 *
 * Contract (D-228/D-230/D-233/D-238, ADR-0029 R11/R17/R21, AGENTS.md L10/L12/L13):
 *  - authoritative bindings are per-agent, keyed by agent.id; role templates carry no authority;
 *  - toolIds must resolve by exact id to fine (atomic/operation) registry items — no coarse group;
 *  - high-risk fine items need caller-supplied user approval with a reviewable D-238 decisionRef;
 *  - every mutation is atomic per agent, append-only audited, and reversible through this module;
 *  - no verification is upgraded to runtime-verified; no tool/approval/decisionRef is fabricated.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const STORE_SCHEMA = 'chorus/agent-bindings/v1';
export const DECISION_REF = 'D-238';
export const AUDIT_ACTIONS = Object.freeze({ WRITE: 'write', ROLLBACK: 'rollback' } as const);

type Json = Record<string, any>;
type Action = typeof AUDIT_ACTIONS[keyof typeof AUDIT_ACTIONS];
const FINE_GRANULARITY = new Set(['atomic', 'operation']);
const RESERVED_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const META_KEYS = new Set(['status', 'basis', 'task', 'date', 'note', 'authority', 'perAgentEntrySchema', 'writeAuditRollback', 'verification']);

export interface ApprovalInput { state: 'approved'; decisionRef: string; ts: string; actor: string; }
export interface AuditRecord { ts: string; actor: string; agentId: string; action: Action; toolIds: string[]; decisionRef: string; sha256: string; }
export interface WriterOptions { repoRoot?: string; storePath?: string; registryPath?: string; }
export interface WriteInput {
  agentId: string; toolIds: string[]; actor: string; ts?: string;
  approvals?: Record<string, ApprovalInput>; decisionRef?: string; meta?: Record<string, unknown>;
}
export interface RollbackInput { agentId: string; actor: string; ts?: string; decisionRef?: string; }
export interface MatrixInput {
  matrix: Record<string, string[]>; approvals: Record<string, ApprovalInput>;
  actor: string; ts?: string; meta?: Record<string, unknown>;
}

export class BindingsWriterError extends Error {
  constructor(public readonly code: string, message: string, public readonly details: unknown = null) {
    super(message);
    this.name = 'BindingsWriterError';
  }
}

type Ctx = { storeFile: string; registryFile: string; now: () => string };
function context(input: { ts?: string }, options: WriterOptions): Ctx {
  const root = options.repoRoot ?? process.cwd();
  const abs = (custom: string | undefined, fallback: string): string => {
    const p = custom ?? fallback;
    return path.isAbsolute(p) ? p : path.join(root, p);
  };
  return {
    storeFile: abs(options.storePath, 'team/agent-bindings.json'),
    registryFile: abs(options.registryPath, 'team/tools.json'),
    now: () => (input.ts && input.ts.length > 0 ? input.ts : new Date().toISOString()),
  };
}

function readJson(file: string, code: string): Json {
  try { return JSON.parse(readFileSync(file, 'utf8')) as Json; }
  catch (error) { throw new BindingsWriterError(code, `cannot read ${file}`, String(error)); }
}

function canonical(value: any): any {
  if (Array.isArray(value)) return value.map(canonical);
  if (value !== null && typeof value === 'object') {
    const out: Json = {};
    for (const key of Object.keys(value).sort()) out[key] = canonical(value[key]);
    return out;
  }
  return value;
}

/** Digest of the authoritative agents map AFTER the operation; audit records never self-reference. */
function digest(store: Json): string {
  return createHash('sha256').update(JSON.stringify(canonical(store.agents))).digest('hex');
}

function atomicWrite(file: string, store: Json): void {
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    writeFileSync(tmp, `${JSON.stringify(store, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
    renameSync(tmp, file);
  } catch (error) {
    if (existsSync(tmp)) { try { unlinkSync(tmp); } catch { /* best effort cleanup */ } }
    throw new BindingsWriterError('WRITE_FAILED', `atomic write failed for ${file}`, String(error));
  }
}

function loadStore(ctx: Ctx): Json {
  const store = readJson(ctx.storeFile, 'STORE_READ_FAILED');
  if (store.schema !== STORE_SCHEMA || store.bindingKey !== 'agent.id'
    || store.agents === null || typeof store.agents !== 'object' || Array.isArray(store.agents)) {
    throw new BindingsWriterError('STORE_SCHEMA_MISMATCH', 'authoritative store schema/bindingKey/agents invalid');
  }
  if (!Array.isArray(store.audit)) store.audit = [];
  if (store.revisions === null || typeof store.revisions !== 'object' || Array.isArray(store.revisions)) store.revisions = {};
  return store;
}

function loadRegistry(ctx: Ctx): Map<string, Json> {
  const registry = readJson(ctx.registryFile, 'REGISTRY_READ_FAILED');
  if (!Array.isArray(registry.tools)) throw new BindingsWriterError('REGISTRY_INVALID', 'tools[] missing');
  const index = new Map<string, Json>();
  for (const tool of registry.tools) {
    if (tool && typeof tool.id === 'string' && tool.id !== '' && !index.has(tool.id)) index.set(tool.id, tool as Json);
  }
  return index;
}

function requireActor(actor: unknown): string {
  if (typeof actor !== 'string' || actor.trim() === '') throw new BindingsWriterError('ACTOR_INVALID', 'actor must be a non-empty string');
  return actor;
}

function validateAgentId(agentId: unknown): string {
  if (typeof agentId !== 'string' || agentId === '' || RESERVED_KEYS.has(agentId)) {
    throw new BindingsWriterError('AGENT_ID_INVALID', 'agentId must be a non-empty exact id');
  }
  return agentId;
}

function rejectRoleTemplateAuthority(input: Json): void {
  for (const key of ['roleTemplate', 'bindingSource', 'role', 'roleBindings']) {
    if (Object.hasOwn(input, key)) {
      throw new BindingsWriterError('ROLE_TEMPLATE_NOT_AUTHORITATIVE', `${key} cannot grant authority; bindings are per-agent only`, { key });
    }
  }
}

/** Exact-id resolution only; unknown ids and coarse groups are hard failures, never silent skips. */
function validateToolIds(toolIds: unknown, index: Map<string, Json>): string[] {
  if (!Array.isArray(toolIds)) throw new BindingsWriterError('TOOL_IDS_INVALID', 'toolIds must be an array');
  const ids: string[] = [];
  const seen = new Set<string>();
  const unresolved: string[] = [];
  const coarse: string[] = [];
  for (const id of toolIds) {
    if (typeof id !== 'string' || id === '' || !index.has(id)) { unresolved.push(String(id)); continue; }
    const tool = index.get(id)!;
    if (!FINE_GRANULARITY.has(String(tool.granularity))) { coarse.push(id); continue; }
    if (seen.has(id)) throw new BindingsWriterError('DUPLICATE_TOOL_ID', `duplicate toolId: ${id}`, { id });
    seen.add(id);
    ids.push(id);
  }
  if (unresolved.length > 0) throw new BindingsWriterError('TOOL_ID_UNRESOLVED', 'toolId not found by exact id', { unresolved });
  if (coarse.length > 0) throw new BindingsWriterError('COARSE_TOOL_ID', 'coarse group binding is not allowed', { coarse });
  return ids;
}

function isHighRisk(tool: Json): boolean {
  return tool.riskLevel === 'high' && tool.autoAuthorize !== true;
}

/** Persist only approved high-risk fine items; never invent an approval for a low/medium tool. */
function validateApprovals(ids: string[], index: Map<string, Json>, input: WriteInput, decisionRef: string): Json {
  const approvals: Json = {};
  for (const id of ids) {
    if (!isHighRisk(index.get(id)!)) continue;
    const record = input.approvals?.[id];
    if (!record || record.state !== 'approved' || record.decisionRef !== decisionRef
      || typeof record.ts !== 'string' || record.ts === '' || record.actor !== 'user') {
      throw new BindingsWriterError('HIGH_RISK_NOT_APPROVED', `high-risk tool ${id} lacks user approval with decisionRef=${decisionRef}`, { id, decisionRef });
    }
    approvals[id] = { state: 'approved', decisionRef, ts: record.ts };
  }
  return approvals;
}

function refreshDerived(store: Json): void {
  const agents = Object.keys(store.agents);
  const approvals = agents.reduce((total: number, id: string) => {
    const entry = store.agents[id];
    return total + (entry && entry.approvals && typeof entry.approvals === 'object' ? Object.keys(entry.approvals).length : 0);
  }, 0);
  store.status = `authoritative-store-materialized-${agents.length}-agent-bindings-${approvals}-approvals`;
  store.verification = {
    ...(store.verification && typeof store.verification === 'object' ? store.verification : {}),
    bindings: `declared-${agents.length}-agent-bindings-${approvals}-approvals-not-runtime-verified`,
  };
}

function commit(ctx: Ctx, store: Json, fields: { actor: string; agentId: string; action: Action; toolIds: string[]; decisionRef: string }, meta?: Record<string, unknown>): AuditRecord {
  if (meta) {
    for (const [key, value] of Object.entries(meta)) {
      if (!META_KEYS.has(key)) throw new BindingsWriterError('META_KEY_NOT_ALLOWED', `meta key not allowed: ${key}`, { key });
      const current = store[key];
      store[key] = (value !== null && typeof value === 'object' && !Array.isArray(value)
        && current !== null && typeof current === 'object' && !Array.isArray(current))
        ? { ...current, ...value } : value;
    }
  }
  refreshDerived(store);
  const record: AuditRecord = {
    ts: ctx.now(), actor: fields.actor, agentId: fields.agentId, action: fields.action,
    toolIds: [...fields.toolIds], decisionRef: fields.decisionRef, sha256: digest(store),
  };
  store.audit.push(record);
  atomicWrite(ctx.storeFile, store);
  return record;
}

/** Atomic per-agent write keyed by agent.id; all validation happens before any disk mutation. */
export function writeAgentBinding(input: WriteInput, options: WriterOptions = {}): AuditRecord {
  rejectRoleTemplateAuthority(input as unknown as Json);
  const agentId = validateAgentId(input.agentId);
  const actor = requireActor(input.actor);
  const decisionRef = input.decisionRef ?? DECISION_REF;
  if (decisionRef !== DECISION_REF) throw new BindingsWriterError('DECISION_REF_NOT_APPROVED', `only ${DECISION_REF} is an approved decision source`, { decisionRef });
  const ctx = context(input, options);
  const store = loadStore(ctx);
  const index = loadRegistry(ctx);
  const toolIds = validateToolIds(input.toolIds, index);
  const approvals = validateApprovals(toolIds, index, input, decisionRef);
  const entry: Json = { toolIds, bindingSource: 'agent' };
  if (Object.keys(approvals).length > 0) entry.approvals = approvals;
  const prior = Object.hasOwn(store.agents, agentId) ? store.agents[agentId] : null;
  const revisions = (store.revisions[agentId] ??= []) as Json[];
  revisions.push({ entry: prior, decisionRef });
  store.agents[agentId] = entry;
  return commit(ctx, store, { actor, agentId, action: AUDIT_ACTIONS.WRITE, toolIds, decisionRef }, input.meta);
}

/** Rollback is the same entry point in reverse: restore a snapshot, append an audit, no history deletion. */
export function rollbackAgentBinding(input: RollbackInput, options: WriterOptions = {}): AuditRecord {
  const agentId = validateAgentId(input.agentId);
  const actor = requireActor(input.actor);
  const ctx = context(input, options);
  const store = loadStore(ctx);
  const revisions = store.revisions[agentId] as Json[] | undefined;
  if (!Array.isArray(revisions) || revisions.length === 0) {
    throw new BindingsWriterError('NO_ROLLBACK_TARGET', `no rollback snapshot for ${agentId}`, { agentId });
  }
  const previous = revisions.pop()!;
  if (previous.entry === null || previous.entry === undefined) delete store.agents[agentId];
  else store.agents[agentId] = previous.entry;
  const toolIds = Array.isArray(previous.entry?.toolIds) ? [...previous.entry.toolIds] : [];
  const decisionRef = typeof previous.decisionRef === 'string' ? previous.decisionRef : DECISION_REF;
  return commit(ctx, store, { actor, agentId, action: AUDIT_ACTIONS.ROLLBACK, toolIds, decisionRef });
}

/** Apply a caller-supplied approved matrix as a sequence of independent atomic per-agent writes. */
export function applyApprovedMatrix(input: MatrixInput, options: WriterOptions = {}): AuditRecord[] {
  const ids = Object.keys(input.matrix);
  if (ids.length === 0) throw new BindingsWriterError('MATRIX_EMPTY', 'approved matrix is empty');
  return ids.map((agentId) => writeAgentBinding({
    agentId, toolIds: input.matrix[agentId]!, approvals: input.approvals,
    decisionRef: DECISION_REF, actor: requireActor(input.actor), ts: input.ts, meta: input.meta,
  }, options));
}
