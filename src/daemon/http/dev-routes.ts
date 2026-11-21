/**
 * Dev 批注/复现轨迹 HTTP 路由（task-78/148）：`/api/dev/annotations` GET/POST/PATCH；`/api/dev/traces` GET/POST。
 * 只由 loopback daemon 挂载；返回 400/404/405/409 明确语义，不做硬删除。
 */
import type { IncomingMessage } from 'node:http';
import { readJsonBody } from './api-http.js';
import {
  DevAnnotationConflictError,
  DevAnnotationNotFoundError,
  DevAnnotationStore,
  DevAnnotationValidationError,
  type DevAnnotationCreateInput,
  type DevAnnotationPatch,
} from '../annotations/dev-annotation-store.js';
import { handleDevTraceRoutes } from '../annotations/dev-trace-routes.js';
export interface DevAnnotationRouteResult {
  status: number;
  body: unknown;
}
export interface DevAnnotationRouteOptions {
  pathname: string;
  method: string;
  request: IncomingMessage;
  repoRoot: string;
  now?: () => number;
  lockTimeoutMs?: number;
}
function error(status: number, code: string, detail?: string): DevAnnotationRouteResult {
  return { status, body: detail === undefined ? { error: code } : { error: code, detail } };
}

function isReadMethod(method: string): boolean {
  return method === 'GET' || method === 'HEAD';
}

async function readBody(request: IncomingMessage): Promise<{ ok: true; value: unknown } | { ok: false; result: DevAnnotationRouteResult }> {
  try {
    return { ok: true, value: await readJsonBody(request) };
  } catch (bodyError) {
    return { ok: false, result: error(400, 'invalid-body', bodyError instanceof Error ? bodyError.message : 'invalid-body') };
  }
}

function decodeId(raw: string): string | null {
  try {
    const id = decodeURIComponent(raw);
    return id === '' ? null : id;
  } catch {
    return null;
  }
}

function mapStoreError(storeError: unknown): DevAnnotationRouteResult | null {
  if (storeError instanceof DevAnnotationValidationError) return error(400, 'invalid-annotation', storeError.message);
  if (storeError instanceof DevAnnotationNotFoundError) return error(404, 'annotation-not-found');
  if (storeError instanceof DevAnnotationConflictError) return error(409, 'revision-conflict', 'expectedRevision does not match current revision');
  return null;
}

export async function handleDevAnnotationRoutes(options: DevAnnotationRouteOptions): Promise<DevAnnotationRouteResult | null> {
  const traceRoute = await handleDevTraceRoutes(options);
  if (traceRoute) return traceRoute;
  if (options.pathname !== '/api/dev/annotations' && !options.pathname.startsWith('/api/dev/annotations/')) return null;
  const store = new DevAnnotationStore({ rootDir: options.repoRoot, now: options.now, lockTimeoutMs: options.lockTimeoutMs });

  if (options.pathname === '/api/dev/annotations') {
    if (isReadMethod(options.method)) {
      const result = store.read();
      return { status: 200, body: result };
    }
    if (options.method !== 'POST') return error(405, 'method-not-allowed');
    const body = await readBody(options.request);
    if (!body.ok) return body.result;
    if (typeof body.value !== 'object' || body.value === null || Array.isArray(body.value)) {
      return error(400, 'invalid-body', 'expected JSON object');
    }
    try {
      return { status: 201, body: store.create(body.value as DevAnnotationCreateInput) };
    } catch (storeError) {
      return mapStoreError(storeError) ?? (() => { throw storeError; })();
    }
  }

  const match = /^\/api\/dev\/annotations\/([^/]+)$/.exec(options.pathname);
  if (!match) return null;
  const id = decodeId(match[1] ?? '');
  if (!id) return error(400, 'invalid-id');
  if (options.method !== 'PATCH') return error(405, 'method-not-allowed');
  const body = await readBody(options.request);
  if (!body.ok) return body.result;
  if (typeof body.value !== 'object' || body.value === null || Array.isArray(body.value)) {
    return error(400, 'invalid-body', 'expected JSON object');
  }
  try {
    return { status: 200, body: store.update(id, body.value as DevAnnotationPatch) };
  } catch (storeError) {
    return mapStoreError(storeError) ?? (() => { throw storeError; })();
  }
}
