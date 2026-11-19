/**
 * runtime 路由（S3-3c 队列 + UI）：`POST /api/runtime/messages`（入队）与
 * `GET /api/runtime/queue`（队列状态）。从 `api.ts` 抽出，保持 api.ts 不增长。
 */
import type { IncomingMessage } from 'node:http';
import type { WorkspaceStore } from '../workspace/workspace-store.js';
import type { RuntimeQueue } from '../../runtime/dispatch/runtime-queue.js';
import { readJsonBody } from './api-http.js';
import { handleRuntimeMessage } from '../commands/runtime-messages.js';

export interface RuntimeRouteResult {
  status: number;
  body: unknown;
}

export interface RuntimeRouteOptions {
  pathname: string;
  method: string;
  request: IncomingMessage;
  store: WorkspaceStore;
  queue: RuntimeQueue;
  draining: boolean;
  drainReason?: string | null;
}

/** 命中 runtime 路由时返回 status/body；未命中返回 null（交回 api.ts 继续匹配）。 */
export async function handleRuntimeRoutes(options: RuntimeRouteOptions): Promise<RuntimeRouteResult | null> {
  if (options.pathname === '/api/runtime/messages') {
    if (options.method !== 'POST') return { status: 405, body: { error: 'method-not-allowed' } };
    if (options.draining) return { status: 503, body: { error: 'daemon-draining', detail: options.drainReason ?? 'daemon is shutting down' } };
    let body: unknown;
    try {
      body = await readJsonBody(options.request);
    } catch (error) {
      return { status: 400, body: { error: 'invalid-body', detail: error instanceof Error ? error.message : 'invalid-body' } };
    }
    return handleRuntimeMessage({ store: options.store, queue: options.queue }, body);
  }
  if (options.pathname === '/api/runtime/queue') {
    if (options.method !== 'GET' && options.method !== 'HEAD') return { status: 405, body: { error: 'method-not-allowed' } };
    return { status: 200, body: options.queue.getState() };
  }
  return null;
}
