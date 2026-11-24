/**
 * Pre-Read Gate A1–A5 runtime：配置读取、源解析、评估组装、证据追加。
 * 只产出摘要元数据；原文只进 prompt，不进 evidence/journal。
 */
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  PREREAD_CONFIG_SCHEMA, PREREAD_EVENT_NAME, PREREAD_EVIDENCE_SCHEMA,
  type PrereadEvaluation, type PrereadPackage, type PrereadRoleConfig,
  type PrereadRuntimeRole, type PrereadSourceMeta, type PrereadSummary,
} from '../../contracts/pre-read/gate.js';
import { validatePrereadConfigFile, validatePrereadSummary } from '../../contracts/pre-read/gate-validation.js';
import { containsSensitiveData } from '../../contracts/pre-read/validation.js';
import type { TaskGateCheck, TaskGatePhase } from '../../tasks/task-store.js';

const CONFIG_FILE = ['.chorus', 'pre-read', 'config.json'] as const;
const EVIDENCE_FILE = ['.chorus', 'pre-read', 'evidence.jsonl'] as const;

export type ConfigReadResult =
  | { kind: 'configured'; config: PrereadRoleConfig }
  | { kind: 'missing'; detail: string }
  | { kind: 'invalid'; detail: string };

function resolveInside(rootDir: string, ref: string): string | null {
  if (ref.startsWith('/') || ref.includes('\\') || ref.includes('\0') || /^[A-Za-z]:/.test(ref)) return null;
  const parts = ref.split('/');
  if (parts.some((part) => part === '' || part === '.' || part === '..')) return null;
  return path.resolve(rootDir, ...parts);
}

export function readPrereadConfig(rootDir: string): ConfigReadResult {
  const file = path.resolve(rootDir, ...CONFIG_FILE);
  if (!existsSync(file)) return { kind: 'missing', detail: 'not_configured' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    return { kind: 'invalid', detail: `config JSON invalid: ${error instanceof Error ? error.message : String(error)}` };
  }
  const validated = validatePrereadConfigFile(parsed);
  if (!validated.ok) return { kind: 'invalid', detail: validated.detail };
  if (validated.value.schema !== PREREAD_CONFIG_SCHEMA) return { kind: 'invalid', detail: 'unsupported config schema' };
  const agent = validated.value.agents;
  const config = agent.worker ?? agent.lead;
  return config ? { kind: 'configured', config } : { kind: 'missing', detail: 'not_configured' };
}

function blocked(configured: boolean, reason: PrereadEvaluation['reason'], detail: string): PrereadEvaluation {
  return { decision: 'blocked', reason, detail, package: null, configured };
}

function truncateToBytes(text: string, maxBytes: number): { text: string; truncated: boolean; bytes: number } {
  const original = Buffer.from(text, 'utf8');
  if (original.length <= maxBytes) return { text, truncated: false, bytes: original.length };
  return { text: original.subarray(0, maxBytes).toString('utf8'), truncated: true, bytes: maxBytes };
}

