/**
 * 事件契约 + 内核/外围共享类型。
 * 该模块只声明类型，scheduler 与 fsm 共同 import，不属于运行时组件。
 */

/** 内核 5 状态；PENDING 为终态（仅被新事件重启）。 */
export type State = 'PENDING' | 'REQUEST' | 'WAIT' | 'CALL' | 'PROCESS';

export type EventKind = 'CI' | 'TCRR' | 'ERR';
/** ERR 的成因：模型服务异常四类。 */
export type ErrReason = 'http' | 'timeout' | 'network' | 'length';
export type FinishReason = 'stop' | 'tool_calls' | 'length';

/** 工具结果的投递语义：fresh=必须新鲜处理 / refresh=只刷新记忆 / ignore=不负责（fire-and-forget）。 */
export type ResultDelivery = 'fresh' | 'refresh' | 'ignore';

/** CI：正文输入（原子性）。来源不限用户：前端 / 程序注入 / 外部系统 / 定时任务。 */
export interface CIEvent {
  kind: 'CI';
  id: string;
  ts: number;
  text: string;
  source: string;
}

/** TCRR：工具调用结果返回。可能迟到，迟到时会打断 WAIT。 */
export interface TCRREvent {
  kind: 'TCRR';
  id: string;
  ts: number;
  tool_call_id: string;
  ok: boolean;
  content: string;
  /** 归属轮次，用于回放与「非本轮返回」判定。 */
  turn_id?: string;
}

/** ERR：模型服务异常（HTTP / 超时 / 断网 / length）。 */
export interface ErrEvent {
  kind: 'ERR';
  id: string;
  ts: number;
  reason: ErrReason;
  detail: string;
}

export type ChorusEvent = CIEvent | TCRREvent | ErrEvent;

/** 工具调用（OpenAI 形态）。 */
export interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

export interface ToolSchema {
  type: 'function';
  function: { name: string; description: string; parameters: Record<string, unknown> };
}

/** ToolsRouter 的单次执行结果。 */
export interface ToolOutcome {
  tool_call_id: string;
  ok: boolean;
  content: string;
}

/** 上下文消息（OpenAI Chat 形态）。 */
export type Message =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string | null; tool_calls?: ToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string };

export interface Usage {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
}

export interface ModelRequest {
  messages: Message[];
  tools: ToolSchema[];
}

export interface ModelResult {
  finish_reason: FinishReason;
  content: string | null;
  tool_calls?: ToolCall[];
  reasoning?: string;
  usage?: Usage;
}

/** Model Server：无状态，每次请求独立完成。 */
export interface ModelClient {
  chat(req: ModelRequest, signal?: AbortSignal): Promise<ModelResult>;
}

/** 前端展示（只被 PROCESS 推送，另读 CI 队列展示输入顺序）。 */
export interface FrontendSink {
  push(item: { role: 'assistant'; content: string; reasoning?: string }): void;
}

/** WAIT 内一次竞速的裁决：响应 / 传输错误 / 状态探针打断。 */
export type Decision =
  | { type: 'response'; result: ModelResult }
  | { type: 'error'; error: unknown }
  | { type: 'probe'; event: ChorusEvent };
