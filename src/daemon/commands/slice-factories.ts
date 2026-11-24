/**
 * 生产切片 runtime 工厂：把 D28 角色池和 Pre-Read Gate 接到 S3-3c 单 worker 切片。
 * 只创建工厂；不启动 harness、不发网络请求。provider/model 来自 .chorus/runtime.json。
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { loadRuntimeConfig } from '../../config/runtime.js';
import { RolePool } from '../../runtime/pool/pool.js';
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
  let pool: RolePool | null = null;
  const getPool = (): RolePool => {
    pool ??= new RolePool({ repoRoot: rootDir, provider, model, maxTokens, timeoutMs, harnessFactory, env });
    return pool;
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
    fastRuntimeFactory: () => getPool().create('lead').runtime,
    workerRuntimeFactory: () => getPool().create('dev-implementer').runtime,
    slowRuntimeFactory: () => getPool().create('dev-reviewer').runtime,
    roleRuntimeFactory: (roleId) => getPool().create(roleId).runtime,
    prereadBuilder,
    close: () => pool?.close() ?? Promise.resolve(),
  };
}
