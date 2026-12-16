/**
 * CALL 的内核逻辑：执行一批工具调用 + watcher 竞速。
 * 按工具的投递策略（deliveryOf）分成两类：
 *  - watched（fresh / refresh）：参与 watcher 竞速，可能 bark，迟到按各自策略投递；
 *  - detached（ignore）：不阻塞、不竞速、只 ack，结果迟到/失败都只记 trace。
 */
import type { ResultDelivery, ToolCall, ToolOutcome } from './types.ts';
import type { ToolsRouter } from './tools.ts';
import type { ContextManager } from './context.ts';
import type { Scheduler } from './scheduler.ts';
import type { Trace } from './trace.ts';
import { deliveryOf } from './tools.ts';
import { safeJson, sleep } from './util.ts';

export type CallOutcome =
  | { type: 'done'; outs: ToolOutcome[] }
  | { type: 'bark'; watcherMs: number };

/** 一批调用与 watcher（单次尝试）竞速：谁先来用谁。返回完成或 bark。 */
export async function runToolsWithWatcher(input: {
  calls: ToolCall[];
  tools: ToolsRouter;
  watcherMs: number;
  onLate: (out: ToolOutcome) => void;
}): Promise<CallOutcome> {
  const batch = Promise.all(input.calls.map((call) => input.tools.invoke(call)));
  batch.then((outs) => outs.forEach((out) => input.onLate(out))).catch(() => {});
  const watcher = sleep(input.watcherMs).then(() => ({ type: 'bark' as const, watcherMs: input.watcherMs }));
  const finished = batch.then((outs) => ({ type: 'done' as const, outs }));
  return Promise.race([finished, watcher]);
}

export interface ToolTurnArgs {
  calls: ToolCall[];
  tools: ToolsRouter;
  context: ContextManager;
  scheduler: Scheduler;
  trace: Trace;
  watcherMs: number;
  attempt: number;
  turnId: string;
}

export interface ToolTurnResult {
  barked: boolean;
  watcherMs: number;
  attempt: number;
  /** bark 时仍在等待真实结果的 watched 调用及其投递策略。 */
  watched: Array<{ id: string; delivery: ResultDelivery }>;
}

export async function executeToolTurn(args: ToolTurnArgs): Promise<ToolTurnResult> {
  let watcherMs = args.watcherMs;
  const watched: ToolCall[] = [];
  const detached: ToolCall[] = [];

  for (const call of args.calls) {
    const name = call.function.name;
    if (name === 'set_watcher') {
      const ms = Number(safeJson(call.function.arguments)?.ms) || 0;
      if (ms > 0) watcherMs = ms;
      args.context.commitTool(call.id, JSON.stringify({ watcher_ms: watcherMs }));
      args.trace.write('set-watcher', { tool_call_id: call.id, ms: watcherMs });
      continue;
    }
    if (deliveryOf(name) === 'ignore') detached.push(call);
    else watched.push(call);
  }

  // detached：不阻塞、不竞速，只回最小 ack；迟到/失败都只记 trace，不进对话、不打断。
  for (const call of detached) {
    void args.tools
      .invoke(call)
      .then((out) => args.trace.write('detached-done-ignored', { tool_call_id: out.tool_call_id }))
      .catch((error) =>
        args.trace.write('detached-error-ignored', {
          tool_call_id: call.id,
          detail: String((error as Error)?.message ?? error),
        }),
      );
    args.context.commitTool(call.id, JSON.stringify({ status: 'accepted' }));
  }

  const watchedMeta = watched.map((call) => ({ id: call.id, delivery: deliveryOf(call.function.name) }));
  if (watched.length === 0) return { barked: false, watcherMs, attempt: 0, watched: [] };

  const outcome = await runToolsWithWatcher({
    calls: watched,
    tools: args.tools,
    watcherMs,
    onLate: (out) => args.scheduler.pushTcrr(out, args.turnId),
  });

  if (outcome.type === 'bark') {
    const attempt = args.attempt + 1;
    // 对照实验开关：EXP2_BLIND_TIMEOUT=1 时超时占位只留最小超时信号（隐藏 attempt/原因）。
    const blind = process.env.EXP2_BLIND_TIMEOUT === '1';
    for (const call of watched) {
      // 超时占位如实记录（attempt 为任务级计数）；迟到真实结果按策略投递。
      args.context.commitTool(
        call.id,
        JSON.stringify(
          blind ? { status: 'timeout' } : { status: 'timeout', attempt, watcher_ms: watcherMs, result: 'unknown' },
        ),
      );
    }
    args.trace.bark({ watcherMs, attempt, call_ids: watched.map((call) => call.id) });
    return { barked: true, watcherMs, attempt, watched: watchedMeta };
  }

  for (const out of outcome.outs) {
    args.context.commitTool(out.tool_call_id, out.content);
    args.scheduler.pushTcrr(out, args.turnId);
    args.trace.write('tool-result', {
      tool_call_id: out.tool_call_id,
      ok: out.ok,
      content: out.content.slice(0, 160),
    });
  }
  return { barked: false, watcherMs, attempt: 0, watched: [] };
}
