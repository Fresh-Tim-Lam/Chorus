/** D-139：证据重审确认控制面路由；只走当前 workspace 在线 daemon，不写本地 JSONL。 */
import { parseReviewAckRequest, type ReviewAckRequest } from './decisions-requests.js';
import { decisionFailure, proxyDecisionWrite, type DecisionProxyFailure } from './decisions-proxy.js';

export type { ReviewAckRequest } from './decisions-requests.js';

export type ReviewAckResult =
  | { ok: true; workspaceId: string; decisionId: string; evidenceIndices: number[]; at: number; records: number }
  | DecisionProxyFailure;

export interface ReviewAckTargetResolver {
  resolveWorkspace(workspaceId: string, decisionId: string): Promise<{ ok: true; url: string; workspaceId: string } | { ok: false; failure: DecisionProxyFailure }>;
}

export async function ackEvidenceReview(
  options: { fetchImpl?: typeof fetch },
  resolver: ReviewAckTargetResolver,
  activeWorkspaceId: string,
  request: unknown,
): Promise<ReviewAckResult> {
  const parsed = parseReviewAckRequest(request);
  if (!parsed.ok) return { ok: false, code: 'invalid-request', status: 400, detail: parsed.detail };
  const value = parsed.value;
  if (value.workspaceId !== activeWorkspaceId) return decisionFailure('cross-workspace-readonly', 403, '跨工作区只读，请在所属工作区重审');
  const target = await resolver.resolveWorkspace(value.workspaceId, value.decisionId);
  if (!target.ok) return target.failure;
  const { workspaceId: _workspaceId, decisionId, ...payload } = value;
  return proxyDecisionWrite(options, target.url, target.workspaceId, decisionId, 'POST', payload, 'review-ack-failed', '/evidence-review/ack') as unknown as ReviewAckResult;
}
