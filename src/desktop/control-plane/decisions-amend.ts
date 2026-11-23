/**
 * task-256：拍板更正控制面路由（纯转发，不写 JSONL）。
 *
 * - 只允许当前 workspace 在线时更正；跨工作区严格只读（D-125 RA3）；
 * - 离线/不可达 → workspace-offline 503，不伪造成功；
 * - daemon 的 400/403/404/409 原样透传，供 renderer 显示可见原因。
 */
import type { DecisionAmendInput } from '../../contracts/decision/amendment.js';
import type { DecisionRecord } from '../../contracts/decision/validation.js';
import { parseAmendRequest } from './decisions-requests.js';
import { decisionFailure, proxyDecisionWrite, type DecisionProxyFailure } from './decisions-proxy.js';

export interface AmendRequest extends DecisionAmendInput {
  workspaceId: string;
  decisionId: string;
}

export type AmendResult =
  | { ok: true; workspaceId: string; decision: DecisionRecord; eventDeliveryFailed?: boolean }
  | DecisionProxyFailure;

export interface AmendWorkspaceTarget {
  ok: true;
  url: string;
  workspaceId: string;
}

export interface AmendTargetResolver {
  resolveWorkspace(workspaceId: string, decisionId: string): Promise<{ ok: true; url: string; workspaceId: string } | { ok: false; failure: DecisionProxyFailure }>;
}

export interface AmendProxyOptions {
  fetchImpl?: typeof fetch;
}

/** 由聚合器注入 target resolver；当前 workspace 校验在这里而非 renderer。 */
export async function amendDecision(options: AmendProxyOptions, resolver: AmendTargetResolver, activeWorkspaceId: string, request: unknown): Promise<AmendResult> {
  const parsed = parseAmendRequest(request);
  if (!parsed.ok) return { ok: false, code: 'invalid-request', status: 400, detail: parsed.detail };
  const value = parsed.value;
  if (value.workspaceId !== activeWorkspaceId) {
    return decisionFailure('cross-workspace-readonly', 403, '跨工作区只读，请在所属工作区更正');
  }
  const target = await resolver.resolveWorkspace(value.workspaceId, value.decisionId);
  if (!target.ok) return target.failure;
  const { workspaceId: _workspaceId, decisionId, ...payload } = value;
  return proxyDecisionWrite(options, target.url, target.workspaceId, decisionId, 'POST', payload, 'amend-failed', '/amend');
}
