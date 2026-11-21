import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  PreReadSummaryStore,
  sha256Bytes,
  summaryRefFor,
  type SummariesOperation,
} from '../../src/daemon/pre-read/summary-store.js';
import type { ProtocolSummaryArtifact } from '../../src/contracts/pre-read/protocol.js';

const HASH_A = 'a'.repeat(64);
const HASH_B = 'b'.repeat(64);
const TEXT = '关键条款：摘要缺失/未批/对不上原文时必须 fail closed。';
const roots: string[] = [];

function setup(): { root: string; store: PreReadSummaryStore } {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-pre-read-'));
  roots.push(root);
  return { root, store: new PreReadSummaryStore({ rootDir: root, now: () => 1_700_000_000_000 }) };
}
function submit(store: PreReadSummaryStore, overrides: { protocolHash?: string; summaryText?: string; clauseRefs?: string[]; by?: string } = {}): SummariesOperation<ProtocolSummaryArtifact> {
  return store.submit({
    protocolId: 'pre-read-options',
    protocolHash: overrides.protocolHash ?? HASH_A,
    summaryText: overrides.summaryText ?? TEXT,
    clauseRefs: overrides.clauseRefs ?? ['docs/architecture/agent/pre-read-options.md#L10-L20'],
    by: overrides.by ?? 'owner',
  });
}
function approved(store: PreReadSummaryStore): ProtocolSummaryArtifact {
  const created = submit(store);
  if (!created.ok) throw new Error(created.detail);
  const result = store.approve('pre-read-options', 1, 'owner');
  if (!result.ok) throw new Error(result.detail);
  return result.value;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('Pre-Read append-only summary store', () => {
  it('submit writes <protocol>/<version>.json with computed hash/ref and draft status', () => {
    const { root, store } = setup();
    const result = submit(store);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.summary_version).toBe(1);
    expect(result.value.summary_status).toBe('draft');
    expect(result.value.summary_hash).toBe(sha256Bytes(TEXT));
    expect(result.value.summary_ref).toBe(summaryRefFor('pre-read-options', 1));
    const file = path.join(root, ...summaryRefFor('pre-read-options', 1).split('/'));
    const onDisk = JSON.parse(readFileSync(file, 'utf8')) as ProtocolSummaryArtifact;
    expect(onDisk.summary_hash).toBe(sha256Bytes(onDisk.summary_text));
    expect(onDisk.submitted_by).toBe('owner');
  });

  it('new version is a new file; old version text/hash/status unchanged; same text gets new version', () => {
    const { store } = setup();
    const first = submit(store);
    const second = submit(store);
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(second.value.summary_version).toBe(2);
    const reread = store.readVersion('pre-read-options', 1);
    expect(reread.ok).toBe(true);
    if (reread.ok) expect(reread.value).toMatchObject({ summary_text: first.value.summary_text, summary_hash: first.value.summary_hash, summary_status: 'draft' });
  });

  it('approve is owner-only and only draft -> approved; same-version summary bytes stay immutable', () => {
    const { store } = setup();
    const created = submit(store);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(store.approve('pre-read-options', 1, 'consumer-agent')).toMatchObject({ ok: false, code: 'owner-only' });
    expect(store.readVersion('pre-read-options', 1)).toMatchObject({ ok: true, value: { summary_status: 'draft' } });
    const approvedResult = store.approve('pre-read-options', 1, 'owner', 'checked against §§1–3');
    expect(approvedResult.ok).toBe(true);
    if (!approvedResult.ok) return;
    expect(approvedResult.value.summary_text).toBe(created.value.summary_text);
    expect(approvedResult.value.summary_hash).toBe(created.value.summary_hash);
    expect(approvedResult.value.approved_by).toBe('owner');
    expect(approvedResult.value.approval_note).toBe('checked against §§1–3');
    expect(store.approve('pre-read-options', 1, 'owner')).toMatchObject({ ok: false, code: 'already-approved' });
    expect(store.currentApproved('pre-read-options')).toMatchObject({ ok: true, value: { summary_version: 1, summary_status: 'approved' } });
  });

  it('new approved version supersedes prior version; older remains historical; deprecate removes current approved', () => {
    const { store } = setup();
    approved(store);
    const second = submit(store);
    if (!second.ok) return;
    expect(store.approve('pre-read-options', 2, 'owner').ok).toBe(true);
    expect(store.currentApproved('pre-read-options')).toMatchObject({ ok: true, value: { summary_version: 2 } });
    expect(store.deprecate('pre-read-options', 2, 'consumer')).toMatchObject({ ok: false, code: 'owner-only' });
    expect(store.deprecate('pre-read-options', 2, 'owner').ok).toBe(true);
    expect(store.currentApproved('pre-read-options')).toMatchObject({ ok: true, value: { summary_version: 1 } });
    expect(store.currentApproved('missing-protocol')).toMatchObject({ ok: false, code: 'no-approved' });
  });

  it('corrupt JSON / tampered hash / wrong ref fail closed and block writes', () => {
    const { root, store } = setup();
    const created = submit(store);
    if (!created.ok) return;
    const file = path.join(root, ...created.value.summary_ref.split('/'));
    writeFileSync(file, '{broken json');
    expect(store.readVersion('pre-read-options', 1)).toMatchObject({ ok: false, code: 'corrupt' });
    expect(store.listVersions('pre-read-options').corrupt).toEqual(['1.json']);
    expect(store.currentApproved('pre-read-options')).toMatchObject({ ok: false, code: 'corrupt' });
    expect(submit(store)).toMatchObject({ ok: false, code: 'corrupt' });
    writeFileSync(file, JSON.stringify({ ...created.value, summary_hash: HASH_B }));
    expect(store.readVersion('pre-read-options', 1)).toMatchObject({ ok: false, code: 'corrupt' });
  });

  it('rejects invalid protocol hash, unsafe clause refs and sensitive summary text', () => {
    const { store } = setup();
    expect(submit(store, { protocolHash: 'not-a-hash' })).toMatchObject({ ok: false, code: 'corrupt' });
    expect(submit(store, { clauseRefs: [] })).toMatchObject({ ok: false, code: 'corrupt' });
    expect(submit(store, { summaryText: 'DEEPSEEK_API_KEY=sk-1234567890abcdef' })).toMatchObject({ ok: false, code: 'corrupt' });
    expect(store.listVersions('pre-read-options').versions).toEqual([]);
  });

  it('two store instances serialize and never overwrite same version', () => {
    const { root, store } = setup();
    const other = new PreReadSummaryStore({ rootDir: root, now: () => 1_700_000_000_001 });
    const first = submit(store);
    const second = submit(other);
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect([first.value.summary_version, second.value.summary_version]).toEqual([1, 2]);
    expect(store.listVersions('pre-read-options').versions.map((item) => item.summary_version)).toEqual([1, 2]);
  });

  it('rejects unsafe protocol ids and overlong approval notes without path traversal', () => {
    const { store } = setup();
    expect(() => store.summaryPath('../escape', 1)).toThrow();
    expect(store.listVersions('../escape')).toMatchObject({ versions: [], corrupt: ['invalid protocol_id'] });
    expect(store.submit({ protocolId: '../escape', protocolHash: HASH_A, summaryText: TEXT, clauseRefs: ['§1'], by: 'owner' })).toMatchObject({ ok: false, code: 'corrupt' });
    approved(store);
    expect(store.approve('pre-read-options', 1, 'owner', 'x'.repeat(201))).toMatchObject({ ok: false, code: 'invalid-note' });
  });

  it('checkFreshness bridges artifact/current protocol/current approved/config fail-closed', () => {
    const { store } = setup();
    const artifact = approved(store);
    expect(store.checkFreshness('pre-read-options', artifact, { current_protocol_hash: HASH_A })).toEqual({ fresh: true });
    expect(store.checkFreshness('pre-read-options', artifact, { current_protocol_hash: HASH_B })).toMatchObject({ fresh: false, reason: 'protocol-hash-mismatch' });
    expect(store.checkFreshness('pre-read-options', { ...artifact, summary_hash: HASH_B }, { current_protocol_hash: HASH_A })).toMatchObject({ fresh: false, reason: 'summary-hash-mismatch' });
    expect(store.checkFreshness('pre-read-options', { ...artifact, summary_version: 9 }, { current_protocol_hash: HASH_A })).toMatchObject({ fresh: false, reason: 'missing-artifact' });
    expect(store.checkFreshness('pre-read-options', artifact, { current_protocol_hash: HASH_A, configured: { summary_hash: HASH_B } })).toMatchObject({ fresh: false, reason: 'configured-summary-hash-mismatch' });
    expect(store.checkFreshness('pre-read-options', { ...artifact, summary_status: 'draft' }, { current_protocol_hash: HASH_A })).toMatchObject({ fresh: false, reason: 'status-not-approved' });
  });
});
