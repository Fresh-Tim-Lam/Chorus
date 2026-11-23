/** D-139：用户显式“我已重审”HTTP 子路由；append-only overlay，不改 journal。 */
import type { DecisionRouteResult } from '../decision-routes.js';
import { ackEvidenceReview, latestBindingMap, readEvidenceBindings } from '../../decisions/evidence-binding-overlay.js';
import { workspaceIdForRoot } from '../../decisions/evidence-binding-overlay.js';
import { DecisionStore } from '../../decisions/decision-store.js';

export async function handleEvidenceReviewAckRoute(
  context: { repoRoot: string; method: string; now?: () => number; lockTimeoutMs?: number },
  decisionId: string,
  readBody: () => Promise<{ ok: true; value: unknown } | { ok: false; result: DecisionRouteResult }>,
  writeDraining: () => DecisionRouteResult | null,
): Promise<DecisionRouteResult> {
  if (context.method !== 'POST') return { status: 405, body: { error: 'method-not-allowed' } };
  const draining = writeDraining();
  if (draining) return draining;
  const body = await readBody();
  if (!body.ok) return body.result;
  return handleEvidenceReviewAck({ repoRoot: context.repoRoot, decisionId, body: body.value, now: context.now, lockTimeoutMs: context.lockTimeoutMs });
}

interface ReviewAckBody {
  actor?: unknown;
  evidenceIndices?: unknown;
  reviewedRefHashes?: unknown;
  reason?: unknown;
}

export function handleEvidenceReviewAck({
  repoRoot,
  decisionId,
  body,
  now,
  lockTimeoutMs,
}: {
  repoRoot: string;
  decisionId: string;
  body: unknown;
  now?: () => number;
  lockTimeoutMs?: number;
}): DecisionRouteResult {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { status: 400, body: { error: 'invalid-body' } };
  const input = body as ReviewAckBody;
  if (input.actor !== 'user') return { status: 403, body: { error: 'user-only', detail: 'only the user can acknowledge evidence review' } };
  const evidenceIndices = Array.isArray(input.evidenceIndices) ? input.evidenceIndices.filter((value): value is number => Number.isInteger(value) && value >= 0) : [];
  const reviewedRefHashes = Array.isArray(input.reviewedRefHashes) ? input.reviewedRefHashes.filter((value): value is string => typeof value === 'string' && value !== '') : [];
  if (evidenceIndices.length === 0 || reviewedRefHashes.length === 0) return { status: 400, body: { error: 'invalid-ack', detail: 'evidenceIndices and reviewedRefHashes are required' } };
  const store = new DecisionStore({ rootDir: repoRoot, now, lockTimeoutMs });
  const decision = store.get(decisionId);
  if (!decision) return { status: 404, body: { error: 'not-found' } };
  if (decision.evidenceReviewState !== 're-review') return { status: 409, body: { error: 'not-review-required' } };
  const allowed = new Set((decision.evidenceReview?.affected ?? []).filter((item) => evidenceIndices.includes(item.index)).map((item) => item.index));
  if (allowed.size === 0) return { status: 400, body: { error: 'invalid-ack', detail: 'no matching affected evidence' } };
  const bindings = latestBindingMap(readEvidenceBindings(repoRoot).records).values();
  const workspaceId = workspaceIdForRoot(repoRoot);
  const validHashes = new Set<string>();
  for (const binding of bindings) {
    if (binding.workspaceId === workspaceId && binding.decisionId === decisionId && allowed.has(binding.evidenceIndex)) validHashes.add(binding.nextRefHash);
  }
  const acceptedHashes = reviewedRefHashes.filter((hash) => validHashes.has(hash));
  if (acceptedHashes.length === 0) return { status: 400, body: { error: 'invalid-ack', detail: 'reviewedRefHashes do not match latest evidence bindings' } };
  const result = ackEvidenceReview(repoRoot, {
    workspaceId,
    decisionId,
    evidenceIndices: [...allowed],
    reviewedRefHashes: acceptedHashes,
    ...(typeof input.reason === 'string' ? { reason: input.reason } : {}),
    now,
    lockTimeoutMs,
  });
  return { status: 200, body: { ...result, decision: store.get(decisionId) } };
}
