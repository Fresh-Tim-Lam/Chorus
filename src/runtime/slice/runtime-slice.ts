/**
 * 单 worker 垂直切片（S3-3c）：用户消息 → 快 leader 路由 →（answer | 单 worker 执行）→ 人话结果。
 * runtime 工厂可注入（D28 角色池 / 测试 fake）；失败、空结果、超时、事件写失败都 fail。
 * 事件 append-only 到 `.chorus/runtime/slice-events.jsonl`。
 */
import type { CommandRecord } from '../../contracts/daemon-api.js';
import path from 'node:path';
import { type LeadRuntime, type LeadTurnResult } from '../session/dsh-runtime.js'; import { createRuntime } from '../session/create-runtime.js';
import { buildFastLeaderPrompt, parseFastLeaderDecision, type FastLeaderRoute } from './fast-leader.js';
import { buildWorkerPrompt, type WorkerPrereadContext, type WorkerSlowLeaderContext } from './worker-prompt.js';
import { appendSliceEvent, sanitizeSliceError } from './slice-events.js';
import {
  buildSlowLeaderPrompt,
  defaultSlowLeaderFactory,
  executeSlowLeaderReview,
  formatSlowLeaderResultNote,
  type SlowLeaderOutcome,
  type SlowLeaderStatus,
} from './slow-leader.js';

export interface SliceRuntimeFactories {
  fastRuntimeFactory?: () => LeadRuntime;
  workerRuntimeFactory?: () => LeadRuntime;
  /** 慢 leader 独立 runtime（生产 = 独立 DshRuntime + slow-leader-session.json）。 */
  slowRuntimeFactory?: () => LeadRuntime;
  roleRuntimeFactory?: (roleId: string) => LeadRuntime;
  prereadBuilder?: (task: string) => WorkerPrereadContext | undefined;
  close?: () => Promise<void>;
}

export interface RuntimeSliceOptions extends SliceRuntimeFactories {
  repoRoot: string;
  /** 只读简报与懒构建简报（懒构建优先）；角色上下文按 command/role 注入。 */
  briefText?: string; briefBuilder?: () => string;
  contextPacketBuilder?: (roleId: string, commandId: string) => string;
  /** 单轮超时（同时用于快 leader 与 worker；默认继承 DshRuntime 默认 120s）。 */
  timeoutMs?: number;
  lockTimeoutMs?: number;
  now?: () => number;
}

export interface SliceTurnResult extends LeadTurnResult {
  route: FastLeaderRoute;
  /** 是否实际请求了慢 leader 审查（失败也算 true）。 */
  slowReview?: boolean;
  slowLeaderStatus?: SlowLeaderStatus;
  /** 慢 leader 是否判定了实质异议/风险（completed 时有效）。 */
  slowLeaderDissent?: boolean;
  /** worker 是否因 max-tokens 截断（结果不完整，必须显式提示）。 */
  truncated?: boolean;
  /** 事件写入/解析等内部失败时由 dispatcher 置 failed，不会返回 completed。 */
}

export const WORKER_SESSION_RELATIVE = ['.chorus', 'runtime', 'worker-session.json'] as const;

export function workerSessionFile(repoRoot: string): string {
  return path.join(path.resolve(repoRoot), ...WORKER_SESSION_RELATIVE);
}

/** 人话结果 = 快 leader 的说明 + 执行结果（+ 慢 leader 异议/失败提示；不直接甩 JSON/内部编号）。 */
export function formatSliceReply(reply: string, workerResult: string, slowNote = ''): string {
  const head = reply.trim();
  const body = workerResult.trim();
  return `${head === '' ? '已收到，交给 worker 处理。' : head}\n\n执行结果：\n${body === '' ? '（worker 未返回文本结果）' : body}${slowNote}`;
}

function defaultFastFactory(repoRoot: string): LeadRuntime {
  return createRuntime(repoRoot);
}

function defaultWorkerFactory(repoRoot: string): LeadRuntime {
  // worker 任务通常比快 leader 的短决策长；给更高输出上限，避免长方案被 4096 截断。
  return createRuntime(repoRoot, { sessionFile: workerSessionFile(repoRoot), maxTokens: 8192 });
}

function elapsed(startedAt: number): number {
  return Math.max(0, Date.now() - startedAt);
}

