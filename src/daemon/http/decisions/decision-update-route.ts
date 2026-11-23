/** PATCH /api/decisions/:id：用户修正 pending 内容（agent 403、draining 503、冲突 409、过期 410）。 */
import type { IncomingMessage } from 'node:http';
import { readJsonBody } from '../api-http.js';
import { validateDecisionUpdate } from '../../../contracts/decision/validation.js';
import type { DecisionMutation } from '../../decisions/decision-store.js';
import type { DecisionStore } from '../../decisions/decision-store.js';

export interface DecisionRouteResult {
  status: number;
  body: unknown;
}

export interface UpdateRouteContext {
  store: DecisionStore;
  request: IncomingMessage;
  draining: boolean;
  drainReason?: string | null;
  decisionId: string;
}

function error(status: number, code: string, detail?: string): DecisionRouteResult {
  return { status, body: detail === undefined ? { error: code } : { error: code, detail } };
}

/** 执行一次 update 路由；返回 null 表示不是 PATCH 请求。 */
export async function handleDecisionUpdate(method: string, context: UpdateRouteContext): Promise<DecisionRouteResult | null> {
  if (method !== 'PATCH') return null;
  if (context.draining) return error(503, 'daemon-draining', context.drainReason ?? 'daemon is shutting down');
  let raw: unknown;
  try {
    raw = await readJsonBody(context.request);
  } catch (bodyError) {
    return error(400, 'invalid-body', bodyError instanceof Error ? bodyError.message : 'invalid-body');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return error(400, 'invalid-body', 'body must be a JSON object');
  const actor = (raw as Record<string, unknown>).actor;
  if (actor !== 'user') return error(403, 'user-only', 'only the user can edit a pending decision; agents must create a new decision');
  const validated = validateDecisionUpdate(raw);
  if (!validated.ok) return error(400, 'invalid-update', validated.detail);
  const result: DecisionMutation = context.store.update(context.decisionId, validated.value);
  if (result.ok) return { status: 200, body: { decision: result.decision } };
  const status = result.code === 'not-found' ? 404 : result.code === 'expired' ? 410 : result.code === 'not-pending' || result.code === 'revision-conflict' ? 409 : 400;
  return { status, body: { error: result.code, detail: result.detail, ...(result.decision === undefined ? {} : { decision: result.decision }) } };
}