export function evaluatePreread(options: {
  rootDir: string;
  role: PrereadRuntimeRole;
  task: string;
  configOverride?: PrereadRoleConfig;
}): PrereadEvaluation {
  const configResult = readPrereadConfig(options.rootDir);
  const configured = configResult.kind === 'configured';
  const config = options.configOverride ?? (configured ? configResult.config : null);
  if (!config) {
    if (configResult.kind === 'invalid') return blocked(false, 'invalid_config', configResult.detail);
    return { decision: 'not_required', reason: null, detail: 'gate not configured', package: null, configured: false };
  }
  if (!config.enabled) return blocked(true, 'disabled', 'gate disabled by human/lead source');
  if (containsSensitiveData(config) || containsSensitiveData(options.task)) return blocked(true, 'invalid_config', 'task/config contains sensitive-like content');

  const parts: string[] = [];
  const metas: PrereadSourceMeta[] = [];
  let originalBytes = 0;
  let injectedBytes = 0;
  let truncated = false;
  let totalBudget = config.limits.max_total_bytes;
  for (const source of config.sources) {
    if (source.type === 'intent') return blocked(true, 'invalid_source_ref', `intent source ${source.id} cannot be resolved in this slice`);
    const file = resolveInside(options.rootDir, source.ref);
    if (!file) return blocked(true, 'invalid_source_ref', `unsafe ref: ${source.ref}`);
    let content: string;
    try {
      content = readFileSync(file, 'utf8');
    } catch {
      return blocked(true, 'unreadable_source', `source unreadable: ${source.ref}`);
    }
    if (containsSensitiveData(content)) return blocked(true, 'unreadable_source', `source contains sensitive-like content: ${source.id}`);
    const sourceBytes = Buffer.byteLength(content, 'utf8');
    originalBytes += sourceBytes;
    const limit = Math.min(config.limits.max_bytes_per_source, totalBudget);
    if (limit <= 0 || sourceBytes > totalBudget) return blocked(true, 'over_limit_total', 'total byte budget exhausted');
    if (sourceBytes > config.limits.max_bytes_per_source && config.over_limit_policy === 'fail_closed') {
      return blocked(true, 'over_limit_source', `source ${source.id} exceeds per-source byte limit`);
    }
    const cut = truncateToBytes(content, limit);
    if (cut.truncated) truncated = true;
    totalBudget -= cut.bytes;
    injectedBytes += cut.bytes;
    parts.push(`[必读 ${source.id} | ${source.ref} | sha256=${createHash('sha256').update(content).digest('hex')}]\n${cut.text}`);
    metas.push({
      id: source.id, type: 'file', ref: source.ref,
      hash: createHash('sha256').update(content).digest('hex'),
      bytes: sourceBytes, injected_bytes: cut.bytes, truncated: cut.truncated,
    });
  }
  const summary: PrereadSummary = {
    sources: metas, bytes: originalBytes, injected_bytes: injectedBytes,
    truncated, configRevision: config.revision, task: options.task, agent: config.role,
  };
  const validatedSummary = validatePrereadSummary(summary);
  if (!validatedSummary.ok) return blocked(true, 'internal_error', validatedSummary.detail);
  const pkg: PrereadPackage = { text: parts.join('\n\n'), summary: validatedSummary.value };
  return {
    decision: truncated ? 'passed_truncated' : 'passed',
    reason: null,
    detail: truncated ? 'pre-read package truncated with explicit marker' : 'pre-read package assembled',
    package: pkg,
    configured: true,
  };
}

export function appendPrereadEvidence(rootDir: string, evaluation: PrereadEvaluation, at = new Date().toISOString()): void {
  if (!evaluation.package) return;
  const evidence = {
    schema: PREREAD_EVIDENCE_SCHEMA,
    ts: at,
    event: PREREAD_EVENT_NAME,
    decision: evaluation.decision,
    reason: evaluation.reason,
    detail: evaluation.detail,
    summary: evaluation.package.summary,
  };
  const file = path.resolve(rootDir, ...EVIDENCE_FILE);
  mkdirSync(path.dirname(file), { recursive: true });
  appendFileSync(file, `${JSON.stringify(evidence)}\n`, 'utf8');
}

/** A6 hook: blocking gate rejects claim/complete; passing gate appends metadata-only evidence. */
export function taskGateHook(rootDir: string, role: PrereadRuntimeRole): (task: { title: string }, phase: TaskGatePhase) => TaskGateCheck | undefined {
  return (task) => {
    const result = evaluatePreread({ rootDir, role, task: task.title });
    if (result.decision === 'blocked') return { blocked: true, reason: result.reason ?? 'blocked', detail: result.detail };
    appendPrereadEvidence(rootDir, result);
    return undefined;
  };
}
