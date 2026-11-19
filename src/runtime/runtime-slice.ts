/**
 * 单 worker 垂直切片（S3-3c）：用户消息 → 快 leader 路由 →（answer | 单 worker 执行）→ 人话结果。
 *
 * - 快 leader 用现有 LeadRuntime（生产 = DshRuntime + lead-session 默认文件）；
 * - delegate 时 worker 用独立 DshRuntime + `.chorus/runtime/worker-session.json`（不覆盖 lead-session）；
 * - 两个 runtime 都必须 close；失败/空结果/超时/事件写入失败都 fail，不伪造 completed；
 * - 事件 append-only 到 `.chorus/runtime/slice-events.jsonl`（见 slice-events.ts）。
 */
import type { CommandRecord } from '../daemon/types.js';
import path from 'node:path';
import { DshRuntime, type LeadRuntime, type LeadTurnResult } from './dsh-runtime.js';
import { buildFastLeaderPrompt, parseFastLeaderDecision, type FastLeaderRoute } from './fast-leader.js';
import { buildWorkerPrompt } from './worker-prompt.js';
import { appendSliceEvent, sanitizeSliceError } from './slice-events.js';

export interface SliceRuntimeFactories {
  fastRuntimeFactory?: () => LeadRuntime;
  workerRuntimeFactory?: () => LeadRuntime;
}

export interface RuntimeSliceOptions extends SliceRuntimeFactories {
  repoRoot: string;
  /** 只读工作区简报（可选；API 层每次派发重建快照）。 */
  briefText?: string;
  /** 懒构建简报（优先于 briefText；每次 runSlice 调用一次）。 */
  briefBuilder?: () => string;
  /** 单轮超时（同时用于快 leader 与 worker；默认继承 DshRuntime 默认 120s）。 */
  timeoutMs?: number;
  lockTimeoutMs?: number;
  now?: () => number;
}

export interface SliceTurnResult extends LeadTurnResult {
  route: FastLeaderRoute;
  /** 事件写入/解析等内部失败时由 dispatcher 置 failed，不会返回 completed。 */
}

export const WORKER_SESSION_RELATIVE = ['.chorus', 'runtime', 'worker-session.json'] as const;

export function workerSessionFile(repoRoot: string): string {
  return path.join(path.resolve(repoRoot), ...WORKER_SESSION_RELATIVE);
}

/** 人话结果 = 快 leader 的说明 + 执行结果（不直接甩 JSON/内部编号）。 */
export function formatSliceReply(reply: string, workerResult: string): string {
  const head = reply.trim();
  const body = workerResult.trim();
  return `${head === '' ? '已收到，交给 worker 处理。' : head}\n\n执行结果：\n${body === '' ? '（worker 未返回文本结果）' : body}`;
}

function defaultFastFactory(repoRoot: string): LeadRuntime {
  return new DshRuntime({ repoRoot });
}

function defaultWorkerFactory(repoRoot: string): LeadRuntime {
  return new DshRuntime({ repoRoot, sessionFile: workerSessionFile(repoRoot) });
}

function elapsed(startedAt: number): number {
  return Math.max(0, Date.now() - startedAt);
}

/** 执行一条命令的切片；成功返回人话 result，失败抛错（由 dispatcher 落 failed）。 */
export async function runSlice(command: CommandRecord, options: RuntimeSliceOptions): Promise<SliceTurnResult> {
  const repoRoot = options.repoRoot;
  const startedAt = Date.now();
  const brief = options.briefBuilder ? options.briefBuilder() : options.briefText ?? '';
  const fastRuntimeFactory = options.fastRuntimeFactory ?? (() => defaultFastFactory(repoRoot));
  const workerRuntimeFactory = options.workerRuntimeFactory ?? (() => defaultWorkerFactory(repoRoot));
  let fastRuntime: LeadRuntime | null = null;
  let workerRuntime: LeadRuntime | null = null;
  const emit = (input: Parameters<typeof appendSliceEvent>[1]): void => {
    appendSliceEvent(repoRoot, input, { lockTimeoutMs: options.lockTimeoutMs, now: options.now });
  };

  try {
    emit({ event: 'slice.started', commandId: command.id, phase: 'slice' });
    fastRuntime = fastRuntimeFactory();
    const fastTurn = await fastRuntime.runLeadTurn(buildFastLeaderPrompt(command.text, brief), { timeoutMs: options.timeoutMs });
    if (fastTurn.finishReason === 'error') throw new Error(`fast-leader finishReason=error: ${fastTurn.finalResponse.slice(0, 300)}`);
    const decision = parseFastLeaderDecision(fastTurn.finalResponse, { commandText: command.text });
    emit({
      event: 'fast-leader.completed',
      commandId: command.id,
      phase: 'fast-leader',
      route: decision.route,
      fallback: decision.fallback,
      durationMs: elapsed(startedAt),
      sessionId: fastTurn.sessionId,
    });

    if (decision.route === 'answer') {
      if (decision.reply.trim() === '') throw new Error('fast-leader answer route returned empty reply');
      const durationMs = elapsed(startedAt);
      emit({ event: 'slice.completed', commandId: command.id, phase: 'slice', route: 'answer', durationMs });
      return { ...fastTurn, finalResponse: decision.reply, durationMs, route: 'answer' };
    }

    workerRuntime = workerRuntimeFactory();
    emit({ event: 'worker.started', commandId: command.id, phase: 'worker', route: 'delegate' });
    const workerTurn = await workerRuntime.runLeadTurn(buildWorkerPrompt(decision.task), { timeoutMs: options.timeoutMs });
    if (workerTurn.finishReason === 'error') throw new Error(`worker finishReason=error: ${workerTurn.finalResponse.slice(0, 300)}`);
    if (workerTurn.finalResponse.trim() === '') throw new Error('worker returned empty result');
    emit({
      event: 'worker.completed',
      commandId: command.id,
      phase: 'worker',
      route: 'delegate',
      durationMs: elapsed(startedAt),
      sessionId: workerTurn.sessionId,
    });
    const finalResponse = formatSliceReply(decision.reply, workerTurn.finalResponse);
    const durationMs = elapsed(startedAt);
    emit({ event: 'slice.completed', commandId: command.id, phase: 'slice', route: 'delegate', durationMs });
    return {
      finalResponse,
      finishReason: workerTurn.finishReason ?? fastTurn.finishReason,
      sessionId: workerTurn.sessionId || fastTurn.sessionId,
      durationMs,
      events: workerTurn.events,
      notifications: workerTurn.notifications,
      resumed: workerTurn.resumed,
      resumeReason: workerTurn.resumeReason,
      route: 'delegate',
    };
  } catch (error) {
    const sliceError = sanitizeSliceError(error);
    try {
      emit({ event: 'slice.failed', commandId: command.id, phase: 'slice', durationMs: elapsed(startedAt), error: sliceError });
    } catch (eventError) {
      const eventFailure = sanitizeSliceError(eventError);
      throw new Error(`slice event write failed after failure (${sliceError.message}); event error: ${eventFailure.message}`);
    }
    throw error;
  } finally {
    await fastRuntime?.close().catch(() => undefined);
    await workerRuntime?.close().catch(() => undefined);
  }
}

/** 生成 dispatcher 的 executeTurn（每次派发重建 brief；API 层注入）。 */
export function createSliceTurnExecutor(options: RuntimeSliceOptions): (command: CommandRecord) => Promise<SliceTurnResult> {
  return (command: CommandRecord): Promise<SliceTurnResult> => runSlice(command, options);
}
