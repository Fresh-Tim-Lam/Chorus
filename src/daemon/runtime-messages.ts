/**
 * 单 worker 运行时消息入口（S3-3c）：`POST /api/runtime/messages` 的业务处理。
 *
 * 行为：校验 `{text}` → 追加 command（append-only commands.jsonl）→ 立即自动 dispatch
 * （executeTurn = runtime-slice 快 leader→worker 垂直切片）→ 202 `{commandId,status:"running"}`。
 * 结果仍从 `GET /api/commands` 查；手工 `POST /api/commands` + `/dispatch` 保持旧单 Lead 路径。
 * 仅此新入口使用切片；draining 503 由 api 层在调用前拦截。
 */
import type { CommandRecord } from './types.js';
import type { CommandDispatcher, ExecuteTurnResult } from '../runtime/command-dispatcher.js';
import { createSliceTurnExecutor, type SliceRuntimeFactories } from '../runtime/runtime-slice.js';
import { CommandValidationError } from './command-store.js';
import type { WorkspaceStore } from './workspace-store.js';
import { buildWorkspaceBrief } from './workspace-brief.js';

export interface RuntimeMessageOptions {
  repoRoot: string;
  store: WorkspaceStore;
  dispatcher: CommandDispatcher;
  /** 测试注入：替换真实 DshRuntime 工厂（快 leader/worker）。 */
  sliceRuntimeFactory?: () => SliceRuntimeFactories;
  now?: () => number;
  timeoutMs?: number;
}

export interface RuntimeMessageResult {
  status: number;
  body: unknown;
}

const MAX_TEXT_LENGTH = 4000;

/** 处理 `/api/runtime/messages` 的 body（校验+追加+自动 dispatch），返回 HTTP status/body。 */
export function handleRuntimeMessage(options: RuntimeMessageOptions, body: unknown): RuntimeMessageResult {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { status: 400, body: { error: 'invalid-body', detail: 'expected JSON object {text}' } };
  }
  const record = body as Record<string, unknown>;
  if (typeof record.text !== 'string') {
    return { status: 400, body: { error: 'invalid-command', detail: 'text must be a non-empty string' } };
  }
  if (record.text.trim() === '') {
    return { status: 400, body: { error: 'invalid-command', detail: 'text must be a non-empty string' } };
  }
  if (record.text.length > MAX_TEXT_LENGTH) {
    return { status: 400, body: { error: 'invalid-command', detail: `text must be <= ${MAX_TEXT_LENGTH} characters` } };
  }
  let command: CommandRecord;
  try {
    command = options.store.commands.appendCommand(record.text, typeof record.actor === 'string' ? record.actor : undefined);
  } catch (error) {
    if (error instanceof CommandValidationError) {
      return { status: 400, body: { error: 'invalid-command', detail: error.message } };
    }
    throw error;
  }
  const factories = options.sliceRuntimeFactory?.() ?? {};
  const executeTurn = createSliceTurnExecutor({
    repoRoot: options.repoRoot,
    ...factories,
    timeoutMs: options.timeoutMs,
    briefBuilder: () => buildWorkspaceBrief({ rootDir: options.repoRoot, now: options.now }).text,
  });
  const outcome = options.dispatcher.dispatch(command.id, {
    executeTurn: (item: CommandRecord): Promise<ExecuteTurnResult> => executeTurn(item),
    timeoutMs: options.timeoutMs,
  });
  if (outcome.kind === 'not-found') {
    return { status: 404, body: { error: 'command-not-found', commandId: command.id } };
  }
  if (outcome.kind === 'conflict') {
    return {
      status: 409,
      body: { error: 'already-dispatched', reason: outcome.reason ?? 'runtime-busy', commandId: command.id, status: outcome.status ?? 'running' },
    };
  }
  return { status: 202, body: { commandId: command.id, status: 'running', startedAt: outcome.result?.startedAt ?? null } };
}