/** 执行一条命令的切片；成功返回人话 result，失败抛错（由 dispatcher 落 failed）。 */
export async function runSlice(command: CommandRecord, options: RuntimeSliceOptions): Promise<SliceTurnResult> {
  const repoRoot = options.repoRoot;
  const startedAt = Date.now();
  const brief = options.briefBuilder ? options.briefBuilder() : options.briefText ?? ''; const context = (roleId: string) => options.contextPacketBuilder?.(roleId, command.id) ?? '';
  const fastRuntimeFactory = options.fastRuntimeFactory ?? (() => defaultFastFactory(repoRoot));
  const workerRuntimeFactory = options.workerRuntimeFactory ?? (() => defaultWorkerFactory(repoRoot));
  const slowRuntimeFactory = options.slowRuntimeFactory ?? (() => defaultSlowLeaderFactory(repoRoot));
  let fastRuntime: LeadRuntime | null = null;
  let workerRuntime: LeadRuntime | null = null;
  let slowRuntime: LeadRuntime | null = null;
  let slowOutcome: SlowLeaderOutcome | null = null;
  let slowStatus: SlowLeaderStatus = 'skipped';
  let slowDissent = false;
  let slowReview = false;
  const emit = (input: Parameters<typeof appendSliceEvent>[1]): void => {
    appendSliceEvent(repoRoot, input, { lockTimeoutMs: options.lockTimeoutMs, now: options.now });
  };

  try {
    emit({ event: 'slice.started', commandId: command.id, phase: 'slice' });
    fastRuntime = fastRuntimeFactory();
    const fastTurn = await fastRuntime.runLeadTurn(`${context('lead')}\n${buildFastLeaderPrompt(command.text, brief)}`, { timeoutMs: options.timeoutMs });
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
      return {
        ...fastTurn,
        finalResponse: decision.reply,
        durationMs,
        route: 'answer',
        slowReview: false,
        slowLeaderStatus: 'skipped',
        slowLeaderDissent: false,
      };
    }

    let workerSlowContext: WorkerSlowLeaderContext | undefined;
    if (decision.slowReview) {
      slowReview = true;
      emit({ event: 'slow-leader.started', commandId: command.id, phase: 'slow-leader', route: 'delegate' });
      try {
        slowRuntime = slowRuntimeFactory();
        slowOutcome = await executeSlowLeaderReview({
          runtime: slowRuntime,
          prompt: buildSlowLeaderPrompt({
            userText: command.text,
            task: decision.task,
            briefText: `${context('dev-reviewer')}\n${brief}`,
            fastReply: decision.reply,
            slowQuestion: decision.slowQuestion,
          }),
          timeoutMs: options.timeoutMs,
        });
      } catch (error) {
        // 只有工厂/未预期异常到这里；runtime 失败由 executeSlowLeaderReview 转成 failed outcome。
        slowOutcome = { status: 'failed', text: '', dissent: false, durationMs: 0, error: sanitizeSliceError(error) };
      }
      slowStatus = slowOutcome.status;
      slowDissent = slowOutcome.status === 'completed' && slowOutcome.dissent;
      if (slowOutcome.status === 'completed') {
        emit({
          event: 'slow-leader.completed',
          commandId: command.id,
          phase: 'slow-leader',
          route: 'delegate',
          durationMs: slowOutcome.durationMs,
          sessionId: slowOutcome.sessionId,
          dissent: slowOutcome.dissent,
        });
        workerSlowContext = { status: 'completed', text: slowOutcome.text, dissent: slowOutcome.dissent };
      } else {
        emit({
          event: 'slow-leader.failed',
          commandId: command.id,
          phase: 'slow-leader',
          route: 'delegate',
          durationMs: slowOutcome.durationMs,
          ...(slowOutcome.error === undefined ? {} : { error: slowOutcome.error }),
        });
        workerSlowContext = {
          status: 'failed',
          errorCategory: slowOutcome.error?.category,
          errorMessage: slowOutcome.error?.message,
        };
      }
    } else {
      emit({ event: 'slow-leader.skipped', commandId: command.id, phase: 'slow-leader', route: 'delegate', reason: 'not-requested' });
    }

    workerRuntime = workerRuntimeFactory();
    emit({ event: 'worker.started', commandId: command.id, phase: 'worker', route: 'delegate' });
    const workerTurn = await workerRuntime.runLeadTurn(`${context('dev-implementer')}\n${buildWorkerPrompt(decision.task, workerSlowContext, options.prereadBuilder?.(decision.task))}`, { timeoutMs: options.timeoutMs });
    if (workerTurn.finishReason === 'error') throw new Error(`worker finishReason=error: ${workerTurn.finalResponse.slice(0, 300)}`);
    if (workerTurn.finalResponse.trim() === '') throw new Error('worker returned empty result');
    const truncated = workerTurn.finishReason === 'max-tokens';
    const truncationNote = truncated
      ? '\n\n⚠ worker 输出达到本轮最大 token，结果末尾可能被截断，不是完整结论；请让我继续补全或拆分任务。'
      : '';
    emit({
      event: 'worker.completed',
      commandId: command.id,
      phase: 'worker',
      route: 'delegate',
      durationMs: elapsed(startedAt),
      sessionId: workerTurn.sessionId,
    });
    const finalResponse = formatSliceReply(
      decision.reply,
      workerTurn.finalResponse,
      `${slowOutcome ? formatSlowLeaderResultNote(slowOutcome) : ''}${truncationNote}`,
    );
    const durationMs = elapsed(startedAt);
    emit({ event: 'slice.completed', commandId: command.id, phase: 'slice', route: 'delegate', durationMs, dissent: slowDissent });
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
      slowReview,
      slowLeaderStatus: slowStatus,
      slowLeaderDissent: slowDissent,
      truncated,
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
    await slowRuntime?.close().catch(() => undefined);
  }
}

/** 生成 dispatcher 的 executeTurn（每次派发重建 brief；API 层注入）。 */
export function createSliceTurnExecutor(options: RuntimeSliceOptions): (command: CommandRecord) => Promise<SliceTurnResult> {
  return (command: CommandRecord): Promise<SliceTurnResult> => runSlice(command, options);
}
