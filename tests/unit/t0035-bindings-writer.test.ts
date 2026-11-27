import { afterEach, describe, expect, it } from 'vitest';
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AUDIT_ACTIONS, BindingsWriterError, DECISION_REF, STORE_SCHEMA,
  applyApprovedMatrix, rollbackAgentBinding, writeAgentBinding,
} from '../../src/team-bindings/writer.js';
import { D238_APPROVALS, D238_APPROVAL_TS, D238_MATRIX, D238_STORE_META } from '../../src/team-bindings/d238.js';
import { BINDING_STATE, resolveAgentBindings } from '../../src/desktop/renderer/shell/content/agent-bindings.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const readJson = (file: string): any => JSON.parse(read(file));
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const TS = '2026-11-27T05:00:00.000Z';
const ACTOR = 'dev-implementer';
const HIGH = ['chorus.decision.create', 'chorus.task.create', 'chorus.task.claim'];
const approval = (id: string) => D238_APPROVALS[id]!;
const hasRuntimeClaim = (value: any): boolean => {
  if (typeof value === 'string') return value === 'runtime-verified';
  if (Array.isArray(value)) return value.some(hasRuntimeClaim);
  if (value && typeof value === 'object') return Object.values(value).some(hasRuntimeClaim);
  return false;
};
const dirs: string[] = [];

function fixture() {
  const dir = mkdtempSync(path.join(tmpdir(), 't0035-'));
  dirs.push(dir);
  const store = readJson('team/agent-bindings.json');
  store.agents = {};
  store.audit = [];
  store.revisions = {};
  writeFileSync(path.join(dir, 'agent-bindings.json'), JSON.stringify(store, null, 2));
  copyFileSync(path.join(repoRoot, 'team/tools.json'), path.join(dir, 'tools.json'));
  return { dir, options: { repoRoot: dir, storePath: 'agent-bindings.json', registryPath: 'tools.json' } };
}
const load = (f: ReturnType<typeof fixture>): any => JSON.parse(readFileSync(path.join(f.dir, 'agent-bindings.json'), 'utf8'));
const codeOf = (fn: () => unknown): string => { try { fn(); return 'NO_ERROR'; } catch (e) { return e instanceof BindingsWriterError ? e.code : String(e); } };

afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }); });

