import type {
  Decision,
  ErrEvent,
  FrontendSink,
  ModelClient,
  ModelResult,
  ResultDelivery,
  State,
  ToolCall,
  ToolSchema,
  Usage,
} from './types.ts';
import type { Scheduler } from './scheduler.ts';
import type { ContextManager } from './context.ts';
import type { ToolsRouter } from './tools.ts';
import type { Trace } from './trace.ts';
import type { KernelDeps, KernelResult } from './kernel-types.ts';
import { isObjectArgs } from './util.ts';
import { decideLate, errEventFrom } from './kernel-helpers.ts';
import { executeToolTurn } from './call.ts';

const DEFAULT_WATCHER_MS = 5000;
const MAX_RETRY = 2;
const MODEL_TIMEOUT_MS = 20000;
const MAX_ROUNDS = 8;

/**
 * 状态机内核：5 状态，状态转移为实线语义。
 * PENDING → REQUEST → WAIT → CALL / PROCESS → PENDING。
 * queue ↔ 内核的两条腿由 Scheduler 提供（发送下一个事件 / 状态探针）。
 */
export class Kernel {
  state: State = 'PENDING';
  finished = false;

  model: ModelClient;
  tools: ToolsRouter;
  context: ContextManager;
  trace: Trace;
  scheduler: Scheduler;
  frontend: FrontendSink;
  toolSchemas: ToolSchema[];
  defaultWatcherMs: number;
  maxRetry: number;
  modelTimeoutMs: number;
  maxRounds: number;

  inflight: Promise<ModelResult> | null = null;
  timer: ReturnType<typeof setTimeout> | null = null;
  resendFromInterrupt = false;
  activeToolCalls: ToolCall[] = [];
  /** 已超时、仍在等待真实结果（迟到 TCRR）的调用 id → 投递策略。 */
  pendingLate = new Map<string, ResultDelivery>();
  /** 待注入的 harness 通告（user 角色），在 REQUEST 入口 rollback 之后追加。 */
  pendingNotices: string[] = [];
  barkAttempts = 0;
  finalContent = '';
  lastReasoning: string | undefined;
  errPayload: ErrEvent | null = null;
  truncated = false;
  retries = 0;
  round = 0;
  transitions = 0;
  totals = { prompt: 0, completion: 0, total: 0 };

  constructor(deps: KernelDeps) {
    this.model = deps.model;
    this.tools = deps.tools;
    this.context = deps.context;
    this.trace = deps.trace;
    this.scheduler = deps.scheduler;
    this.frontend = deps.frontend;
    this.toolSchemas = deps.toolSchemas;
    this.defaultWatcherMs = deps.defaultWatcherMs ?? DEFAULT_WATCHER_MS;
    this.maxRetry = deps.maxRetry ?? MAX_RETRY;
    this.modelTimeoutMs = deps.modelTimeoutMs ?? MODEL_TIMEOUT_MS;
    this.maxRounds = deps.maxRounds ?? MAX_ROUNDS;
  }

  async run(): Promise<KernelResult> {
    while (!this.finished) {
      switch (this.state) {
        case 'PENDING':
          this.onPending();
          break;
        case 'REQUEST':
          await this.onRequest();
          break;
        case 'WAIT':
          await this.onWait();
          break;
        case 'CALL':
          await this.onCall();
          break;
        case 'PROCESS':
          this.onProcess();
          break;
      }
    }
    this.trace.write('end', { totals: this.totals, rounds: this.round, finalState: this.state });
    return {
      scenario: this.trace.scenario,
      transitions: this.transitions,
      rounds: this.round,
      totals: this.totals,
      finish: this.errPayload ? `err:${this.errPayload.reason}` : this.truncated ? 'length' : 'stop',
      finalState: this.state,
    };
  }

