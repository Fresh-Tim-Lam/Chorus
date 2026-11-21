import { describe, expect, it } from 'vitest';
import {
  PROTOCOL_SUMMARY_SCHEMA,
  type ProtocolSummaryArtifact,
  type ProtocolSummaryRef,
} from '../../src/contracts/pre-read/protocol.js';
import {
  evaluateSummaryFreshness,
  validateProtocolSummaryArtifact,
  validateProtocolSummaryRef,
} from '../../src/contracts/pre-read/validation.js';

const HASH_A = 'a'.repeat(64);
const HASH_B = 'b'.repeat(64);

function ref(overrides: Partial<ProtocolSummaryRef> = {}): ProtocolSummaryRef {
  return {
    protocol_id: 'pre-read-options',
    protocol_hash: HASH_A,
    summary_ref: '.chorus/agents/pre-read/summaries/pre-read-options/1.json',
    summary_version: 1,
    summary_hash: HASH_B,
    summary_status: 'approved',
    clause_refs: ['docs/architecture/agent/pre-read-options.md#L10-L20'],
    approved_by: 'owner',
    approved_at: 1_700_000_000_000,
    ...overrides,
  };
}

function artifact(overrides: Partial<ProtocolSummaryArtifact> = {}): ProtocolSummaryArtifact {
  return {
    ...ref(),
    schema: PROTOCOL_SUMMARY_SCHEMA,
    summary_text: '关键条款：fail closed；不默认回退全文。',
    submitted_by: 'owner',
    created_at: 1_700_000_000_000,
    updated_at: 1_700_000_000_000,
    ...overrides,
  };
}

describe('Pre-Read ProtocolSummaryRef schema/validation', () => {
  it('accepts approved ref and artifact; normalizes hashes lowercase', () => {
    const parsed = validateProtocolSummaryRef(ref({ protocol_hash: HASH_A.toUpperCase() }));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.value.protocol_hash).toBe(HASH_A);
    const parsedArtifact = validateProtocolSummaryArtifact(artifact());
    expect(parsedArtifact.ok).toBe(true);
  });

  it('rejects bad hash/version/status/path/clause_refs and approved without approval', () => {
    expect(validateProtocolSummaryRef(ref({ protocol_hash: 'short' })).ok).toBe(false);
    expect(validateProtocolSummaryRef(ref({ summary_hash: 'zz' })).ok).toBe(false);
    expect(validateProtocolSummaryRef(ref({ summary_version: 0 })).ok).toBe(false);
    expect(validateProtocolSummaryRef(ref({ summary_version: 1.5 })).ok).toBe(false);
    expect(validateProtocolSummaryRef(ref({ summary_status: 'pending' as never })).ok).toBe(false);
    expect(validateProtocolSummaryRef(ref({ summary_ref: '../secret.json' })).ok).toBe(false);
    expect(validateProtocolSummaryRef(ref({ summary_ref: '/abs.json' })).ok).toBe(false);
    expect(validateProtocolSummaryRef(ref({ clause_refs: [] })).ok).toBe(false);
    expect(validateProtocolSummaryRef(ref({ approved_by: undefined })).ok).toBe(false);
    expect(validateProtocolSummaryRef(ref({ approved_at: undefined })).ok).toBe(false);
  });

  it('draft may omit approval; deprecated keeps historical approval; sensitive content rejected', () => {
    expect(validateProtocolSummaryRef(ref({ summary_status: 'draft', approved_by: undefined, approved_at: undefined })).ok).toBe(true);
    expect(validateProtocolSummaryRef(ref({ summary_status: 'deprecated' })).ok).toBe(true);
    const sensitive = validateProtocolSummaryArtifact(artifact({ summary_text: 'api_key=sk-1234567890abcdef' }));
    expect(sensitive.ok).toBe(false);
    expect(validateProtocolSummaryArtifact(artifact({ schema: 'wrong' as never })).ok).toBe(false);
    expect(validateProtocolSummaryArtifact(artifact({ summary_text: '' })).ok).toBe(false);
    expect(validateProtocolSummaryArtifact(artifact({ updated_at: 1 })).ok).toBe(false);
  });
});

describe('Pre-Read stale fail-closed branches', () => {
  const context = {
    current_protocol_hash: HASH_A,
    artifact: { summary_hash: HASH_B, summary_status: 'approved' as const, summary_version: 1 },
    latest_approved_version: 1,
  };

  it('fresh only when protocol/summary/status/version/config all match', () => {
    expect(evaluateSummaryFreshness(ref(), context)).toEqual({ fresh: true });
  });

  it('protocol hash mismatch', () => {
    expect(evaluateSummaryFreshness(ref(), { ...context, current_protocol_hash: HASH_B })).toMatchObject({ fresh: false, reason: 'protocol-hash-mismatch' });
  });

  it('summary hash mismatch', () => {
    expect(evaluateSummaryFreshness(ref(), { current_protocol_hash: HASH_A, artifact: { summary_hash: HASH_A, summary_status: 'approved', summary_version: 1 } })).toMatchObject({ fresh: false, reason: 'summary-hash-mismatch' });
  });

  it('not approved / draft / deprecated', () => {
    expect(evaluateSummaryFreshness(ref({ summary_status: 'draft', approved_by: undefined, approved_at: undefined }), context)).toMatchObject({ fresh: false, reason: 'status-not-approved' });
    expect(evaluateSummaryFreshness(ref(), { ...context, artifact: { ...context.artifact, summary_status: 'deprecated' } })).toMatchObject({ fresh: false, reason: 'status-not-approved' });
  });

  it('artifact version mismatch fails closed', () => {
    expect(evaluateSummaryFreshness(ref(), { ...context, artifact: { ...context.artifact, summary_version: 2 } })).toMatchObject({ fresh: false, reason: 'summary-version-mismatch' });
  });

  it('superseded by newer approved version', () => {
    expect(evaluateSummaryFreshness(ref(), { ...context, latest_approved_version: 2 })).toMatchObject({ fresh: false, reason: 'superseded' });
  });

  it('configured protocol/version/hash mismatch', () => {
    expect(evaluateSummaryFreshness(ref(), { ...context, configured: { protocol_hash: HASH_B } })).toMatchObject({ fresh: false, reason: 'configured-protocol-hash-mismatch' });
    expect(evaluateSummaryFreshness(ref(), { ...context, configured: { summary_version: 2 } })).toMatchObject({ fresh: false, reason: 'configured-summary-version-mismatch' });
    expect(evaluateSummaryFreshness(ref(), { ...context, configured: { summary_hash: HASH_A } })).toMatchObject({ fresh: false, reason: 'configured-summary-hash-mismatch' });
  });

  it('missing artifact / invalid ref fail closed', () => {
    expect(evaluateSummaryFreshness(ref(), { ...context, artifact: undefined })).toMatchObject({ fresh: false, reason: 'missing-artifact' });
    expect(evaluateSummaryFreshness({}, context)).toMatchObject({ fresh: false, reason: 'invalid-ref' });
  });
});
