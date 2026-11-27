import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BINDING_STATE, REASON_CODE, REASON_DISPLAY, REASON_STATE, STORE_SCHEMA,
  resolveAgentBindings, formatReason,
} from '../../src/desktop/renderer/shell/content/agent-bindings.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const readJson = (file: string): any => JSON.parse(read(file));
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;

const STORE_FILE = 'team/agent-bindings.json';
const SOURCE_FILE = 'src/desktop/renderer/shell/content/agent-bindings.js';
const store = readJson(STORE_FILE);
const registry = readJson('team/tools.json');
const AGENT = { id: 'agent.fixture.lead' };
const binding = (entry: any): any => ({ ...store, agents: { [AGENT.id]: entry } });
const approve = (id: string) => ({ state: 'approved', decisionRef: `test/decision/${id}`, ts: '2026-11-26T00:00:00Z' });

describe('T-0029 / D-233 authoritative store schema', () => {
  it('parses with the expected schema, key, authority and owner', () => {
    expect(store.schema).toBe('chorus/agent-bindings/v1');
    expect(store.schema).toBe(STORE_SCHEMA);
    expect(store.bindingKey).toBe('agent.id');
    expect(store.materialized).toBe(true);
    expect(store.authority.scope).toBe('authoritative-per-agent-bindings');
    for (const action of ['programmatic-write', 'audit', 'rollback']) {
      expect(store.authority.centralized).toContain(action);
    }
    expect(store.owner.maintainer).toBeTruthy();
    expect(store.owner.reviewer).toBeTruthy();
    expect(store.owner.gate).toBe('R1');
  });

  it('defines a single write/audit/rollback entry with bounded retention left open', () => {
    const entry = store.writeAuditRollback;
    expect(entry.entryPoint).toContain('team/agent-bindings.json');
    expect(entry.write).toContain('审批');
    expect(entry.audit).toContain('追加');
    expect(entry.rollback).toContain('恢复');
    expect(entry.appendOnlyAudit).toBe(true);
    expect(entry.centralized).toBe(true);
    for (const field of ['auditRetentionTtl', 'auditMaxRecords', 'auditMaxBytes', 'archiveLocation', 'archiveFormat']) {
      expect(entry.boundedRetention[field]).toBeNull();
    }
    expect(entry.boundedRetention.status).toBe('explicit-open-parameter');
    expect(entry.boundedRetention.infiniteRetention).toBe(false);
  });

  it('fabricates no agent, no approval and no runtime-verified claim', () => {
    // T-0035 / D-238 superseded the original zero-binding starting state with 12 approved per-agent bindings.
    expect(Object.keys(store.agents)).toHaveLength(12);
    expect(store.verification.fabricatedApproval).toBe(false);
    expect(store.verification.registryTools).toBe('declared-not-runtime-verified');
    expect(store.verification.bindings).toContain('12-agent-bindings-9-approvals-not-runtime-verified');
    // A field whose exact value is "runtime-verified" would be a claim; negations/prose are not.
    const hasRuntimeClaim = (value: any): boolean => {
      if (typeof value === 'string') return value === 'runtime-verified';
      if (Array.isArray(value)) return value.some(hasRuntimeClaim);
      if (value && typeof value === 'object') return Object.values(value).some(hasRuntimeClaim);
      return false;
    };
    expect(hasRuntimeClaim(store)).toBe(false);
    expect(JSON.stringify(store)).not.toContain('C:\\');
    expect(JSON.stringify(store)).not.toContain('/Users/');
  });

  it('documents per-agent entry contract including per-fine-item approval granularity', () => {
    expect(store.perAgentEntrySchema.key).toContain('agent.id');
    expect(store.perAgentEntrySchema.approvalGranularity).toBe('per-resolved-fine-item-not-per-group');
    expect(store.perAgentEntrySchema.groupBindingRule).toContain('BINDING_NOT_APPROVED');
    expect(store.perAgentEntrySchema.groupBindingRule).toContain('BINDING_REVOKED');
    expect(store.perAgentEntrySchema.fields.approvals).toContain('decisionRef');
  });
});

