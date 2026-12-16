import type { FrontendSink, ModelClient, State, ToolSchema } from './types.ts';
import type { Scheduler } from './scheduler.ts';
import type { ContextManager } from './context.ts';
import type { ToolsRouter } from './tools.ts';
import type { Trace } from './trace.ts';

/** 内核依赖：模型服务、工具路由、上下文、trace、调度器、前端。 */
export interface KernelDeps {
  model: ModelClient;
  tools: ToolsRouter;
  context: ContextManager;
  trace: Trace;
  scheduler: Scheduler;
  frontend: FrontendSink;
  toolSchemas: ToolSchema[];
  defaultWatcherMs?: number;
  maxRetry?: number;
  modelTimeoutMs?: number;
  maxRounds?: number;
}

/** 一次运行的结果摘要（写入 runs.jsonl）。 */
export interface KernelResult {
  scenario: string;
  transitions: number;
  rounds: number;
  totals: { prompt: number; completion: number; total: number };
  finish: string;
  finalState: State;
}
