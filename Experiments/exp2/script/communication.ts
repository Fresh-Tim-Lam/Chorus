import type { AgentAssemblyDeps, AgentParts, AgentSpec } from './agent-spec.ts';
import { buildAgentParts, kernelForAgent } from './agent-spec.ts';
import type { KernelResult } from './kernel-types.ts';
import { ToolsRouter } from './tools.ts';
import type { Trace } from './trace.ts';

/** 最小通信消息：投递进目标 inbox，只在目标回合边界被接收。 */
export interface AgentMessage {
  id: string;
  from: string;
  to: string;
  text: string;
  sentAt: number;
  queuedAt: number;
  receivedAt?: number;
  turn?: number;
}

export interface MessageEndpoint {
  id: string;
  deliver(message: AgentMessage): void;
}

/** 最小消息总线：只负责按 agent id 投递，不做并发控制/持久化。 */
export class MessageBus {
  endpoints = new Map<string, MessageEndpoint>();
  seq = 0;
  trace?: Trace;

  constructor(trace?: Trace) {
    this.trace = trace;
  }

  register(endpoint: MessageEndpoint): void {
    if (this.endpoints.has(endpoint.id)) throw new Error(`agent 已注册：${endpoint.id}`);
    this.endpoints.set(endpoint.id, endpoint);
  }

  send(from: string, to: string, text: string): AgentMessage {
    if (!from || !to) throw new Error('send_message 需要 from 和 to');
    if (typeof text !== 'string' || text.trim() === '') throw new Error('send_message 需要非空 text');
    const target = this.endpoints.get(to);
    if (!target) throw new Error(`未知目标 agent：${to}`);
    this.seq += 1;
    const message: AgentMessage = {
      id: `msg-${this.seq}`,
      from,
      to,
      text,
      sentAt: Date.now(),
      queuedAt: Date.now(),
    };
    this.trace?.write('message-sent', { message_id: message.id, from, to, text });
    target.deliver(message);
    return message;
  }
}

/**
 * 在现有 Kernel/Scheduler 外包一层最小回合管理：
 * - 每回合创建一个新的 Kernel 实例，复用同一 ContextManager/Scheduler/ToolsRouter/ModelClient；
 * - 收到的消息先进入 inbox，只有 runNextTurn() 开始时才注入上下文并推 CI 触发；
 * - 回合进行中（busy=true）收到的消息不会打断当前 Kernel.run()，等下一个回合边界处理。
 */
export class AgentSession implements MessageEndpoint {
  id: string;
  spec: AgentSpec;
  parts: AgentParts;
  inbox: AgentMessage[] = [];
  busy = false;
  turns = 0;
  initialDone = false;
  private bus?: MessageBus;

  constructor(spec: AgentSpec, deps: AgentAssemblyDeps, bus?: MessageBus) {
    this.id = spec.id;
    this.spec = spec;
    this.bus = bus;
    const tools = deps.tools ?? new ToolsRouter();
    if (bus) tools.register('send_message', (args) => this.handleSend(args));
    this.parts = buildAgentParts(spec, { ...deps, tools });
    bus?.register(this);
  }

  get context() {
    return this.parts.context;
  }

  get trace() {
    return this.parts.trace;
  }

  deliver(message: AgentMessage): void {
    if (message.to !== this.id) throw new Error(`消息投递目标不匹配：${message.to} != ${this.id}`);
    message.queuedAt = Date.now();
    this.inbox.push(message);
    this.parts.trace.write('message-queued', {
      message_id: message.id,
      from: message.from,
      busy: this.busy,
      inbox: this.inbox.length,
      boundary: this.busy ? 'defer-until-turn-end' : 'wait-next-turn',
    });
  }

  /** 入口回合：使用 AgentSpec.entry 触发第一轮。 */
  async runInitialTurn(): Promise<KernelResult> {
    if (this.initialDone) throw new Error(`agent ${this.id} 已执行初始回合`);
    if (this.busy) throw new Error(`agent ${this.id} 正在执行回合，拒绝并发`);
    this.parts.scheduler.pushCI(this.spec.entry.text, this.spec.entry.source ?? 'user');
    const result = await this.executeTurn(this.turns + 1);
    this.initialDone = true;
    return result;
  }

  /** 回合边界：把 inbox 中待收消息注入上下文，然后执行一轮；无消息返回 null。 */
  async runNextTurn(): Promise<KernelResult | null> {
    if (this.busy) throw new Error(`agent ${this.id} 正在执行回合，拒绝并发`);
    if (this.inbox.length === 0) return null;
    const turn = this.turns + 1;
    const received = this.inbox.splice(0);
    this.parts.trace.write('turn-boundary', {
      turn,
      inbox: received.map((m) => m.id),
      note: 'drain inbox at turn start',
    });
    for (const message of received) {
      message.receivedAt = Date.now();
      message.turn = turn;
      this.parts.context.commitUser(formatInbound(message));
      this.parts.trace.write('message-received', {
        message_id: message.id,
        from: message.from,
        turn,
        at: 'turn-boundary',
      });
    }
    const text = received.map((m) => m.text).join('\n');
    const sources = [...new Set(received.map((m) => `agent:${m.from}`))].join(',');
    this.parts.scheduler.pushCI(text, sources);
    return this.executeTurn(turn);
  }

  private async executeTurn(turn: number): Promise<KernelResult> {
    if (this.busy) throw new Error(`agent ${this.id} 正在执行回合，拒绝并发`);
    this.busy = true;
    try {
      const kernel = kernelForAgent(this.spec, this.parts);
      const result = await kernel.run();
      this.turns = turn;
      this.busy = false;
      this.parts.trace.write('turn-end', { turn, finish: result.finish, inbox: this.inbox.length });
      return result;
    } catch (error) {
      this.busy = false;
      throw error;
    }
  }

  private handleSend(args: Record<string, unknown>): Record<string, unknown> {
    if (!this.bus) throw new Error(`agent ${this.id} 未接入 MessageBus`);
    const to = String(args.to ?? '');
    const text = String(args.text ?? '');
    const message = this.bus.send(this.id, to, text);
    return { ok: true, message_id: message.id, from: this.id, to, queued: true };
  }
}

export function formatInbound(message: AgentMessage): string {
  return `[message ${message.id} from ${message.from} to ${message.to}] ${message.text}`;
}
