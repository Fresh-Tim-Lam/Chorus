import { afterEach, describe, expect, it } from 'vitest';
import { appendFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DecisionStore } from '../../src/daemon/decisions/decision-store';
import type { DecisionInput } from '../../src/contracts/decision/validation';
import {
  containsSensitiveData,
  validateDecisionCancel,
  validateDecisionInput,
  validateDecisionResolve,
} from '../../src/contracts/decision/validation';

const roots: string[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-decisions-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  return root;
}

function baseInput(key: string, extra: Partial<DecisionInput> = {}): DecisionInput {
  return { idempotencyKey: key, title: '部署 schema 变更', summary: '是否允许迁移生产 schema', kind: 'approve', blocking: true, ...extra };
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('DecisionStore', () => {
  it('creates a pending record and is idempotent by idempotencyKey', () => {
    const root = newRoot();
    const store = new DecisionStore({ rootDir: root, now: () => 1000 });
    const first = store.create(baseInput('idem-1'));
    expect(first).toMatchObject({ idempotent: false, decision: { id: 'D-0001', revision: 1, status: 'pending' } });
    const replay = store.create(baseInput('idem-1', { title: '不同标题', summary: '不同正文' }));
    expect(replay.idempotent).toBe(true);
    expect(replay.decision.id).toBe(first.decision.id);
    expect(replay.decision.title).toBe('部署 schema 变更');
    expect(store.read().decisions).toHaveLength(1);
  });

  it('persists pending across store restart and lists filtered history', () => {
    const root = newRoot();
    const first = new DecisionStore({ rootDir: root, now: () => 1000 });
    const created = first.create(baseInput('persist'));
    const reopened = new DecisionStore({ rootDir: root, now: () => 2000 });
    expect(reopened.get(created.decision.id)?.status).toBe('pending');
    expect(reopened.list({ status: 'pending' })).toHaveLength(1);
    expect(reopened.list({ status: 'resolved' })).toHaveLength(0);
  });

  it('resolves pending once with revision+1 and rejects double resolution', () => {
    const root = newRoot();
    const store = new DecisionStore({ rootDir: root, now: () => 1000 });
    const id = store.create(baseInput('resolve-1')).decision.id;
    const resolved = store.resolve(id, { action: 'approve', note: '同意，先灰度' });
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    expect(resolved.decision).toMatchObject({ status: 'resolved', revision: 2, resolution: { action: 'approve', actor: 'user', note: '同意，先灰度', revision: 2 } });
    expect(store.resolve(id, { action: 'reject' })).toMatchObject({ ok: false, code: 'not-pending' });
    expect(store.cancel(id, { reason: 'late' })).toMatchObject({ ok: false, code: 'not-pending' });
  });

  it('validates choose action against kind/options', () => {
    const root = newRoot();
    const store = new DecisionStore({ rootDir: root, now: () => 1000 });
    const choose = store.create(
      baseInput('choose-1', { kind: 'choose', options: [{ id: 'a', label: '方案 A' }, { id: 'b', label: '方案 B' }] }),
    ).decision;
    expect(store.resolve(choose.id, { action: 'choose' })).toMatchObject({ ok: false, code: 'option-required' });
    expect(store.resolve(choose.id, { action: 'choose', optionId: 'missing' })).toMatchObject({ ok: false, code: 'option-not-found' });
    const ok = store.resolve(choose.id, { action: 'choose', optionId: 'b' });
    expect(ok.ok && ok.decision.resolution).toMatchObject({ action: 'choose', optionId: 'b' });
    const approve = store.create(baseInput('approve-choose')).decision;
    expect(store.resolve(approve.id, { action: 'choose', optionId: 'a' })).toMatchObject({ ok: false, code: 'invalid-action' });
  });

  it('agent can cancel pending and cancelled decisions reject resolution', () => {
    const root = newRoot();
    const store = new DecisionStore({ rootDir: root, now: () => 1000 });
    const id = store.create(baseInput('cancel-1')).decision.id;
    const cancelled = store.cancel(id, { reason: '方案已撤回', actor: 'agent' });
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;
    expect(cancelled.decision).toMatchObject({ status: 'cancelled', revision: 2, cancellation: { reason: '方案已撤回', actor: 'agent' } });
    expect(store.resolve(id, { action: 'approve' })).toMatchObject({ ok: false, code: 'not-pending' });
  });

  it('expires pending by expiresAt without auto-applying defaultAction', () => {
    const root = newRoot();
    let now = 1000;
    const store = new DecisionStore({ rootDir: root, now: () => now });
    const id = store.create(baseInput('expire-1', { expiresAt: 1500, defaultAction: { action: 'approve', authorizedBy: '用户预先授权' } })).decision.id;
    now = 2000;
    expect(store.get(id)).toMatchObject({ status: 'expired', revision: 1 });
    expect(store.resolve(id, { action: 'approve' })).toMatchObject({ ok: false, code: 'expired' });
    expect(store.get(id)?.resolution).toBeUndefined();
    expect(new DecisionStore({ rootDir: root, now: () => 3000 }).get(id)?.status).toBe('expired');
  });

  it('skips corrupt lines and deduplicates concurrent create by key', async () => {
    const root = newRoot();
    const first = new DecisionStore({ rootDir: root, now: () => 1000 });
    const second = new DecisionStore({ rootDir: root, now: () => 1001 });
    const [left, right] = await Promise.all([Promise.resolve().then(() => first.create(baseInput('concurrent'))), Promise.resolve().then(() => second.create(baseInput('concurrent')))]);
    expect(left.decision.id).toBe(right.decision.id);
    expect(first.read().decisions).toHaveLength(1);
    appendFileSync(path.join(root, '.chorus', 'decisions.jsonl'), '{bad json\n');
    expect(first.read().skippedLines).toBe(1);
  });
});

describe('decision validation', () => {
  it('accepts full structured input and rejects invalid shape/options', () => {
    const valid = validateDecisionInput(
      {
        idempotencyKey: 'k1',
        title: '是否发布',
        summary: '发布 v1',
        kind: 'choose',
        blocking: true,
        options: [{ id: 'a', label: '发布' }, { id: 'b', label: '等待' }],
        recommendation: { optionId: 'a', why: '用户等待中' },
        risk: { level: 'high', irreversible: false },
        evidence: [{ label: '测试报告', path: 'artifacts/report.md', location: { startLine: 1 } }],
        expiresAt: 2000,
      },
      1000,
    );
    expect(valid.ok).toBe(true);
    if (!valid.ok) return;
    expect(valid.value.kind).toBe('choose');
    expect(validateDecisionInput({ idempotencyKey: 'k', title: 't', summary: 's', kind: 'choose', blocking: true }, 1000)).toMatchObject({ ok: false });
    expect(validateDecisionInput({ idempotencyKey: 'k', title: 't', summary: 's', kind: 'choose', blocking: true, options: [{ id: 'a', label: 'A' }, { id: 'a', label: 'A2' }] }, 1000)).toMatchObject({ ok: false });
    expect(validateDecisionInput({ idempotencyKey: 'k', title: 't', summary: 's', kind: 'approve', blocking: true, defaultAction: { action: 'approve' } }, 1000)).toMatchObject({ ok: false });
    expect(validateDecisionInput({ idempotencyKey: 'k', title: 't', summary: 's', kind: 'approve', blocking: true, expiresAt: 500 }, 1000)).toMatchObject({ ok: false });
  });

  it('rejects key/secret content and invalid resolve/cancel payloads', () => {
    expect(containsSensitiveData({ summary: 'sk-abcdefgh12345678' })).toBe(true);
    expect(containsSensitiveData({ summary: '正常文本' })).toBe(false);
    expect(validateDecisionResolve({ action: 'request_changes' })).toMatchObject({ ok: false });
    expect(validateDecisionResolve({ action: 'request_changes', note: '请补充证据' })).toMatchObject({ ok: true });
    expect(validateDecisionResolve({ action: 'choose' })).toMatchObject({ ok: false });
    expect(validateDecisionCancel({ reason: '' })).toMatchObject({ ok: false });
    expect(validateDecisionCancel({ reason: '撤回' })).toMatchObject({ ok: true });
  });
});
