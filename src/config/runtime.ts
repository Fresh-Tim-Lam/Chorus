/**
 * 运行时资源预算/实验档位的加载与校验（N1）。
 *
 * 单一事实源：`.chorus/runtime.json`。本模块只读、不写；非法配置 fail loud。
 * 资源字段用于 N0/N1 的 DSH SDK worker：reasoning_effort、max_output_tokens、
 * 轮次/工具/墙钟上限，以及实验档位的并发与预算。
 */
import { readFileSync } from 'node:fs';

export interface RuntimeContextBudget {
  compaction: boolean;
  input_budget_tokens: number;
  note?: string;
}

export interface RuntimeDefaults {
  profile: string;
  provider: string;
  model: string;
  reasoning_effort: 'off' | 'low' | 'high' | 'max';
  max_output_tokens: number;
  max_turns_per_task: number;
  max_tool_calls_per_task: number;
  task_wall_timeout_ms: number;
  context: RuntimeContextBudget;
}

export interface RuntimeLimits {
  max_agents: number;
  max_concurrent_turns: number;
  max_total_tokens: number;
  max_wall_time_ms: number;
}

export type WorkerKind = 'fake' | 'dsh';

export interface RuntimeProfile {
  worker: WorkerKind;
  seed?: number;
  runs?: number;
  agents: number;
  reasoning_effort?: 'off' | 'low' | 'high' | 'max';
  max_output_tokens?: number;
  tasks?: string[] | 'all';
  token_budget?: number;
  wall_time_ms?: number;
}

export interface RuntimeConfig {
  schema_version: string;
  defaults: RuntimeDefaults;
  limits: RuntimeLimits;
  profiles: Record<string, RuntimeProfile>;
}

function assertPositiveInteger(value: unknown, field: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new Error(`runtime config: ${field} must be a positive integer`);
  }
}

function assertReasoningEffort(value: unknown, field: string): asserts value is RuntimeDefaults['reasoning_effort'] {
  if (value !== 'off' && value !== 'low' && value !== 'high' && value !== 'max') {
    throw new Error(`runtime config: ${field} must be one of off|low|high|max`);
  }
}

/** 校验并返回配置；任何非法字段都抛错（不静默回退默认值）。 */
export function parseRuntimeConfig(raw: unknown): RuntimeConfig {
  if (!raw || typeof raw !== 'object') throw new Error('runtime config: root must be an object');
  const cfg = raw as RuntimeConfig;
  if (typeof cfg.schema_version !== 'string' || !cfg.schema_version.startsWith('chorus/runtime/')) {
    throw new Error('runtime config: schema_version must be chorus/runtime/v1');
  }
  const d = cfg.defaults;
  if (!d || typeof d !== 'object') throw new Error('runtime config: defaults missing');
  for (const field of ['profile', 'provider', 'model'] as const) {
    if (typeof d[field] !== 'string' || d[field].length === 0) {
      throw new Error(`runtime config: defaults.${field} must be a non-empty string`);
    }
  }
  assertReasoningEffort(d.reasoning_effort, 'defaults.reasoning_effort');
  assertPositiveInteger(d.max_output_tokens, 'defaults.max_output_tokens');
  assertPositiveInteger(d.max_turns_per_task, 'defaults.max_turns_per_task');
  assertPositiveInteger(d.max_tool_calls_per_task, 'defaults.max_tool_calls_per_task');
  assertPositiveInteger(d.task_wall_timeout_ms, 'defaults.task_wall_timeout_ms');
  if (!d.context || typeof d.context !== 'object') throw new Error('runtime config: defaults.context missing');
  assertPositiveInteger(d.context.input_budget_tokens, 'defaults.context.input_budget_tokens');

  const limits = cfg.limits;
  for (const field of ['max_agents', 'max_concurrent_turns', 'max_total_tokens', 'max_wall_time_ms'] as const) {
    assertPositiveInteger(limits[field], `limits.${field}`);
  }

  for (const [name, profile] of Object.entries(cfg.profiles)) {
    if (profile.worker !== 'fake' && profile.worker !== 'dsh') {
      throw new Error(`runtime config: profiles.${name}.worker must be fake|dsh`);
    }
    assertPositiveInteger(profile.agents, `profiles.${name}.agents`);
    if (profile.reasoning_effort !== undefined) {
      assertReasoningEffort(profile.reasoning_effort, `profiles.${name}.reasoning_effort`);
    }
    if (profile.max_output_tokens !== undefined) {
      assertPositiveInteger(profile.max_output_tokens, `profiles.${name}.max_output_tokens`);
    }
    if (profile.runs !== undefined) assertPositiveInteger(profile.runs, `profiles.${name}.runs`);
    if (profile.seed !== undefined && !Number.isInteger(profile.seed)) {
      throw new Error(`runtime config: profiles.${name}.seed must be an integer`);
    }
    if (profile.token_budget !== undefined) assertPositiveInteger(profile.token_budget, `profiles.${name}.token_budget`);
    if (profile.wall_time_ms !== undefined) assertPositiveInteger(profile.wall_time_ms, `profiles.${name}.wall_time_ms`);
  }
  return cfg;
}

/** 从磁盘读取并校验 `.chorus/runtime.json`（或自定义路径）。 */
export function loadRuntimeConfig(path = '.chorus/runtime.json'): RuntimeConfig {
  return parseRuntimeConfig(JSON.parse(readFileSync(path, 'utf8')));
}

/** 按档位合并 defaults（档位未覆盖的字段继承 defaults）。 */
export function resolveProfile(config: RuntimeConfig, name: string): RuntimeDefaults & RuntimeProfile {
  const profile = config.profiles[name];
  if (!profile) throw new Error(`runtime config: unknown profile ${name}`);
  return { ...config.defaults, ...profile };
}
