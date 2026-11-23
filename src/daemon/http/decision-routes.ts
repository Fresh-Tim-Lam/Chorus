/** 决策 HTTP 路由（S3-3d）：POST/GET decisions、GET/PATCH :id、resolve/cancel/wait；写操作 actor=user，draining 503。 */
import type { IncomingMessage } from 'node:http';
import { readJsonBody } from './api-http.js';
import {
  DECISION_STATUSES,
  validateDecisionCancel,
  validateDecisionInput,
  validateDecisionResolve,
  validateDecisionUpdate,
  type DecisionStatus,
} from '../../contracts/decision/validation.js';
import { DecisionStore } from '../decisions/decision-store.js';
import { isTestDecision } from '../../contracts/decision/category-runtime.js';
import { handleDecisionUpdate } from './decisions/decision-update-route.js';
import { dispatchDecisionAmend } from './decisions/decision-amend-dispatch.js';
import { handleEvidenceReviewAckRoute } from './decisions/evidence-review-route.js';
export interface DecisionRouteResult {
  status: number;
  body: unknown;
}
export interface DecisionRouteOptions {
  pathname: string;
  method: string;
  url: URL;
  request: IncomingMessage;
  repoRoot: string;
  now?: () => number;
  lockTimeoutMs?: number;
  draining: boolean;
  drainReason?: string | null;
}

const WAIT_DEFAULT_MS = 10_000;
const WAIT_MAX_MS = 30_000;
const WAIT_POLL_MS = 100;

function error(status: number, code: string, detail?: string): DecisionRouteResult {
  return { status, body: detail === undefined ? { error: code } : { error: code, detail } };
}

function isReadMethod(method: string): boolean {
  return method === 'GET' || method === 'HEAD';
}

function parseStatus(value: string | null): DecisionStatus | null | undefined {
  if (value === null) return undefined;
  return (DECISION_STATUSES as readonly string[]).includes(value) ? (value as DecisionStatus) : null;
}

