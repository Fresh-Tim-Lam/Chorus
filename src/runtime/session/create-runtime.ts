/** Provider 感知的 LeadRuntime 工厂；配置来自 .chorus/runtime.json，只在运行时读取。 */
import path from 'node:path';
import { loadRuntimeConfig } from '../../config/runtime.js';
import { DshRuntime, type DshRuntimeOptions, type LeadRuntime } from './dsh-runtime.js';
import { OpenAiCompatRuntime, type OpenAiCompatRuntimeOptions } from './openai-compat-runtime.js';

export interface CreateRuntimeOptions {
  sessionFile?: string;
  maxTokens?: number;
  dshHome?: string;
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

export function createRuntime(repoRoot: string, options: CreateRuntimeOptions = {}): LeadRuntime {
  let config;
  try { config = loadRuntimeConfig(path.join(repoRoot, '.chorus', 'runtime.json')); }
  catch { return new DshRuntime({ repoRoot, sessionFile: options.sessionFile, maxTokens: options.maxTokens, env: options.env, now: options.now }); }
  const provider = config.defaults.provider;
  if (provider === 'tencent-tokenhub' || provider === 'openai-compatible') {
    const params: OpenAiCompatRuntimeOptions = {
      repoRoot, model: config.defaults.model,
      maxTokens: options.maxTokens ?? config.defaults.max_output_tokens,
      sessionFile: options.sessionFile ?? '.chorus/runtime/openai-compat-session.json',
      env: options.env, fetchImpl: options.fetchImpl, now: options.now,
    };
    return new OpenAiCompatRuntime(params);
  }
  const params: DshRuntimeOptions = {
    repoRoot, provider, model: config.defaults.model,
    sessionFile: options.sessionFile, dshHome: options.dshHome,
    maxTokens: options.maxTokens, env: options.env, now: options.now,
  };
  return new DshRuntime(params);
}
