/** runtime 路由：messages / queue / status / events；从 api.ts 抽出。 */
import type { IncomingMessage } from 'node:http';
import type { WorkspaceStore } from '../workspace/workspace-store.js'; import type { RuntimeQueue } from '../../runtime/dispatch/runtime-queue.js';
import { readJsonBody } from './api-http.js'; import { handleRuntimeMessage } from '../commands/runtime-messages.js'; import { deriveRuntimeStatuses, readCommandProcess } from '../../runtime/session/runtime-status.js';

export interface RuntimeRouteResult { status: number; body: unknown }
export interface RuntimeRouteOptions {
  rootDir: string; pathname: string; method: string; request: IncomingMessage;
  store: WorkspaceStore; queue: RuntimeQueue; draining: boolean; drainReason?: string | null;
}
const READ_METHODS = ['GET', 'HEAD'];
/** 命中 runtime 路由时返回 status/body；未命中返回 null（交回 api.ts 继续匹配）。 */
export async function handleRuntimeRoutes(options: RuntimeRouteOptions): Promise<RuntimeRouteResult | null> {
  if (options.pathname === '/api/runtime/messages') {
    if (options.method !== 'POST') return { status: 405, body: { error: 'method-not-allowed' } };
    if (options.draining) return { status: 503, body: { error: 'daemon-draining', detail: options.drainReason ?? 'daemon is shutting down' } };
    let body: unknown;
    try { body = await readJsonBody(options.request); }
    catch (error) { return { status: 400, body: { error: 'invalid-body', detail: error instanceof Error ? error.message : 'invalid-body' } }; }
    return handleRuntimeMessage({ store: options.store, queue: options.queue }, body);
  }
  if (options.pathname === '/api/runtime/queue') {
    if (!READ_METHODS.includes(options.method)) return { status: 405, body: { error: 'method-not-allowed' } };
    return { status: 200, body: options.queue.getState() };
  }
  if (options.pathname === '/api/runtime/status') {
    if (!READ_METHODS.includes(options.method)) return { status: 405, body: { error: 'method-not-allowed' } };
    return { status: 200, body: { agents: deriveRuntimeStatuses(options.rootDir, options.queue.getState()) } };
  }
  if (options.pathname.startsWith('/api/runtime/events/')) {
    if (!READ_METHODS.includes(options.method)) return { status: 405, body: { error: 'method-not-allowed' } };
    return { status: 200, body: readCommandProcess(options.rootDir, decodeURIComponent(options.pathname.slice('/api/runtime/events/'.length))) };
  }
  return null;
}
