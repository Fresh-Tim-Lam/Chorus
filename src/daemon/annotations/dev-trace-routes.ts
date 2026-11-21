/** UI-48 dev trace HTTP handler：GET/POST `/api/dev/traces`；仅 loopback daemon 挂载。 */
import type { IncomingMessage } from 'node:http';
import { readJsonBody } from '../http/api-http.js';
import { DevTraceStore, DevTraceValidationError, type DevTraceCreateInput } from './dev-trace-store.js';

export interface DevTraceRouteResult {
  status: number;
  body: unknown;
}

export interface DevTraceRouteOptions {
  pathname: string;
  method: string;
  request: IncomingMessage;
  repoRoot: string;
  lockTimeoutMs?: number;
}

function error(status: number, code: string, detail?: string): DevTraceRouteResult {
  return { status, body: detail === undefined ? { error: code } : { error: code, detail } };
}

export async function handleDevTraceRoutes(options: DevTraceRouteOptions): Promise<DevTraceRouteResult | null> {
  if (options.pathname !== '/api/dev/traces') return null;
  const store = new DevTraceStore({ rootDir: options.repoRoot, lockTimeoutMs: options.lockTimeoutMs });
  if (options.method === 'GET' || options.method === 'HEAD') return { status: 200, body: store.read() };
  if (options.method !== 'POST') return error(405, 'method-not-allowed');
  let value: unknown;
  try {
    value = await readJsonBody(options.request);
  } catch (bodyError) {
    return error(400, 'invalid-body', bodyError instanceof Error ? bodyError.message : 'invalid-body');
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return error(400, 'invalid-body', 'expected JSON object');
  try {
    return { status: 201, body: store.create(value as DevTraceCreateInput) };
  } catch (traceError) {
    if (traceError instanceof DevTraceValidationError) return error(400, 'invalid-trace', traceError.message);
    throw traceError;
  }
}