describe('T-0029 / R21.2 closed vocabulary and four honest states', () => {
  it('has exactly four states and exactly six closed reason codes', () => {
    expect(Object.values(BINDING_STATE)).toEqual(['present', 'explicit-none', 'unknown', 'failed']);
    expect(Object.keys(REASON_CODE)).toHaveLength(6);
    expect(Object.values(REASON_CODE)).toEqual([
      'BINDING_ID_UNRESOLVED', 'BINDING_ABSENT', 'REGISTRY_NOT_LOADED',
      'BINDING_NOT_APPROVED', 'BINDING_REVOKED', 'READ_FAILED',
    ]);
    expect(Object.keys(REASON_STATE)).toHaveLength(6);
    expect(Object.values(REASON_STATE).filter((s) => s === BINDING_STATE.UNKNOWN)).toHaveLength(5);
    expect(Object.values(REASON_STATE).filter((s) => s === BINDING_STATE.FAILED)).toHaveLength(1);
  });

  it('pins fixed display strings and keeps unapproved/revoked distinct from unresolved', () => {
    expect(REASON_DISPLAY.BINDING_ABSENT).toBe('无权威绑定（且无 role 模板）');
    expect(REASON_DISPLAY.REGISTRY_NOT_LOADED).toBe('注册表未加载');
    expect(REASON_DISPLAY.BINDING_NOT_APPROVED).toBe('绑定未获批准');
    expect(REASON_DISPLAY.BINDING_REVOKED).toBe('绑定已撤销');
    expect(REASON_DISPLAY.READ_FAILED).toBe('读取失败，稍后重试；不伪造工具');
    expect(formatReason(REASON_CODE.BINDING_ID_UNRESOLVED, ['x.id', 'y.id'])).toBe('绑定 ID 未解析：x.id, y.id');
    expect(REASON_DISPLAY.BINDING_NOT_APPROVED).not.toContain('未解析');
    expect(REASON_DISPLAY.BINDING_REVOKED).not.toContain('未解析');
    expect(formatReason('INVENTED_CODE' as any)).toBe('');
  });

  it('every returned reason is in the closed vocabulary and matches its state', () => {
    const views = [
      resolveAgentBindings({ agent: AGENT, store, registry }),
      resolveAgentBindings({ agent: AGENT, store, registry, loadState: 'failed' }),
      resolveAgentBindings({ agent: AGENT, store: binding({ toolIds: ['missing.id'] }), registry }),
      resolveAgentBindings({ agent: AGENT, store: binding({ toolIds: ['chorus.decision'] }), registry }),
    ];
    for (const view of views) {
      if (view.reason !== null) {
        expect(Object.values(REASON_CODE)).toContain(view.reason);
        expect(REASON_STATE[view.reason as keyof typeof REASON_STATE]).toBe(view.state);
        expect(view.message).toBeTruthy();
      }
    }
  });
});