  move(to: State, via: string, detail?: Record<string, unknown>): void {
    this.trace.transition(this.state, to, via, detail);
    if (this.state === 'WAIT' && to !== 'WAIT' && this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.state = to;
    this.transitions += 1;
  }

  /** PENDING（终态）：消费 CI / TCRR / ERR；无事件则结束。 */
  private onPending(): void {
    const ev = this.scheduler.nextEvent();
    if (!ev) {
      this.finished = true;
      return;
    }
    this.trace.write('event-consume', { at: 'PENDING', kind: ev.kind, id: ev.id });
    if (ev.kind === 'ERR') {
      this.errPayload = ev;
      this.move('PROCESS', 'err-event');
      return;
    }
    this.move('REQUEST', `new-${ev.kind}`);
  }

  /** REQUEST（相 1 · 发送）：注入上下文 → 发出请求 → 转 WAIT。 */
  private async onRequest(): Promise<void> {
    if (this.resendFromInterrupt) {
      this.context.rollback(); // 丢弃旧 request 记录（幂等）
      this.resendFromInterrupt = false;
    }
    for (const notice of this.pendingNotices) this.context.commitUser(notice);
    this.pendingNotices = [];
    const drained = this.scheduler.drainHigh();
    if (drained.length > 0) this.trace.write('request-trigger', { kinds: drained.map((e) => e.kind) });

    this.round += 1;
    if (this.round > this.maxRounds) {
      this.truncated = true;
      this.finalContent = `（达到最大轮数 ${this.maxRounds}，强制收口）`;
      this.move('PROCESS', 'round-guard');
      return;
    }

    const messages = this.context.inject();
    this.trace.write('request', { round: this.round, messageCount: messages.length });
    const controller = new AbortController();
    this.timer = setTimeout(() => controller.abort(), this.modelTimeoutMs);
    this.inflight = this.model.chat({ messages, tools: this.toolSchemas }, controller.signal);
    this.move('WAIT', 'sent');
  }

  /** WAIT（相 2 · 等待）：竞速 响应 / 传输错误 / 状态探针；在 WAIT 内按 finish_reason 收口。 */
  private async onWait(): Promise<void> {
    for (;;) {
      const decision = await this.race();

      if (decision.type === 'probe') {
        const ev = this.scheduler.consumeHigh();
        if (ev && ev.kind === 'TCRR' && this.pendingLate.has(ev.tool_call_id)) {
          const action = decideLate(this.pendingLate.get(ev.tool_call_id), ev.tool_call_id, ev.content);
          this.pendingLate.delete(ev.tool_call_id);
          if (action.kind === 'fresh') {
            // fresh：不改写历史，追加 user 通告并打断重发，模型明确知道这是"新的"
            this.pendingNotices.push(action.notice);
            this.trace.write('late-tcrr-fresh', { tool_call_id: ev.tool_call_id });
            this.resendFromInterrupt = true;
            this.move('REQUEST', 'probe:late-tcrr', { tool_call_id: ev.tool_call_id });
            return;
          }
          // refresh：就地改写占位（记忆焕新），不打断，继续等响应
          this.context.replaceToolResult(ev.tool_call_id, ev.content);
          this.trace.write('late-tcrr-refresh', { tool_call_id: ev.tool_call_id });
          continue;
        }
        // 非本轮 / ignore（已丢弃）/ 已结算：丢弃，继续等待
        this.trace.write('stale-tcrr-drop', { kind: ev?.kind, tool_call_id: (ev as { tool_call_id?: string })?.tool_call_id });
        continue;
      }

      if (decision.type === 'error') {
        this.handleRetryOrFail(errEventFrom(decision.error));
        return;
      }

      const result = decision.result;
      this.accumulate(result.usage);
      this.retries = 0;
      this.lastReasoning = result.reasoning;
      this.trace.write('response', {
        round: this.round,
        finish: result.finish_reason,
        hasToolCalls: Boolean(result.tool_calls?.length),
        content: (result.content ?? '').slice(0, 240),
        usage: result.usage,
      });

      if (result.finish_reason === 'tool_calls' && result.tool_calls && result.tool_calls.length > 0) {
        if (!result.tool_calls.every((c) => isObjectArgs(c.function.arguments))) {
          this.handleRetryOrFail(errEventFrom(Object.assign(new Error('tool_call arguments JSON 残缺'), { reason: 'length' })));
          return;
        }
        this.activeToolCalls = result.tool_calls;
        this.context.commitAssistant(result.content ?? null, result.tool_calls);
        this.move('CALL', 'tool_calls');
        return;
      }

      if (result.finish_reason === 'length') {
        this.truncated = true;
        this.finalContent = result.content ?? '';
        this.move('PROCESS', 'length');
        return;
      }

      this.finalContent = result.content ?? '';
      this.move('PROCESS', 'content');
      return;
    }
  }

  /** CALL：委托 executeToolTurn；超时走快通道，超时调用写 timeout 结果并等迟到真实结果。 */
  private async onCall(): Promise<void> {
    const res = await executeToolTurn({
      calls: this.activeToolCalls,
      tools: this.tools,
      context: this.context,
      scheduler: this.scheduler,
      trace: this.trace,
      watcherMs: this.defaultWatcherMs,
      attempt: this.barkAttempts,
      turnId: String(this.round),
    });
    this.activeToolCalls = [];
    if (res.barked) {
      this.barkAttempts = res.attempt;
      for (const w of res.watched) this.pendingLate.set(w.id, w.delivery);
      this.move('REQUEST', 'watcher-bark', { attempt: res.attempt });
      return;
    }
    this.barkAttempts = 0;
    this.move('REQUEST', 'tools-done');
  }

  /** PROCESS：写回上下文 → 推前端 → 回 PENDING（注入已在 REQUEST 完成）。 */
  private onProcess(): void {
    if (this.errPayload) {
      this.trace.write('process-error', { reason: this.errPayload.reason, detail: this.errPayload.detail });
    } else {
      const content = this.finalContent ?? '';
      this.context.commitAssistant(content);
      this.frontend.push({ role: 'assistant', content, reasoning: this.lastReasoning });
      this.trace.write('process', { content: content.slice(0, 240), truncated: this.truncated });
    }
    this.move('PENDING', 'processed');
  }

  private race(): Promise<Decision> {
    const inflight = this.inflight as Promise<ModelResult>;
    const resp: Promise<Decision> = inflight
      .then((result) => ({ type: 'response', result }) as Decision)
      .catch((error) => ({ type: 'error', error }) as Decision);
    const probe: Promise<Decision> = this.scheduler.waitHigh().then((event) => ({ type: 'probe', event }) as Decision);
    return Promise.race([resp, probe]);
  }

  /** 重试计数器：防「超时 → 重试 → 再超时」死循环；超阈值切 ERR。 */
  private handleRetryOrFail(err: ErrEvent): void {
    this.retries += 1;
    if (this.retries <= this.maxRetry) {
      this.trace.write('retry', { count: this.retries, reason: err.reason, detail: err.detail });
      this.resendFromInterrupt = true;
      this.move('REQUEST', `retry-${err.reason}`);
      return;
    }
    this.trace.write('give-up', { count: this.retries, reason: err.reason, detail: err.detail });
    this.errPayload = err;
    this.move('PROCESS', `error-${err.reason}`);
  }

  private accumulate(usage: Usage | undefined): void {
    this.totals.prompt += usage?.prompt_tokens ?? 0;
    this.totals.completion += usage?.completion_tokens ?? 0;
    this.totals.total += usage?.total_tokens ?? 0;
  }
}
