/**
 * Chorus daemon HTTP API（S2-1 + S3-3a）：挂载到 desktop dev server 的 `/api/*`。
 *
 * 只读视图：`/api/workspace`、`/api/tasks`、`/api/tasks/:id`、`/api/team`、`/api/timeline`；
 * 命令：`GET /api/commands`（合并 command-results 状态）、`POST /api/commands`（追加 pending）、
 * `POST /api/commands/:id/dispatch`（202 触发单 Lead session 异步派发；404/409）。
 * 仅 loopback 可访问；JSON 响应 UTF-8；非法输入 400、未知路径 404、方法不匹配 405。
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { CommandValidationError } from './command-store.js';
import { DEFAULT_EVENT_LIMIT, MAX_EVENT_LIMIT, WorkspaceStore } from './workspace-store.js';
import { CommandResultStore } from '../runtime/command-results.js';
import { CommandDispatcher } from '../runtime/command-dispatcher.js';
import { DshRuntime, type LeadRuntime } from '../runtime/dsh-runtime.js';
import { getDrainState, isDraining, requestDrain } from './drain-state.js';
import { buildLeadDispatchPrompt } from './workspace-brief.js';
import { handleRuntimeMessage } from './runtime-messages.js';
import type { SliceRuntimeFactories } from '../runtime/runtime-slice.js';

export interface DaemonApiOptions {
  /** 工作区根目录（仓库根）。 */
  rootDir: string;
  now?: () => number;
  lockTimeoutMs?: number;
  /** Lead runtime 工厂（S3-3a）；默认真实 DshRuntime，测试可注入 fake。 */
  leadRuntimeFactory?: () => LeadRuntime;
  /** S3-3c：`POST /api/runtime/messages` 的切片 runtime 工厂（测试注入 fake；省略=真实 DshRuntime）。 */
  sliceRuntimeFactory?: () => SliceRuntimeFactories;
}

export interface DaemonApi {
  store: WorkspaceStore;
  /** 处理 `/api/*` 请求；调用方负责把响应交还客户端。 */
  handle(request: IncomingMessage, response: ServerResponse): Promise<void>;
}

const MAX_BODY_BYTES = 64 * 1024;
const JSON_CONTENT_TYPE = 'application/json; charset=utf-8';

function sendJson(response: ServerResponse, status: number, value: unknown): void {
  response.writeHead(status, { 'content-type': JSON_CONTENT_TYPE, 'cache-control': 'no-store' });
  response.end(JSON.stringify(value));
}

function sendError(response: ServerResponse, status: number, error: string, detail?: string): void {
  sendJson(response, status, detail === undefined ? { error } : { error, detail });
}

function isLoopback(remoteAddress: string | undefined): boolean {
  if (!remoteAddress) return false;
  return remoteAddress === '127.0.0.1' || remoteAddress === '::1' || remoteAddress === '::ffff:127.0.0.1';
}

function readJsonBody(request: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let oversized = false;
    request.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        oversized = true;
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (oversized) {
        reject(new Error('body-too-large'));
        return;
      }
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (text === '') {
        reject(new Error('empty-body'));
        return;
      }
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(new Error('invalid-json'));
      }
    });
    request.on('error', () => reject(new Error('invalid-body')));
  });
}

