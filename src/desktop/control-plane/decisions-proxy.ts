/** decisions 控制面写入代理：把 resolve/update 转发给所属 daemon（不写 JSONL、不伪造成功）。 */
import type { DecisionRecord } from '../../contracts/decision/validation.js';

export interface DecisionProxyTarget {
  ok: true;
  url: string;
  workspaceId: string;
}

export interface DecisionProxyFailure {
  ok: false;
  code: string;
  status: number;
  detail: string;
  decision?: DecisionRecord;
}

export function decisionFailure(code: string, status: number, detail: string, decision?: DecisionRecord): DecisionProxyFailure {
  return { ok: false, code, status, detail, ...(decision === undefined ? {} : { decision }) };
}

export interface DecisionProxyOptions {
  fetchImpl?: typeof fetch;
}

function stripRouting(payload: Record<string, unknown>): Record<string, unknown> {
  const { workspaceId: _workspaceId, decisionId: _decisionId, ...rest } = payload;
  return rest;
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try { return (await response.json()) as Record<string, unknown>; } catch { return {}; }
}

/** POST/PATCH 到 daemon；HTTP 非 2xx 原样透传 status/code/最新 decision。 */
export async function proxyDecisionWrite(options: DecisionProxyOptions, url: string, workspaceId: string, decisionId: string, method: 'POST' | 'PATCH', payload: Record<string, unknown>, failureCode: string, suffixOverride?: string): Promise<{ ok: true; workspaceId: string; decision: DecisionRecord } | DecisionProxyFailure> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const suffix = suffixOverride ?? (method === 'POST' ? '/resolve' : '');
  let response: Response;
  try {
    response = await fetchImpl(`${url}/api/decisions/${encodeURIComponent(decisionId)}${suffix}`, {
      method,
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ ...stripRouting(payload), actor: 'user' }),
    });
  } catch (error) {
    return decisionFailure('workspace-offline', 503, `workspace daemon unavailable: ${error instanceof Error ? error.message : String(error)}`);
  }
  const body = await readJson(response);
  if (!response.ok) {
    return decisionFailure(typeof body.error === 'string' ? body.error : failureCode, response.status, typeof body.detail === 'string' ? body.detail : `HTTP ${response.status}`, body.decision as DecisionRecord | undefined);
  }
  const decision = body.decision as DecisionRecord | undefined;
  if (!decision || decision.id !== decisionId) return decisionFailure('invalid-response', 502, 'daemon response is missing decision');
  return { ok: true, workspaceId, decision };
}