describe('T-0029 / R21.2 all six reason codes', () => {
  it('READ_FAILED (failed): load failure, missing agent.id, or untrustworthy store', () => {
    for (const loadState of ['failed', 'loading'] as const) {
      const view = resolveAgentBindings({ agent: AGENT, store, registry, loadState });
      expect(view.state).toBe(BINDING_STATE.FAILED);
      expect(view.reason).toBe(REASON_CODE.READ_FAILED);
    }
    expect(resolveAgentBindings({ store, registry }).reason).toBe(REASON_CODE.READ_FAILED);
    expect(resolveAgentBindings({ agent: AGENT, store: null, registry }).reason).toBe(REASON_CODE.READ_FAILED);
    const wrongSchema = resolveAgentBindings({ agent: AGENT, store: { ...store, schema: 'chorus/other/v1' }, registry });
    expect(wrongSchema.reason).toBe(REASON_CODE.READ_FAILED);
  });

  it('BINDING_ABSENT (unknown): authoritative store has no entry for a real agent', () => {
    // D-238 bound those three real ids; only never-bound ids remain BINDING_ABSENT.
    for (const id of ['agent.fixture.unbound', 'agent.example.lead-01']) {
      const view = resolveAgentBindings({ agent: { id }, store, registry });
      expect(view.state).toBe(BINDING_STATE.UNKNOWN);
      expect(view.reason).toBe(REASON_CODE.BINDING_ABSENT);
      expect(view.message).toBe('无权威绑定（且无 role 模板）');
      expect(view.state).not.toBe(BINDING_STATE.EXPLICIT_NONE);
      expect(view.tools).toHaveLength(0);
    }
  });

  it('REGISTRY_NOT_LOADED (unknown): registry unavailable cannot yield empty success', () => {
    const view = resolveAgentBindings({ agent: AGENT, store: binding({ toolIds: ['primitive.read'] }), registry: null });
    expect(view.state).toBe(BINDING_STATE.UNKNOWN);
    expect(view.reason).toBe(REASON_CODE.REGISTRY_NOT_LOADED);
    expect(view.message).toBe('注册表未加载');
    expect(view.tools).toHaveLength(0);
  });

  it('BINDING_ID_UNRESOLVED (unknown): ids are listed verbatim, no fake tool emitted', () => {
    const view = resolveAgentBindings({
      agent: AGENT,
      store: binding({ toolIds: ['primitive.read', 'not.in.registry', 'toString'] }),
      registry,
    });
    expect(view.state).toBe(BINDING_STATE.UNKNOWN);
    expect(view.reason).toBe(REASON_CODE.BINDING_ID_UNRESOLVED);
    expect(view.unresolvedToolIds).toEqual(['not.in.registry', 'toString']);
    expect(view.message).toBe('绑定 ID 未解析：not.in.registry, toString');
    expect(view.tools).toHaveLength(0);
  });

  it('BINDING_NOT_APPROVED (unknown): resolvable id lacks recorded binding-time approval', () => {
    const view = resolveAgentBindings({ agent: AGENT, store: binding({ toolIds: ['chorus.task.create'] }), registry });
    expect(view.state).toBe(BINDING_STATE.UNKNOWN);
    expect(view.reason).toBe(REASON_CODE.BINDING_NOT_APPROVED);
    expect(view.message).toBe('绑定未获批准');
    expect(view.message).not.toContain('未解析');
  });

  it('BINDING_REVOKED (unknown): resolvable id whose approval was revoked', () => {
    const view = resolveAgentBindings({
      agent: AGENT,
      store: binding({
        toolIds: ['chorus.decision.create'],
        approvals: { 'chorus.decision.create': { state: 'revoked', decisionRef: 'test/decision/x' } },
      }),
      registry,
    });
    expect(view.state).toBe(BINDING_STATE.UNKNOWN);
    expect(view.reason).toBe(REASON_CODE.BINDING_REVOKED);
    expect(view.message).toBe('绑定已撤销');
    expect(view.message).not.toContain('未解析');
  });
});