function decodeId(raw: string): string | null {
  try {
    const id = decodeURIComponent(raw);
    return id === '' ? null : id;
  } catch {
    return null;
  }
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDecision(store: DecisionStore, id: string, timeoutMs: number): Promise<{ decision: ReturnType<DecisionStore['get']>; timedOut: boolean; waitedMs: number }> {
  const startedAt = Date.now();
  const deadline = startedAt + timeoutMs;
  let decision = store.get(id);
  while (decision?.status === 'pending' && Date.now() < deadline) {
    await sleep(Math.min(WAIT_POLL_MS, Math.max(1, deadline - Date.now())));
    decision = store.get(id);
  }
  return { decision, timedOut: decision?.status === 'pending', waitedMs: Date.now() - startedAt };
}

export async function handleDecisionRoutes(options: DecisionRouteOptions): Promise<DecisionRouteResult | null> {
  if (options.pathname !== '/api/decisions' && !options.pathname.startsWith('/api/decisions/')) return null;
  const store = new DecisionStore({ rootDir: options.repoRoot, now: options.now, lockTimeoutMs: options.lockTimeoutMs });
  const writeDraining = (): DecisionRouteResult | null => {
    if (!options.draining) return null;
    return error(503, 'daemon-draining', options.drainReason ?? 'daemon is shutting down');
  };
  const readBody = async (): Promise<{ ok: true; value: unknown } | { ok: false; result: DecisionRouteResult }> => {
    try {
      return { ok: true, value: await readJsonBody(options.request) };
    } catch (bodyError) {
      return { ok: false, result: error(400, 'invalid-body', bodyError instanceof Error ? bodyError.message : 'invalid-body') };
    }
  };

  if (options.pathname === '/api/decisions') {
    if (isReadMethod(options.method)) {
      const status = parseStatus(options.url.searchParams.get('status'));
      if (status === null) return error(400, 'invalid-status', `status must be one of ${DECISION_STATUSES.join('/')}`);
      const decisions = store.list(status === undefined ? {} : { status });
      const visible = decisions.filter((decision) => !isTestDecision(decision));
      return { status: 200, body: { decisions, pending: visible.filter((decision) => decision.status === 'pending').length } };
    }
    if (options.method !== 'POST') return error(405, 'method-not-allowed');
    const draining = writeDraining();
    if (draining) return draining;
    const body = await readBody();
    if (!body.ok) return body.result;
    const validated = validateDecisionInput(body.value, options.now ? options.now() : Date.now());
    if (!validated.ok) return error(400, 'invalid-decision', validated.detail);
    const result = store.create(validated.value);
    return { status: result.idempotent ? 200 : 201, body: result };
  }

  const match = /^\/api\/decisions\/([^/]+)(?:\/(resolve|cancel|wait|amend|evidence-review\/ack))?$/.exec(options.pathname);
  if (!match) return error(404, 'not-found');
  const id = decodeId(match[1] ?? '');
  if (id === null) return error(400, 'bad-request');
  const sub = match[2];

  if (sub === 'evidence-review/ack') return handleEvidenceReviewAckRoute(options, id, readBody, writeDraining);
  if (sub === undefined) {
    if (options.method === 'PATCH') {
      const draining = writeDraining();
      if (draining) return draining;
      const body = await readBody();
      if (!body.ok) return body.result;
      const raw = body.value;
      if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return error(400, 'invalid-body', 'body must be a JSON object');
      const actor = (raw as Record<string, unknown>).actor;
      if (actor !== 'user') return error(403, 'user-only', 'only the user can edit a pending decision; agents must create a new decision');
      const validated = validateDecisionUpdate(raw);
      if (!validated.ok) return error(400, 'invalid-update', validated.detail);
      const result = store.update(id, validated.value);
      if (result.ok) return { status: 200, body: { decision: result.decision } };
      const status = result.code === 'not-found' ? 404 : result.code === 'expired' ? 410 : result.code === 'not-pending' || result.code === 'revision-conflict' ? 409 : 400;
      return { status, body: { error: result.code, detail: result.detail, ...(result.decision === undefined ? {} : { decision: result.decision }) } };
    }
    if (!isReadMethod(options.method)) return error(405, 'method-not-allowed');
    const decision = store.get(id);
    return decision ? { status: 200, body: decision } : error(404, 'decision-not-found');
  }

  if (sub === 'amend') return dispatchDecisionAmend(options, id, store);

  if (sub === 'wait') {
    if (!isReadMethod(options.method)) return error(405, 'method-not-allowed');
    const rawTimeout = options.url.searchParams.get('timeoutMs');
    let timeoutMs = WAIT_DEFAULT_MS;
    if (rawTimeout !== null) {
      const parsed = Number(rawTimeout);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > WAIT_MAX_MS) return error(400, 'invalid-timeout', `timeoutMs must be an integer in 0..${WAIT_MAX_MS}`);
      timeoutMs = parsed;
    }
    const waited = await waitForDecision(store, id, timeoutMs);
    if (!waited.decision) return error(404, 'decision-not-found');
    return { status: 200, body: { decision: waited.decision, timedOut: waited.timedOut, waitedMs: waited.waitedMs } };
  }

  if (options.method !== 'POST') return error(405, 'method-not-allowed');
  const draining = writeDraining();
  if (draining) return draining;
  const body = await readBody();
  if (!body.ok) return body.result;

  if (sub === 'resolve') {
    if (typeof body.value !== 'object' || body.value === null || Array.isArray(body.value)) return error(400, 'invalid-body', 'body must be a JSON object');
    const actor = (body.value as Record<string, unknown>).actor;
    if (actor !== 'user') return error(403, 'user-only', 'only the user can resolve a decision; agents must wait');
    const validated = validateDecisionResolve(body.value);
    if (!validated.ok) return error(400, 'invalid-resolution', validated.detail);
    const result = store.resolve(id, validated.value);
    if (result.ok) return { status: 200, body: { decision: result.decision } };
    const status = result.code === 'not-found' ? 404 : result.code === 'expired' ? 410 : result.code === 'not-pending' ? 409 : 400;
    return { status, body: { error: result.code, detail: result.detail, ...(result.decision === undefined ? {} : { decision: result.decision }) } };
  }

  // sub === 'cancel'
  const validated = validateDecisionCancel(body.value);
  if (!validated.ok) return error(400, 'invalid-cancel', validated.detail);
  const result = store.cancel(id, validated.value);
  if (result.ok) return { status: 200, body: { decision: result.decision } };
  const status = result.code === 'not-found' ? 404 : result.code === 'expired' ? 410 : 409;
  return { status, body: { error: result.code, detail: result.detail, ...(result.decision === undefined ? {} : { decision: result.decision }) } };
}
