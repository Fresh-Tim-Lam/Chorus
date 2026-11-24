/**
 * 生产切片 runtime 工厂：把 D28 角色池和 Pre-Read Gate 接到 S3-3c 单 worker 切片。
 * 只创建工厂；不启动 harness、不发网络请求。provider/model 来自 .chorus/runtime.json。
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { loadRuntimeConfig } from '../../config/runtime.js';
import { createRoleSession } from '../../runtime/pool/role-session.js';
import { DSH_LEAD_DEFAULTS, type HarnessFactory } from '../../runtime/session/dsh-runtime.js';
import type { SliceRuntimeFactories } from '../../runtime/slice/runtime-slice.js';
import type { WorkerPrereadContext } from '../../runtime/slice/worker-prompt.js';
import { appendPrereadEvidence, evaluatePreread } from '../pre-read/gate-runtime.js';

export function createDefaultSliceFactories(repoRoot: string, harnessFactory?: HarnessFactory, env?: NodeJS.ProcessEnv): SliceRuntimeFactories {
  const rootDir = path.resolve(repoRoot);
  const configPath = path.join(rootDir, '.chorus', 'runtime.json');
  let provider = DSH_LEAD_DEFAULTS.provider;
  let model = DSH_LEAD_DEFAULTS.model;
  let maxTokens = DSH_LEAD_DEFAULTS.maxTokens;
  let timeoutMs = DSH_LEAD_DEFAULTS.timeoutMs;
  if (existsSync(configPath)) {
    const config = loadRuntimeConfig(configPath);
    provider = config.defaults.provider;
    model = config.defaults.model;
    maxTokens = config.defaults.max_output_tokens;
    timeoutMs = config.defaults.task_wall_timeout_ms;
  }
  const workspaceFile = path.join(rootDir, '.chorus', 'workspace.json');
  let roleIds = ['lead', 'dev-implementer', 'dev-reviewer'];
  if (existsSync(workspaceFile)) {
    try {
      const raw = JSON.parse(readFileSync(workspaceFile, 'utf8')) as { taskTeams?: Array<{ id?: string; status?: string; members?: unknown }> };
      const active = raw.taskTeams?.find((team) => team.id === 'chorus-dev' && team.status === 'active');
      if (Array.isArray(active?.members) && active.members.length) roleIds = active.members.filter((id): id is string => typeof id === 'string');
    } catch { /* 配置损坏时回退最小 roster */ }
  }
  const roles = new Map(roleIds.map((id) => [id, { id, name: id, role: id, domain: 'runtime', status: 'migrating' as const, writeScopes: [] as string[], source: 'chorus-dev-active', memoryCardPath: null }]));
  const runtimeForRole = (roleId: string, tokens = maxTokens) => {
    const role = roles.get(roleId);
    if (!role) throw new Error(`role ${roleId} is unknown in frozen roster`);
    return createRoleSession({ repoRoot: rootDir, role, provider, model, maxTokens: tokens, timeoutMs, harnessFactory, env }).runtime;
  };
  const prereadBuilder = (task: string): WorkerPrereadContext | undefined => {
    const result = evaluatePreread({ rootDir, role: 'worker', task });
    if (result.decision === 'blocked') throw new Error(`pre-read blocked: ${result.reason ?? 'unknown'}: ${result.detail}`);
    appendPrereadEvidence(rootDir, result);
    if (!result.package) return undefined;
    const s = result.package.summary;
    return {
      text: result.package.text,
      summary: {
        sources: s.sources.length, bytes: s.bytes, injected_bytes: s.injected_bytes,
        truncated: s.truncated, configRevision: s.configRevision,
      },
    };
  };
  return {
    fastRuntimeFactory: () => runtimeForRole('lead'),
    workerRuntimeFactory: () => runtimeForRole('dev-implementer', 8192),
    slowRuntimeFactory: () => runtimeForRole('dev-reviewer'),
    roleRuntimeFactory: runtimeForRole,
    prereadBuilder,
    close: () => Promise.resolve(),
  };
}
