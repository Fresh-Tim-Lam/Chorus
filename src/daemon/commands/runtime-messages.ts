/**
 * 单 worker 运行时消息 + 队列入口（S3-3c）：
 * `POST /api/runtime/messages` 校验 `{text}` → 追加 `channel="runtime"` command → RuntimeQueue.enqueue
 * → 202 `{commandId,status:"queued"|"running",queued,depth}`（busy 时排队，不再 409）。
 * 结果仍从 `GET /api/commands` 查；legacy 手工路径保持不变。
 */
import type { CommandRecord } from '../../contracts/daemon-api.js'; import type { CommandDispatcher } from '../../runtime/dispatch/command-dispatcher.js';
import type { RuntimeQueue } from '../../runtime/dispatch/runtime-queue.js';
import { RuntimeQueue as RuntimeQueueImpl } from '../../runtime/dispatch/runtime-queue.js';
import { createSliceTurnExecutor, type SliceRuntimeFactories } from '../../runtime/slice/runtime-slice.js';
import { CommandValidationError } from '../../runtime/dispatch/command-store.js';
import type { WorkspaceStore } from '../workspace/workspace-store.js';
import { buildWorkspaceBrief } from '../workspace/workspace-brief.js'; import { contextPacketForRole } from './task-context.js';

export interface RuntimeQueueFactoryOptions {
  repoRoot: string;
  dispatcher: CommandDispatcher;
  sliceRuntimeFactory?: () => SliceRuntimeFactories;
  now?: () => number;
  timeoutMs?: number;
}

/** 创建队列并在创建时做一次 recovery（daemon 重启后 pending runtime 命令自动继续）。 */
export function createRuntimeQueue(options: RuntimeQueueFactoryOptions): RuntimeQueue {
  const factories = options.sliceRuntimeFactory?.() ?? {};
  const queue = new RuntimeQueueImpl({
    repoRoot: options.repoRoot,
    dispatcher: options.dispatcher,
    executeTurnFactory: (command: CommandRecord) =>
      createSliceTurnExecutor({
        repoRoot: options.repoRoot,
        ...factories,
        timeoutMs: options.timeoutMs,
        now: options.now,
        briefBuilder: () => buildWorkspaceBrief({ rootDir: options.repoRoot, now: options.now }).text,
        contextPacketBuilder: (roleId, commandId) => contextPacketForRole(options.repoRoot, roleId, commandId),
      })(command),
  });
  queue.recover();
  return queue;
}

export interface RuntimeMessageOptions {
  store: WorkspaceStore;
  queue: RuntimeQueue;
}

export interface RuntimeMessageResult {
  status: number;
  body: unknown;
}

const MAX_TEXT_LENGTH = 4000;

/** 处理 `/api/runtime/messages` body：校验 → append(channel=runtime) → enqueue，返回 HTTP status/body。 */
export function handleRuntimeMessage(options: RuntimeMessageOptions, body: unknown): RuntimeMessageResult {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { status: 400, body: { error: 'invalid-body', detail: 'expected JSON object {text}' } };
  }
  const record = body as Record<string, unknown>;
  if (typeof record.text !== 'string' || record.text.trim() === '') {
    return { status: 400, body: { error: 'invalid-command', detail: 'text must be a non-empty string' } };
  }
  if (record.text.length > MAX_TEXT_LENGTH) {
    return { status: 400, body: { error: 'invalid-command', detail: `text must be <= ${MAX_TEXT_LENGTH} characters` } };
  }
  let command: CommandRecord;
  try {
    command = options.store.commands.appendCommand(
      record.text,
      typeof record.actor === 'string' ? record.actor : undefined,
      { channel: 'runtime' },
    );
  } catch (error) {
    if (error instanceof CommandValidationError) {
      return { status: 400, body: { error: 'invalid-command', detail: error.message } };
    }
    throw error;
  }
  const enqueued = options.queue.enqueue(command);
  if (enqueued.status === 'rejected') {
    return { status: 409, body: { error: 'enqueue-rejected', reason: enqueued.reason ?? 'unknown', commandId: command.id } };
  }
  return {
    status: 202,
    body: { commandId: command.id, status: enqueued.status, queued: enqueued.queued, depth: enqueued.depth },
  };
}