/** 创建 daemon API；每个请求都从磁盘重读数据（见 WorkspaceStore），因此命令提交后立即可见。 */
export function createDaemonApi(options: DaemonApiOptions): DaemonApi {
  const store = new WorkspaceStore({ rootDir: options.rootDir, now: options.now, lockTimeoutMs: options.lockTimeoutMs });
  const resultStore = new CommandResultStore({ rootDir: options.rootDir, now: options.now, lockTimeoutMs: options.lockTimeoutMs });
  let dispatcher: CommandDispatcher | null = null;
  const getDispatcher = (): CommandDispatcher => {
    dispatcher ??= new CommandDispatcher({
      repoRoot: options.rootDir,
      createRuntime: options.leadRuntimeFactory ?? (() => new DshRuntime({ repoRoot: options.rootDir })),
      now: options.now,
      lockTimeoutMs: options.lockTimeoutMs,
      // S3-3c：派发时注入 ≤4KB 只读工作区简报 + 只读单轮指令（每次派发重建快照）。
      promptBuilder: (commandText) => buildLeadDispatchPrompt({ rootDir: options.rootDir, now: options.now, commandText }).prompt,
    });
    return dispatcher;
  };

  const handle = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    try {
      if (!isLoopback(request.socket.remoteAddress)) {
        sendError(response, 403, 'forbidden');
        return;
      }
      let url: URL;
      try {
        url = new URL(request.url ?? '/', 'http://localhost');
      } catch {
        sendError(response, 400, 'bad-request');
        return;
      }
      const method = (request.method ?? 'GET').toUpperCase();
      const pathname = url.pathname;
      const allowRead = (): boolean => {
        if (method === 'GET' || method === 'HEAD') return true;
        sendError(response, 405, 'method-not-allowed');
        return false;
      };
      // S3-3b-2：draining 期间拒绝新的写操作（已接受的 running command 允许完成）。
      const rejectIfDraining = (): boolean => {
        if (!isDraining()) return false;
        sendError(response, 503, 'daemon-draining', getDrainState().reason ?? 'daemon is shutting down');
        return true;
      };

      if (pathname === '/api/workspace') {
        if (!allowRead()) return;
        sendJson(response, 200, store.getSnapshot());
        return;
      }
      // S3-3b-2：跨进程优雅停止入口（daemon:stop 使用；Windows 无 SIGTERM handler）。
      if (pathname === '/api/daemon/drain') {
        if (method !== 'POST') {
          sendError(response, 405, 'method-not-allowed');
          return;
        }
        requestDrain('daemon-stop');
        sendJson(response, 202, { status: 'draining', ...getDrainState() });
        return;
      }
      if (pathname === '/api/runtime/messages') {
        if (method !== 'POST') {
          sendError(response, 405, 'method-not-allowed');
          return;
        }
        if (rejectIfDraining()) return;
        let body: unknown;
        try {
          body = await readJsonBody(request);
        } catch (error) {
          sendError(response, 400, 'invalid-body', error instanceof Error ? error.message : 'invalid-body');
          return;
        }
        const handled = handleRuntimeMessage({ repoRoot: options.rootDir, store, dispatcher: getDispatcher(), sliceRuntimeFactory: options.sliceRuntimeFactory, now: options.now }, body);
        sendJson(response, handled.status, handled.body);
        return;
      }
      if (pathname === '/api/tasks') {
        if (!allowRead()) return;
        sendJson(response, 200, store.listTasks());
        return;
      }
      if (pathname.startsWith('/api/tasks/')) {
        if (!allowRead()) return;
        let taskId: string;
        try {
          taskId = decodeURIComponent(pathname.slice('/api/tasks/'.length));
        } catch {
          sendError(response, 400, 'bad-request');
          return;
        }
        const task = store.getTask(taskId);
        if (!task) {
          sendError(response, 404, 'task-not-found');
          return;
        }
        sendJson(response, 200, task);
        return;
      }
      if (pathname === '/api/team') {
        if (!allowRead()) return;
        sendJson(response, 200, store.getTeam());
        return;
      }
      if (pathname === '/api/timeline') {
        if (!allowRead()) return;
        const rawLimit = url.searchParams.get('limit');
        let limit = DEFAULT_EVENT_LIMIT;
        if (rawLimit !== null) {
          const parsed = Number(rawLimit);
          if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_EVENT_LIMIT) {
            sendError(response, 400, 'invalid-limit', `limit must be an integer in 1..${MAX_EVENT_LIMIT}`);
            return;
          }
          limit = parsed;
        }
        sendJson(response, 200, store.listEvents(limit));
        return;
      }
      const dispatchMatch = /^\/api\/commands\/([^/]+)\/dispatch$/.exec(pathname);
      if (dispatchMatch) {
        if (method !== 'POST') {
          sendError(response, 405, 'method-not-allowed');
          return;
        }
        if (rejectIfDraining()) return;
        let commandId: string;
        try {
          commandId = decodeURIComponent(dispatchMatch[1] ?? '');
        } catch {
          sendError(response, 400, 'bad-request');
          return;
        }
        if (commandId === '') {
          sendError(response, 404, 'command-not-found');
          return;
        }
        const outcome = getDispatcher().dispatch(commandId);
        if (outcome.kind === 'not-found') {
          sendError(response, 404, 'command-not-found');
          return;
        }
        if (outcome.kind === 'conflict') {
          sendJson(response, 409, {
            error: 'already-dispatched',
            reason: outcome.reason ?? 'already-dispatched',
            status: outcome.status ?? 'running',
          });
          return;
        }
        sendJson(response, 202, {
          commandId,
          status: 'running',
          startedAt: outcome.result?.startedAt ?? null,
        });
        return;
      }
      if (pathname === '/api/commands') {
        if (method === 'GET' || method === 'HEAD') {
          const results = resultStore.read().results;
          const commands = store.listCommands().map((command) => ({
            ...command,
            result: results.get(command.id) ?? null,
          }));
          sendJson(response, 200, commands);
          return;
        }
        if (method !== 'POST') {
          sendError(response, 405, 'method-not-allowed');
          return;
        }
        if (rejectIfDraining()) return;
        let body: unknown;
        try {
          body = await readJsonBody(request);
        } catch (error) {
          sendError(response, 400, 'invalid-body', error instanceof Error ? error.message : 'invalid-body');
          return;
        }
        if (typeof body !== 'object' || body === null || Array.isArray(body)) {
          sendError(response, 400, 'invalid-body', 'expected JSON object {text}');
          return;
        }
        const record = body as Record<string, unknown>;
        try {
          const command = store.commands.appendCommand(
            record.text as string,
            typeof record.actor === 'string' ? record.actor : undefined,
          );
          sendJson(response, 201, command);
        } catch (error) {
          if (error instanceof CommandValidationError) {
            sendError(response, 400, 'invalid-command', error.message);
            return;
          }
          throw error;
        }
        return;
      }
      sendError(response, 404, 'not-found');
    } catch {
      if (!response.headersSent) sendJson(response, 500, { error: 'internal-error' });
      else response.destroy();
    }
  };

  return { store, handle };
}
