/**
 * 单 worker 切片事件（S3-3c）：append-only `.chorus/runtime/slice-events.jsonl`。
 *
 * 事件：slice.started / fast-leader.completed / worker.started / worker.completed /
 * slice.completed / slice.failed。锁内追加（复用任务板文件锁），一行一个 JSON。
 * 只记录 commandId/phase/route/durationMs/sessionId/脱敏 error；不写 key、不写完整 prompt。
 * 写入失败必须抛错（调用方据此 fail，不能伪造成功）。
 */
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { withBoardLock } from '../../tasks/board-lock.js';

export const SLICE_EVENTS_SCHEMA = 'chorus/runtime-slice-events/v1';

export type SlicePhase = 'slice' | 'fast-leader' | 'slow-leader' | 'worker';
export type SliceEventName =
  | 'slice.started'
  | 'fast-leader.completed'
  | 'slow-leader.started'
  | 'slow-leader.completed'
  | 'slow-leader.failed'
  | 'slow-leader.skipped'
  | 'worker.started'
  | 'worker.completed'
  | 'slice.completed'
  | 'slice.failed';

export interface SliceEventError {
  name: string;
  category: string;
  message: string;
}

export interface SliceEvent {
  schema: typeof SLICE_EVENTS_SCHEMA;
  ts: string;
  event: SliceEventName;
  commandId: string;
  phase: SlicePhase;
  route?: 'answer' | 'delegate';
  fallback?: boolean;
  /** 慢 leader 是否判定有实质异议（仅 slow-leader.completed）。 */
  dissent?: boolean;
  /** 跳过/原因等短标记（不写完整 prompt）。 */
  reason?: string;
  durationMs?: number;
  sessionId?: string;
  error?: SliceEventError;
}

export interface AppendSliceEventInput {
  event: SliceEventName;
  commandId: string;
  phase: SlicePhase;
  route?: 'answer' | 'delegate';
  fallback?: boolean;
  dissent?: boolean;
  reason?: string;
  durationMs?: number;
  sessionId?: string;
  error?: SliceEventError;
}

export interface SliceEventStoreOptions {
  lockTimeoutMs?: number;
  now?: () => number;
}

export function sliceEventsFile(repoRoot: string): string {
  return path.join(path.resolve(repoRoot), '.chorus', 'runtime', 'slice-events.jsonl');
}

function sliceEventsLockFile(repoRoot: string): string {
  return path.join(path.resolve(repoRoot), '.chorus', 'runtime', 'slice-events.lock');
}

/** 脱敏 + 截断错误信息：不写 key/多行堆栈，保留可诊断的类别与短消息。 */
export function sanitizeSliceError(error: unknown): SliceEventError {
  const record = typeof error === 'object' && error !== null ? (error as Record<string, unknown>) : {};
  const name = typeof record.name === 'string' && record.name !== '' ? record.name : 'Error';
  const category = typeof record.category === 'string' && record.category !== '' ? record.category : 'error';
  const raw = String((record.message as unknown) ?? error ?? 'unknown error');
  const message = raw
    .replace(/sk-[A-Za-z0-9_-]{8,}/g, '[redacted-key]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [redacted]')
    .replace(/DEEPSEEK_API_KEY\s*=\s*\S+/gi, 'DEEPSEEK_API_KEY=[redacted]')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 500);
  return { name, category, message: message === '' ? 'unknown error' : message };
}

/** 锁内追加一条事件；失败抛错（上层必须 fail，不得伪造成功）。 */
export function appendSliceEvent(repoRoot: string, input: AppendSliceEventInput, options: SliceEventStoreOptions = {}): SliceEvent {
  const file = sliceEventsFile(repoRoot);
  mkdirSync(path.dirname(file), { recursive: true });
  const record: SliceEvent = {
    schema: SLICE_EVENTS_SCHEMA,
    ts: new Date(options.now ? options.now() : Date.now()).toISOString(),
    event: input.event,
    commandId: input.commandId,
    phase: input.phase,
    ...(input.route === undefined ? {} : { route: input.route }),
    ...(input.fallback === undefined ? {} : { fallback: input.fallback }),
    ...(input.dissent === undefined ? {} : { dissent: input.dissent }),
    ...(input.reason === undefined ? {} : { reason: input.reason }),
    ...(input.durationMs === undefined ? {} : { durationMs: input.durationMs }),
    ...(input.sessionId === undefined || input.sessionId === '' ? {} : { sessionId: input.sessionId }),
    ...(input.error === undefined ? {} : { error: input.error }),
  };
  withBoardLock({ path: sliceEventsLockFile(repoRoot), timeoutMs: options.lockTimeoutMs }, () => {
    appendFileSync(file, `${JSON.stringify(record)}\n`);
  });
  return record;
}

/** 容错读取（诊断/测试用）：坏行跳过，不抛错。 */
export function readSliceEvents(repoRoot: string): SliceEvent[] {
  try {
    return readFileSync(sliceEventsFile(repoRoot), 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.trim() !== '')
      .flatMap((line) => {
        try {
          const value: unknown = JSON.parse(line);
          return typeof value === 'object' && value !== null ? [value as SliceEvent] : [];
        } catch {
          return [];
        }
      });
  } catch {
    return [];
  }
}
