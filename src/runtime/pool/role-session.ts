/**
 * D28 单角色 session：每个 roster 角色使用独立 sessionFile，通过 DshRuntime 创建。
 *
 * provider/model 由调用方显式提供，避免在此硬编码当前插件不支持的模型；
 * read-only env、密钥脱敏与 ELECTRON_RUN_AS_NODE 全部沿用 DshRuntime/runtime-env，
 * 本文件不复制这些策略，也不直接调用真实 SDK。
 */
import path from 'node:path';
import { DshRuntime, type HarnessFactory } from '../session/dsh-runtime.js';
import { OpenAiCompatRuntime } from '../session/openai-compat-runtime.js';
import type { RoleDefinition } from './roles.js';

const SAFE_ROLE_ID = /^[a-z0-9][a-z0-9-]*$/;

export interface RoleSessionOptions {
  repoRoot: string;
  role: RoleDefinition;
  provider: string;
  model: string;
  harnessFactory?: HarnessFactory;
  env?: NodeJS.ProcessEnv;
  now?: () => number;
  electronHost?: boolean;
  maxTokens?: number;
  timeoutMs?: number;
  dshHome?: string;
}

export interface RoleSession {
  readonly role: RoleDefinition;
  readonly runtime: DshRuntime | OpenAiCompatRuntime;
  readonly sessionFile: string;
  getInfo(): ReturnType<DshRuntime['getInfo']>;
  close(): Promise<void>;
}

/** 角色 session 文件：`.chorus/runtime/<role>-session.json`，路径只由已校验 role id 组成。 */
export function roleSessionRelativeFile(roleId: string): string {
  if (!SAFE_ROLE_ID.test(roleId)) {
    throw new Error(`unsafe role id for session file: ${roleId}`);
  }
  return path.posix.join('.chorus', 'runtime', `${roleId}-session.json`);
}

/** 创建一个角色的 runtime 适配器；不启动 harness，不调用真实 DSH。 */
export function createRoleSession(options: RoleSessionOptions): RoleSession {
  if (options.provider.trim() === '' || options.model.trim() === '') {
    throw new Error('role session requires explicit provider and model');
  }
  const sessionFile = roleSessionRelativeFile(options.role.id);
  const runtime = options.provider === 'tencent-tokenhub' || options.provider === 'openai-compatible'
    ? new OpenAiCompatRuntime({
      repoRoot: options.repoRoot, model: options.model, env: options.env, now: options.now,
      sessionFile, maxTokens: options.maxTokens, timeoutMs: options.timeoutMs,
    })
    : new DshRuntime({
      repoRoot: options.repoRoot, dshHome: options.dshHome, provider: options.provider, model: options.model,
      env: options.env, now: options.now, harnessFactory: options.harnessFactory, electronHost: options.electronHost,
      sessionFile, maxTokens: options.maxTokens, timeoutMs: options.timeoutMs,
    });
  return {
    role: options.role,
    runtime,
    sessionFile: runtime.sessionFile,
    getInfo: () => runtime.getInfo(),
    close: () => runtime.close(),
  };
}
