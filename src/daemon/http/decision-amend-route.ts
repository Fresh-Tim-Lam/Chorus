/**
 * task-256：POST /api/decisions/:id/amend（resolved+未 landed 拍板更正）。
 *
 * 不复用 PATCH：actor 必须 user（403），draining 503，confirm 缺失 400，
 * landed/冲突/非 resolved 409；成功才 append metrics decision.amended，
 * 投递失败可诊断且不伪造「已通知团队」。
 */
import type { IncomingMessage } from 'node:http';
import { readJsonBody } from './api-http.js';
import { validateDecisionAmend } from '../../contracts/decision/amend-validation.js';
import type { DecisionRecord } from '../../contracts/decision/validation.js';
import type { DecisionStore } from '../decisions/decision-store.js';
import { buildDecisionAmendedMetric, type DecisionAmendEvent } from '../decisions/decision-amend.js';

export interface AmendRouteResult {
  status: number;
  body: unknown;
}

export interface AmendRouteContext {
  store: Pick<DecisionStore, 'get' | 'amend'>;
  request: IncomingMessage;
  draining: boolean;
  drainReason?: string | null;
  decisionId: string;
  workspaceId?: string;
  emitMetric?: (event: DecisionAmendEvent) => void;
  now?: () => number;
}

function error(status: number, code: string, detail?: string): AmendRouteResult {
  return { status, body: detail === undefined ? { error: code } : { error: code, detail } };
}

function mutationStatus(code: string): number {
  if (code === 'not-found') return 404;
  if (code === 'not-resolved' || code === 'already-landed' || code === 'execution-started' || code === 'revision-conflict') return 409;
  return 400;
}

/** 执行一次 amend 路由；返回 null 表示不是 POST amend 请求。 */
export async function handleDecisionAmend(method: string, context: AmendRouteContext): Promise<AmendRouteResult | null> {
  if (method !== 'POST') return null;
  if (context.draining) return error(503, 'daemon-draining', context.drainReason ?? 'daemon is shutting down');
  let raw: unknown;
  try {
    raw = await readJsonBody(context.request);
  } catch (bodyError) {
    return error(400, 'invalid-body', bodyError instanceof Error ? bodyError.message : 'invalid-body');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return error(400, 'invalid-body', 'body must be a JSON object');
  if ((raw as Record<string, unknown>).actor !== 'user') return error(403, 'user-only', 'only the user can amend a resolved decision');
  const validated = validateDecisionAmend(raw);
  if (!validated.ok) return error(400, validated.code, validated.detail);
  const previous: DecisionRecord | undefined = context.store.get(context.decisionId);
  const result = context.store.amend(context.decisionId, validated.value);
  if (!result.ok) {
    return {
      status: mutationStatus(result.code),
      body: { error: result.code, detail: result.detail, ...(result.decision === undefined ? {} : { decision: result.decision }) },
    };
  }
  const ts = context.now?.() ?? Date.now();
  const metric = buildDecisionAmendedMetric(previous ?? result.decision, result.decision, ts, context.workspaceId);
  let eventDeliveryFailed = false;
  if (context.emitMetric) {
    try {
      context.emitMetric(metric);
    } catch (deliveryError) {
      eventDeliveryFailed = true;
      try {
        context.emitMetric({ ts, kind: 'amendment.event-delivery-failed', decisionId: context.decisionId, revision: result.decision.revision, detail: deliveryError instanceof Error ? deliveryError.message : 'metric append failed' });
      } catch { /* 诊断事件失败也不覆盖主写入结果 */ }
    }
  }
  return { status: 200, body: { decision: result.decision, eventDeliveryFailed } };
}
