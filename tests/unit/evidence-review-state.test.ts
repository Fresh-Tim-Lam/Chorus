import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { DecisionStore } from '../../src/daemon/decisions/decision-store.js';
import { rebindEvidenceRefsForFile, onEvidenceReviewRequired } from '../../src/daemon/decisions/evidence-rebind.js';
import { handleEvidenceReviewAck } from '../../src/daemon/http/decisions/evidence-review-route.js';
import { evidenceBindingsFile, latestBindingMap, readEvidenceBindings } from '../../src/daemon/decisions/evidence-binding-overlay.js';
import type { DecisionInput } from '../../src/contracts/decision/validation.js';

const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });
const sha = (text: string) => createHash('sha256').update(text).digest('hex');
const tempRoot = () => {
  const root = mkdtempSync(path.join(tmpdir(), 'd139-review-'));
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  writeFileSync(path.join(root, '.chorus/workspace.json'), JSON.stringify({ id: 'chorus', name: 'Chorus' }));
  roots.push(root);
  return root;
};
const journal = (root: string) => readFileSync(path.join(root, '.chorus/decisions.jsonl'), 'utf8');

function decisionInput(id: string, content: string, withBinding = true): DecisionInput {
  const excerpt = 'metrics kind 说明';
  const ref: Record<string, unknown> = { label: `${id} 证据`, path: 'docs/a.md', excerpt };
  if (withBinding) {
    ref.binding = { path: 'docs/a.md', location: { startLine: 3 }, fileSha256: sha(content), excerptHash: sha(excerpt) };
  }
  return {
    idempotencyKey: `d139-${id}`,
    title: `决策 ${id}`,
    summary: 's',
    kind: 'confirm',
    blocking: false,
    evidence: [ref as DecisionInput['evidence'] extends Array<infer T> ? T : never],
  };
}

describe('D-139 证据变化进入重审', () => {
  it('两个决策引用同一文件，插入行后都 re-review，ack 只清一个', () => {
    const root = tempRoot();
    const original = ['# A', '', 'metrics kind 说明', '', 'tail'].join('\n');
    const updated = ['# A', '', '插入行', 'metrics kind 说明', '', 'tail'].join('\n');
    const store = new DecisionStore({ rootDir: root });
    const aCreated = store.create(decisionInput('D-A', original));
    const bCreated = store.create(decisionInput('D-B', original));
    const aId = (aCreated as { decision?: { id: string } }).decision?.id ?? 'D-0001';
    const bId = (bCreated as { decision?: { id: string } }).decision?.id ?? 'D-0002';
    const before = journal(root);
    let eventPayload: unknown = null;
    const off = onEvidenceReviewRequired((payload) => { eventPayload = payload; });
    const summary = rebindEvidenceRefsForFile({ rootDir: root, path: 'docs/a.md', newContent: updated, source: 'test' });
    off();
    expect(summary.rebound).toEqual([aId, bId]);
    expect(summary.reviewRequired).toBe(true);
    expect(summary.consumerIds).toEqual([aId, bId]);
    expect(eventPayload).toMatchObject({ path: 'docs/a.md', reviewRequired: true, consumerIds: [aId, bId] });

    const after = store.read().decisions;
    expect(after.find((d) => d.id === aId)?.evidenceReviewState).toBe('re-review');
    expect(after.find((d) => d.id === bId)?.evidenceReviewState).toBe('re-review');
    expect(journal(root)).toBe(before);

    const a = after.find((d) => d.id === aId)!;
    const refHash = a.evidenceReview?.affected[0]?.refHash ?? '';
    const ack = handleEvidenceReviewAck({
      repoRoot: root,
      decisionId: aId,
      body: { actor: 'user', evidenceIndices: [0], reviewedRefHashes: [refHash], reason: '已核对' },
    });
    expect(ack.status).toBe(200);
    const latest = new DecisionStore({ rootDir: root }).read().decisions;
    expect(latest.find((d) => d.id === aId)?.evidenceReviewState).toBeUndefined();
    expect(latest.find((d) => d.id === bId)?.evidenceReviewState).toBe('re-review');
    expect(journal(root)).toBe(before);
  });

  it('excerpt 唯一命中触发 rebound；多匹配/无匹配触发 stale/unbound；exact 不触发', () => {
    const root = tempRoot();
    const original = ['# A', '', 'unique line', 'dup', 'dup', ''].join('\n');
    const store = new DecisionStore({ rootDir: root });
    const uniqueCreated = store.create(decisionInput('D-UNIQUE', original));
    const uniqueId = (uniqueCreated as { decision?: { id: string } }).decision?.id ?? 'D-0001';
    const staleInput = decisionInput('D-STALE', original);
    const staleEvidence = { ...(staleInput.evidence?.[0] as Record<string, unknown>), excerpt: 'dup' };
    staleInput.evidence = [staleEvidence as never];
    const staleCreated = store.create(staleInput);
    const staleId = (staleCreated as { decision?: { id: string } }).decision?.id ?? 'D-0002';
    const unboundInput = decisionInput('D-UNBOUND', original);
    const unboundEvidence = { ...(unboundInput.evidence?.[0] as Record<string, unknown>), excerpt: 'missing text' };
    unboundInput.evidence = [unboundEvidence as never];
    const unboundCreated = store.create(unboundInput);
    const unboundId = (unboundCreated as { decision?: { id: string } }).decision?.id ?? 'D-0003';

    const same = rebindEvidenceRefsForFile({ rootDir: root, path: 'docs/a.md', newContent: original, source: 'test' });
    expect(same.reviewRequired).toBe(false);

    const changed = ['# A', '', 'inserted', 'unique line', 'dup', 'dup', ''].join('\n');
    const summary = rebindEvidenceRefsForFile({ rootDir: root, path: 'docs/a.md', newContent: changed, source: 'test' });
    expect(summary.stale).toContain(staleId);
    expect(summary.unbound).toContain(unboundId);
    const states = new Map(new DecisionStore({ rootDir: root }).read().decisions.map((d) => [d.id, d.evidenceReviewState]));
    expect(states.get(uniqueId)).toBe('re-review');
    expect(states.get(staleId)).toBe('re-review');
    expect(states.get(unboundId)).toBe('re-review');
    expect(existsSync(evidenceBindingsFile(root))).toBe(true);
    expect(readEvidenceBindings(root).records.length).toBeGreaterThan(0);
    expect(latestBindingMap(readEvidenceBindings(root).records).size).toBeGreaterThan(0);
  });

  it('legacy 证据不触发重审；非法 ack 不写 overlay', () => {
    const root = tempRoot();
    const content = ['# A', '', 'metrics kind 说明', ''].join('\n');
    const store = new DecisionStore({ rootDir: root });
    const created = store.create(decisionInput('D-LEGACY', content, false));
    const legacyId = (created as { decision?: { id: string } }).decision?.id ?? 'D-0001';
    rebindEvidenceRefsForFile({ rootDir: root, path: 'docs/a.md', newContent: `${content}\nmore`, source: 'test' });
    expect(new DecisionStore({ rootDir: root }).read().decisions[0]?.evidenceReviewState).toBeUndefined();
    const bad = handleEvidenceReviewAck({ repoRoot: root, decisionId: legacyId, body: { actor: 'user', evidenceIndices: [0], reviewedRefHashes: ['nope'] } });
    expect(bad.status).toBe(409);
  });
});

function existsSync(file: string): boolean {
  try { readFileSync(file); return true; } catch { return false; }
}
