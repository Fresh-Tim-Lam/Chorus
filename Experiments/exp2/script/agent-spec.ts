import path from 'node:path';
import { ContextManager } from './context.ts';
import { Kernel } from './fsm.ts';
import type { KernelResult } from './kernel-types.ts';
import { RealModelClient, ScriptedModelClient, type ScriptedStep } from './model.ts';
import { Scheduler } from './scheduler.ts';
import { Trace } from './trace.ts';
import { ToolsRouter, schemasFor } from './tools.ts';
import type { FrontendSink, ModelClient, ToolSchema } from './types.ts';

/** 最小 AgentSpec：定义单个 agent 的身份/职责、上下文 seed、工具绑定、模型参数与消息入口。 */
export type AgentModelSpec =
  | { kind: 'openai-chat'; name: string; baseUrl: string }
  | { kind: 'scripted'; name: string; label: string; steps: ScriptedStep[] };

export interface AgentSpec {
  id: string;
  role: string;
  duty: string;
  seed: { system: string; user: string };
  /** 下发给模型的工具 schema 绑定（schemasFor 的名字列表）。 */
  tools: string[];
  model: AgentModelSpec;
  /** 消息入口：作为 CI 事件进入 Scheduler；实际内容由 seed.user/后续通信提供。 */
  entry: { text: string; source?: string };
  runtime?: {
    defaultWatcherMs?: number;
    maxRetry?: number;
    modelTimeoutMs?: number;
    maxRounds?: number;
  };
}

/** 装配所需的外围注入（密钥只通过 apiKey 传入，不写进 spec）。 */
export interface AgentAssemblyDeps {
  rawDir: string;
  traceDir: string;
  frontend: FrontendSink;
  apiKey?: string;
  tools?: ToolsRouter;
}

export interface AgentParts {
  spec: AgentSpec;
  scheduler: Scheduler;
  context: ContextManager;
  tools: ToolsRouter;
  model: ModelClient;
  trace: Trace;
  frontend: FrontendSink;
  toolSchemas: ToolSchema[];
}

export function buildModel(spec: AgentSpec, deps: AgentAssemblyDeps): ModelClient {
  if (spec.model.kind === 'scripted') {
    return new ScriptedModelClient(spec.model.steps, spec.model.label, deps.rawDir);
  }
  if (!deps.apiKey) throw new Error(`agent ${spec.id}: apiKey required for openai-chat model`);
  return new RealModelClient({
    baseUrl: spec.model.baseUrl,
    model: spec.model.name,
    apiKey: deps.apiKey,
    rawDir: deps.rawDir,
  });
}

/** 只创建外围组件与上下文 seed；不创建 Kernel、不推入口事件，供单轮/多轮复用。 */
export function buildAgentParts(spec: AgentSpec, deps: AgentAssemblyDeps): AgentParts {
  const trace = new Trace(path.join(deps.traceDir, `${spec.id}.jsonl`), spec.id);
  const scheduler = new Scheduler();
  const context = new ContextManager();
  context.seed(spec.seed.system, spec.seed.user);
  const tools = deps.tools ?? new ToolsRouter();
  const model = buildModel(spec, deps);
  return {
    spec,
    scheduler,
    context,
    tools,
    model,
    trace,
    frontend: deps.frontend,
    toolSchemas: schemasFor(spec.tools),
  };
}

/** 用同一套 KernelDeps 边界把 AgentParts 接回现生命壳；不改变 Kernel/Scheduler。 */
export function kernelForAgent(spec: AgentSpec, parts: AgentParts): Kernel {
  return new Kernel({
    model: parts.model,
    tools: parts.tools,
    context: parts.context,
    trace: parts.trace,
    scheduler: parts.scheduler,
    frontend: parts.frontend,
    toolSchemas: parts.toolSchemas,
    ...(spec.runtime ?? {}),
  });
}

/** 单 agent 场景装配：创建组件、接 Kernel、把 spec.entry 作为 CI 入队。 */
export function assembleAgent(spec: AgentSpec, deps: AgentAssemblyDeps): AgentParts & { kernel: Kernel } {
  const parts = buildAgentParts(spec, deps);
  const kernel = kernelForAgent(spec, parts);
  parts.scheduler.pushCI(spec.entry.text, spec.entry.source ?? 'user');
  return { ...parts, kernel };
}

export async function runAgentSpec(
  spec: AgentSpec,
  deps: AgentAssemblyDeps,
): Promise<{ context: ContextManager; result: KernelResult; trace: Trace; kernel: Kernel }> {
  const assembled = assembleAgent(spec, deps);
  const result = await assembled.kernel.run();
  return { context: assembled.context, result, trace: assembled.trace, kernel: assembled.kernel };
}