describe('T-0029 / R21.3 group→child high-risk approval derivation', () => {
  it('coarse group inherits approval requirement from its high-risk child', () => {
    const unresolved = resolveAgentBindings({ agent: AGENT, store: binding({ toolIds: ['chorus.decision'] }), registry });
    expect(unresolved.reason).toBe(REASON_CODE.BINDING_NOT_APPROVED);

    const approved = resolveAgentBindings({
      agent: AGENT,
      store: binding({
        toolIds: ['chorus.decision'],
        approvals: { 'chorus.decision.create': approve('chorus.decision.create') },
      }),
      registry,
    });
    expect(approved.state).toBe(BINDING_STATE.PRESENT);
    expect(approved.leafIds).toContain('chorus.decision.create');
    expect(approved.leafIds).toContain('chorus.decision.wait');
  });

  it('fine-only binding is gated too; revoked child beats unapproved sibling', () => {
    const fine = resolveAgentBindings({ agent: AGENT, store: binding({ toolIds: ['chorus.task.claim'] }), registry });
    expect(fine.reason).toBe(REASON_CODE.BINDING_NOT_APPROVED);

    const mixed = resolveAgentBindings({
      agent: AGENT,
      store: binding({
        toolIds: ['chorus.task'],
        approvals: {
          'chorus.task.create': { state: 'revoked', decisionRef: 'test/decision/revoke' },
          'chorus.task.claim': { state: 'pending' },
        },
      }),
      registry,
    });
    expect(mixed.reason).toBe(REASON_CODE.BINDING_REVOKED);
  });

  it('an approval without a reviewable decisionRef is not an approval', () => {
    const view = resolveAgentBindings({
      agent: AGENT,
      store: binding({
        toolIds: ['chorus.task.create'],
        approvals: { 'chorus.task.create': { state: 'approved' } },
      }),
      registry,
    });
    expect(view.reason).toBe(REASON_CODE.BINDING_NOT_APPROVED);
  });

  it('low/medium groups and fine items need no approval', () => {
    const view = resolveAgentBindings({
      agent: AGENT,
      store: binding({ toolIds: ['primitive.read', 'chorus.evidence', 'chorus.evidence.read'] }),
      registry,
    });
    expect(view.state).toBe(BINDING_STATE.PRESENT);
    expect(view.reason).toBeNull();
    expect(view.tools.map((t: any) => t.id)).toEqual(['primitive.read', 'chorus.evidence', 'chorus.evidence.read']);
    expect(JSON.stringify(view)).not.toContain('runtime-verified');
    expect(view.bindingSource).toBe('agent');
  });
});

describe('T-0029 / state exclusivity, no fabrication, no UI', () => {
  it('explicit-none comes only from an authoritative empty binding', () => {
    const view = resolveAgentBindings({ agent: AGENT, store: binding({ toolIds: [] }), registry });
    expect(view.state).toBe(BINDING_STATE.EXPLICIT_NONE);
    expect(view.reason).toBeNull();
    expect(view.tools).toHaveLength(0);
    expect(view.unresolvedToolIds).toHaveLength(0);
  });

  it('all four states are reachable and mutually exclusive; unknown never impersonates none', () => {
    const views = [
      resolveAgentBindings({ agent: AGENT, store: binding({ toolIds: ['primitive.read'] }), registry }),
      resolveAgentBindings({ agent: AGENT, store: binding({ toolIds: [] }), registry }),
      resolveAgentBindings({ agent: AGENT, store, registry }),
      resolveAgentBindings({ agent: AGENT, store, registry, loadState: 'failed' }),
    ];
    expect(new Set(views.map((v) => v.state)).size).toBe(4);
    const unknown = views[2];
    expect(unknown.state).not.toBe(views[1].state);
    expect(JSON.stringify(unknown)).not.toContain('Tools.0.0');
    for (const view of views) expect(typeof view.state).toBe('string');
  });

  it('source is data-only: no DOM, fetch, counting or popover implementation', () => {
    const src = read(SOURCE_FILE);
    for (const forbidden of ['document.', 'window.', 'fetch(', 'innerHTML', 'Tools.', 'popover', 'hover']) {
      expect(src).not.toContain(forbidden);
    }
    expect(lineCount(SOURCE_FILE)).toBeLessThanOrEqual(300);
    expect(lineCount('tests/unit/t0029-agent-bindings.test.ts')).toBeLessThanOrEqual(400);
  });

  it('registry tools[] stays declared and unchanged by this foundation task', () => {
    expect(registry.schema).toBe('chorus/tool-registry/v2');
    expect(registry.tools).toHaveLength(13);
    expect(new Set(registry.tools.map((t: any) => t.id)).size).toBe(13);
    for (const tool of registry.tools) expect(tool.verification).toBe('declared');
  });
});