describe('T-0035 / D-238 toolIds validation before any write', () => {
  it('resolves ids by exact id against tools.json; unknown ids listed, no partial write', () => {
    const f = fixture();
    expect(codeOf(() => writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read', 'not.in.registry', 'toString'], actor: ACTOR, ts: TS }, f.options))).toBe('TOOL_ID_UNRESOLVED');
    const store = load(f);
    expect(Object.keys(store.agents)).toHaveLength(0);
    expect(store.audit).toHaveLength(0);
    try { writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read '], actor: ACTOR, ts: TS }, f.options); } catch (e) {
      expect((e as BindingsWriterError).details).toMatchObject({ unresolved: ['primitive.read '] });
    }
  });

  it('rejects coarse groups (fine/atomic items only) and duplicate ids', () => {
    const f = fixture();
    for (const group of ['chorus.evidence', 'chorus.decision', 'chorus.task']) {
      expect(codeOf(() => writeAgentBinding({ agentId: 'lead', toolIds: [group], actor: ACTOR, ts: TS }, f.options))).toBe('COARSE_TOOL_ID');
    }
    expect(codeOf(() => writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read', 'primitive.read'], actor: ACTOR, ts: TS }, f.options))).toBe('DUPLICATE_TOOL_ID');
    expect(load(f).audit).toHaveLength(0);
  });

  it('rejects unsafe agent ids, role-template inputs and foreign decisionRef', () => {
    const f = fixture();
    for (const id of ['', '__proto__', 'prototype', 'constructor']) {
      expect(codeOf(() => writeAgentBinding({ agentId: id, toolIds: ['primitive.read'], actor: ACTOR, ts: TS }, f.options))).toBe('AGENT_ID_INVALID');
    }
    expect(codeOf(() => writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read'], actor: ACTOR, ts: TS, roleTemplate: 'lead' } as any, f.options))).toBe('ROLE_TEMPLATE_NOT_AUTHORITATIVE');
    expect(codeOf(() => writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read'], actor: ACTOR, ts: TS, bindingSource: 'role-template' } as any, f.options))).toBe('ROLE_TEMPLATE_NOT_AUTHORITATIVE');
    expect(codeOf(() => writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read'], actor: ACTOR, ts: TS, decisionRef: 'D-999' }, f.options))).toBe('DECISION_REF_NOT_APPROVED');
    expect(load(f).agents).toEqual({});
  });
});

describe('T-0035 / D-238 high-risk approvals are supplied, never fabricated', () => {
  it('blocks all three high-risk fine items without user-approved D-238 records', () => {
    const f = fixture();
    for (const id of HIGH) {
      expect(codeOf(() => writeAgentBinding({ agentId: 'lead', toolIds: [id], actor: ACTOR, ts: TS }, f.options))).toBe('HIGH_RISK_NOT_APPROVED');
    }
    expect(codeOf(() => writeAgentBinding({ agentId: 'lead', toolIds: ['chorus.task.create'], actor: ACTOR, ts: TS,
      approvals: { 'chorus.task.create': { state: 'approved', decisionRef: 'OTHER', ts: TS, actor: 'user' } } }, f.options))).toBe('HIGH_RISK_NOT_APPROVED');
    expect(codeOf(() => writeAgentBinding({ agentId: 'lead', toolIds: ['chorus.task.create'], actor: ACTOR, ts: TS,
      approvals: { 'chorus.task.create': { state: 'approved', decisionRef: DECISION_REF, ts: TS, actor: 'lead' } } }, f.options))).toBe('HIGH_RISK_NOT_APPROVED');
    expect(load(f).audit).toHaveLength(0);
  });

  it('persists exactly three approval fields for high-risk items and none for low/medium', () => {
    const f = fixture();
    writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read', 'chorus.evidence.append', 'chorus.decision.create'],
      approvals: { ...D238_APPROVALS, 'primitive.read': approval('chorus.task.create') }, actor: ACTOR, ts: TS }, f.options);
    const entry = load(f).agents.lead;
    expect(Object.keys(entry.approvals)).toEqual(['chorus.decision.create']);
    expect(entry.approvals['chorus.decision.create']).toEqual({ state: 'approved', decisionRef: DECISION_REF, ts: D238_APPROVAL_TS });
    expect(entry.toolIds).toEqual(['primitive.read', 'chorus.evidence.append', 'chorus.decision.create']);
    const view = resolveAgentBindings({ agent: { id: 'lead' }, store: load(f), registry: readJson('team/tools.json') });
    expect(view.state).toBe(BINDING_STATE.PRESENT);
    expect(hasRuntimeClaim(load(f))).toBe(false);
  });
});

describe('T-0035 / atomic per-agent write, append-only audit and rollback', () => {
  it('keys by agent.id; rewriting one agent never clobbers another', () => {
    const f = fixture();
    writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read'], actor: ACTOR, ts: TS }, f.options);
    writeAgentBinding({ agentId: 'dev-reviewer', toolIds: ['primitive.grep'], actor: ACTOR, ts: TS }, f.options);
    writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read', 'primitive.grep'], actor: ACTOR, ts: TS }, f.options);
    const store = load(f);
    expect(store.agents.lead.toolIds).toEqual(['primitive.read', 'primitive.grep']);
    expect(store.agents['dev-reviewer'].toolIds).toEqual(['primitive.grep']);
    expect(store.agents.lead.bindingSource).toBe('agent');
    expect(Object.keys(store.agents)).toHaveLength(2);
  });

  it('audit records are append-only with exactly seven fields and a reproducible digest', () => {
    const f = fixture();
    const a = writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read'], actor: ACTOR, ts: TS }, f.options);
    const b = writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read', 'primitive.grep'], actor: ACTOR, ts: TS }, f.options);
    const store = load(f);
    expect(store.audit.map((r: any) => r.action)).toEqual([AUDIT_ACTIONS.WRITE, AUDIT_ACTIONS.WRITE]);
    const keys = ['ts', 'actor', 'agentId', 'action', 'toolIds', 'decisionRef', 'sha256'];
    for (const record of [a, b, ...store.audit]) expect(Object.keys(record).sort()).toEqual([...keys].sort());
    expect(store.audit[0]).toEqual(a);
    expect(store.audit[1]).toEqual(b);
    expect(a.ts).toBe(TS);
    expect(a.decisionRef).toBe(DECISION_REF);
    const canonical = (v: any): any => Array.isArray(v) ? v.map(canonical)
      : (v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonical(v[k])])) : v);
    const digest = createHash('sha256').update(JSON.stringify(canonical(store.agents))).digest('hex');
    expect(b.sha256).toBe(digest);
    expect(a.sha256).not.toBe(b.sha256);
  });

  it('rollback restores the prior entry through the same entry point and appends its audit', () => {
    const f = fixture();
    writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read'], actor: ACTOR, ts: TS }, f.options);
    writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read', 'primitive.grep'], actor: ACTOR, ts: TS }, f.options);
    const r1 = rollbackAgentBinding({ agentId: 'lead', actor: ACTOR, ts: TS }, f.options);
    expect(r1.action).toBe(AUDIT_ACTIONS.ROLLBACK);
    expect(load(f).agents.lead.toolIds).toEqual(['primitive.read']);
    rollbackAgentBinding({ agentId: 'lead', actor: ACTOR, ts: TS }, f.options);
    expect(load(f).agents.lead).toBeUndefined();
    expect(codeOf(() => rollbackAgentBinding({ agentId: 'lead', actor: ACTOR, ts: TS }, f.options))).toBe('NO_ROLLBACK_TARGET');
    expect(load(f).audit).toHaveLength(4);
    expect(load(f).audit.map((r: any) => r.action)).toEqual(['write', 'write', 'rollback', 'rollback']);
  });

  it('leaves no temp files on success or failure and never mutates the store on failed writes', () => {
    const f = fixture();
    const before = readFileSync(path.join(f.dir, 'agent-bindings.json'), 'utf8');
    expect(codeOf(() => writeAgentBinding({ agentId: 'lead', toolIds: ['chorus.task.create'], actor: ACTOR, ts: TS }, f.options))).toBe('HIGH_RISK_NOT_APPROVED');
    expect(readFileSync(path.join(f.dir, 'agent-bindings.json'), 'utf8')).toBe(before);
    writeAgentBinding({ agentId: 'lead', toolIds: ['primitive.read'], actor: ACTOR, ts: TS }, f.options);
    expect(readdirSync(f.dir).sort()).toEqual(['agent-bindings.json', 'tools.json']);
  });
});

describe('T-0035 / applying the approved D-238 matrix', () => {
  it('the matrix pins 12 exact per-agent bindings with only fine ids and three high-risk approvals', () => {
    expect(Object.keys(D238_MATRIX)).toHaveLength(12);
    expect(D238_MATRIX).toEqual({
      'lead': ['primitive.read', 'primitive.grep', 'chorus.evidence.read', 'chorus.evidence.append', 'chorus.decision.create', 'chorus.decision.wait', 'chorus.task.create', 'chorus.task.claim'],
      'dev-implementer': ['primitive.read', 'primitive.write', 'primitive.edit', 'primitive.grep', 'chorus.evidence.read', 'chorus.evidence.append', 'chorus.task.create', 'chorus.task.claim'],
      'dev-reviewer': ['primitive.read', 'primitive.grep', 'chorus.evidence.read', 'chorus.decision.wait'],
      'docs-curator': ['primitive.read', 'primitive.write', 'primitive.edit', 'primitive.grep', 'chorus.evidence.read', 'chorus.evidence.append'],
      'design-lead': ['primitive.read', 'primitive.grep', 'chorus.evidence.read'],
      'visual-designer': ['primitive.read', 'primitive.grep', 'chorus.evidence.read'],
      'todo-curator': ['primitive.read', 'primitive.write', 'primitive.edit', 'primitive.grep', 'chorus.evidence.read', 'chorus.evidence.append', 'chorus.decision.create', 'chorus.decision.wait'],
      'slow-leader': ['primitive.read', 'primitive.grep', 'chorus.evidence.read', 'chorus.decision.wait'],
      'markdown-porter': ['primitive.read', 'primitive.write', 'primitive.edit', 'primitive.grep', 'chorus.evidence.read'],
      'team-architect': ['primitive.read', 'primitive.write', 'primitive.edit', 'primitive.grep', 'chorus.evidence.read', 'chorus.evidence.append', 'chorus.decision.create', 'chorus.decision.wait', 'chorus.task.create', 'chorus.task.claim'],
      'product-architect': ['primitive.read', 'primitive.write', 'primitive.edit', 'primitive.grep', 'chorus.evidence.read', 'chorus.evidence.append', 'chorus.decision.wait'],
      'open-source-researcher': ['primitive.read', 'primitive.grep', 'chorus.evidence.read'],
    });
    const registry = readJson('team/tools.json');
    const fine = (id: string) => registry.tools.find((t: any) => t.id === id)?.granularity !== 'group';
    for (const ids of Object.values(D238_MATRIX)) for (const id of ids) expect(fine(id)).toBe(true);
    expect(Object.keys(D238_APPROVALS).sort()).toEqual([...HIGH].sort());
    for (const id of HIGH) expect(approval(id)).toMatchObject({ state: 'approved', decisionRef: DECISION_REF, actor: 'user', ts: D238_APPROVAL_TS });
  });

  it('applyApprovedMatrix writes 12 agents, 9 approvals and 12 audits consumable by the resolver', () => {
    const f = fixture();
    const registryText = readFileSync(path.join(f.dir, 'tools.json'), 'utf8');
    const audits = applyApprovedMatrix({ matrix: D238_MATRIX, approvals: D238_APPROVALS, actor: ACTOR, ts: TS }, f.options);
    const store = load(f);
    expect(audits).toHaveLength(12);
    expect(Object.keys(store.agents)).toHaveLength(12);
    expect(store.audit).toHaveLength(12);
    expect(store.agents.lead.toolIds).toEqual(D238_MATRIX.lead);
    const approvalCount = Object.values(store.agents).reduce((n: number, e: any) => n + Object.keys(e.approvals ?? {}).length, 0);
    expect(approvalCount).toBe(9);
    for (const id of Object.keys(D238_MATRIX)) {
      const view = resolveAgentBindings({ agent: { id }, store, registry: readJson('team/tools.json') });
      expect(view.state).toBe(BINDING_STATE.PRESENT);
    }
    expect(store.status).toBe('authoritative-store-materialized-12-agent-bindings-9-approvals');
    expect(store.verification.bindings).toContain('12-agent-bindings-9-approvals-not-runtime-verified');
    expect(readFileSync(path.join(f.dir, 'tools.json'), 'utf8')).toBe(registryText);
  });

  it('store metadata is applied by the API and a matrix rollback keeps siblings intact', () => {
    const f = fixture();
    applyApprovedMatrix({ matrix: D238_MATRIX, approvals: D238_APPROVALS, actor: ACTOR, ts: TS, meta: D238_STORE_META }, f.options);
    const store = load(f);
    expect(store.task).toBe('T-0035');
    expect(store.note).toContain('bindings writer API');
    expect(store.writeAuditRollback.entryPoint).toContain('src/team-bindings/writer.ts');
    expect(store.verification.fabricatedApproval).toBe(false);
    rollbackAgentBinding({ agentId: 'lead', actor: ACTOR, ts: TS }, f.options);
    const after = load(f);
    expect(after.agents.lead).toBeUndefined();
    expect(Object.keys(after.agents)).toHaveLength(11);
    expect(after.status).toContain('11-agent-bindings');
    expect(after.audit).toHaveLength(13);
    expect(after.audit.at(-1).action).toBe('rollback');
  });

  it('the materialized authoritative store matches the matrix and stays append-only', () => {
    const store = readJson('team/agent-bindings.json');
    expect(store.schema).toBe(STORE_SCHEMA);
    expect(Object.keys(store.agents).sort()).toEqual(Object.keys(D238_MATRIX).sort());
    for (const id of Object.keys(D238_MATRIX)) expect(store.agents[id].toolIds).toEqual(D238_MATRIX[id]);
    expect(Array.isArray(store.audit)).toBe(true);
    expect(store.audit.length).toBeGreaterThanOrEqual(12);
    for (const record of store.audit) expect(Object.keys(record).sort()).toEqual(['action', 'agentId', 'actor', 'decisionRef', 'sha256', 'toolIds', 'ts'].sort());
    expect(JSON.stringify(store)).not.toContain('C:\\');
    expect(hasRuntimeClaim(store)).toBe(false);
  });
});

describe('T-0035 / repository invariants', () => {
  it('keeps line budgets, five README sections and the src module index registration', () => {
    expect(lineCount('src/team-bindings/writer.ts')).toBeLessThanOrEqual(300);
    expect(lineCount('src/team-bindings/d238.ts')).toBeLessThanOrEqual(300);
    expect(lineCount('tests/unit/t0035-bindings-writer.test.ts')).toBeLessThanOrEqual(400);
    const readme = read('src/team-bindings/README.md');
    for (const section of ['职责', '边界', '依赖', '设计取舍', '约束']) expect(readme).toMatch(new RegExp(`^#{1,3}\\s*${section}`, 'm'));
    expect(read('src/README.md')).toContain('team-bindings/README.md');
    expect(readJson('team/tools.json').tools).toHaveLength(13);
  });
});
