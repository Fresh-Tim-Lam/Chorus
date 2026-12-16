import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { ErrReason, FinishReason, ModelClient, ModelRequest, ModelResult, ToolCall } from './types.ts';
import { sleep } from './util.ts';

interface RawChoice {
  finish_reason?: string | null;
  message?: { content?: string | null; tool_calls?: ToolCall[]; reasoning_content?: string };
}
interface RawResponse {
  choices?: RawChoice[];
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
}

/** Model Server 的真实客户端：无状态，每次请求独立完成；请求/响应原样落盘。 */
export class RealModelClient {
  baseUrl: string;
  model: string;
  apiKey: string;
  rawDir: string;
  counter = 0;

  constructor(opts: { baseUrl: string; model: string; apiKey: string; rawDir: string }) {
    this.baseUrl = opts.baseUrl;
    this.model = opts.model;
    this.apiKey = opts.apiKey;
    this.rawDir = opts.rawDir;
  }

  async chat(req: ModelRequest, signal?: AbortSignal): Promise<ModelResult> {
    this.counter += 1;
    const tag = String(this.counter).padStart(2, '0');
    const body = JSON.stringify(
      { model: this.model, messages: req.messages, tools: req.tools, tool_choice: 'auto', stream: false },
      null,
      2,
    );
    mkdirSync(this.rawDir, { recursive: true });
    writeFileSync(path.join(this.rawDir, `${tag}-request.json`), `${body}\n`);

    let text: string;
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: { authorization: `Bearer ${this.apiKey}`, 'content-type': 'application/json' },
        body,
        signal,
      });
      text = await response.text();
      writeFileSync(path.join(this.rawDir, `${tag}-response.json`), `${pretty(text)}\n`);
      if (!response.ok) throw withReason(new Error(`HTTP ${response.status}: ${text.slice(0, 800)}`), 'http');
    } catch (error) {
      if (isAbort(error)) throw withReason(new Error('model request aborted/timeout'), 'timeout');
      if ((error as { reason?: ErrReason })?.reason) throw error;
      throw withReason(error as Error, 'network');
    }

    let json: RawResponse;
    try {
      json = JSON.parse(text) as RawResponse;
    } catch {
      throw withReason(new Error('response is not JSON'), 'network');
    }
    const choice = json.choices?.[0];
    const message = choice?.message;
    return {
      finish_reason: normalizeFinish(choice?.finish_reason, message?.tool_calls),
      content: message?.content ?? null,
      tool_calls: message?.tool_calls,
      reasoning: message?.reasoning_content,
      usage: json.usage,
    };
  }
}

export interface ScriptedStep {
  delayMs?: number;
  reply?: ModelResult;
  error?: { reason: ErrReason; detail: string };
}

/** 脚本化模型：给状态机的异常/打断路径提供确定性输入；同样把请求/响应落盘到 raw。 */
export class ScriptedModelClient {
  steps: ScriptedStep[];
  label: string;
  rawDir?: string;
  counter = 0;

  constructor(steps: ScriptedStep[], label = 'scripted', rawDir?: string) {
    this.steps = steps;
    this.label = label;
    this.rawDir = rawDir;
  }

  async chat(req: ModelRequest, signal?: AbortSignal): Promise<ModelResult> {
    this.counter += 1;
    const tag = String(this.counter).padStart(2, '0');
    if (this.rawDir) {
      mkdirSync(this.rawDir, { recursive: true });
      writeFileSync(
        path.join(this.rawDir, `${tag}-request.json`),
        `${JSON.stringify({ model: `scripted:${this.label}`, messages: req.messages, tools: req.tools }, null, 2)}\n`,
      );
    }

    const step = this.steps.shift();
    if (!step) throw withReason(new Error('scripted model exhausted'), 'http');
    if (step.delayMs && step.delayMs > 0) await sleep(step.delayMs);
    if (signal?.aborted) throw withReason(new Error('aborted'), 'timeout');

    if (step.error) {
      if (this.rawDir) writeFileSync(path.join(this.rawDir, `${tag}-response.json`), `${JSON.stringify({ error: step.error }, null, 2)}\n`);
      throw withReason(new Error(step.error.detail), step.error.reason);
    }
    if (this.rawDir) writeFileSync(path.join(this.rawDir, `${tag}-response.json`), `${JSON.stringify(step.reply, null, 2)}\n`);
    return step.reply as ModelResult;
  }
}

function normalizeFinish(finish: string | null | undefined, toolCalls?: ToolCall[]): FinishReason {
  if (toolCalls && toolCalls.length > 0) return 'tool_calls';
  if (finish === 'length') return 'length';
  return 'stop';
}

/** 落盘前美化：能解析就缩进，解析不了（错误页 / SSE）原样保留。 */
function pretty(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

function withReason(error: Error, reason: ErrReason): Error {
  return Object.assign(error, { reason });
}

function isAbort(error: unknown): boolean {
  return (error as { name?: string })?.name === 'AbortError';
}

export type { ModelClient };
