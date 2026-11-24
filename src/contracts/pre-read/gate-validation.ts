/** Pre-Read Gate 纯校验：配置、摘要、证据 metadata；无 I/O，无正文落盘。 */
import { containsSensitiveData } from './validation.js';
import {
  PREREAD_BLOCK_REASONS, PREREAD_CONFIG_SCHEMA, PREREAD_CONFIG_SOURCES, PREREAD_DECISIONS,
  PREREAD_LIMITS, PREREAD_RUNTIME_ROLES, PREREAD_SOURCE_TYPES,
  type PrereadBlockReason, type PrereadConfigFile, type PrereadConfigSource,
  type PrereadDecision, type PrereadRoleConfig, type PrereadRuntimeRole,
  type PrereadSourceConfig, type PrereadSourceMeta, type PrereadSummary,
} from './gate.js';

export type GateValidation<T> = { ok: true; value: T } | { ok: false; detail: string };
const fail = <T>(detail: string): GateValidation<T> => ({ ok: false, detail });
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

function str(record: Record<string, unknown>, key: string, min: number, max: number): string | null {
  const value = record[key];
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length >= min && trimmed.length <= max ? trimmed : null;
}

function int(value: unknown, min: number, max: number): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : null;
}

function safeRef(value: string): boolean {
  if (value.length === 0 || value.length > PREREAD_LIMITS.refMax) return false;
  if (value.startsWith('/') || value.includes('\\') || value.includes('\0')) return false;
  if (/^[A-Za-z]:/.test(value)) return false;
  return !value.split('/').some((segment) => segment === '' || segment === '.' || segment === '..');
}

function readSource(value: unknown, index: number): GateValidation<PrereadSourceConfig> {
  if (!isRecord(value)) return fail(`sources[${index}] must be an object`);
  const id = str(value, 'id', 1, PREREAD_LIMITS.idMax);
  if (id === null || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id)) return fail(`sources[${index}].id invalid`);
  const type = value.type;
  if (typeof type !== 'string' || !(PREREAD_SOURCE_TYPES as readonly string[]).includes(type)) return fail(`sources[${index}].type invalid`);
  const ref = str(value, 'ref', 1, PREREAD_LIMITS.refMax);
  if (ref === null || !safeRef(ref)) return fail(`sources[${index}].ref must be a safe relative ref`);
  const source: PrereadSourceConfig = { id, type: type as PrereadSourceConfig['type'], ref };
  if (value.protocol_hash !== undefined) {
    const hash = str(value, 'protocol_hash', 64, 64);
    if (hash === null || !/^[a-f0-9]{64}$/i.test(hash)) return fail(`sources[${index}].protocol_hash invalid`);
    source.protocol_hash = hash.toLowerCase();
  }
  if (value.summary_version !== undefined) {
    const version = int(value.summary_version, 1, 1_000_000_000);
    if (version === null) return fail(`sources[${index}].summary_version invalid`);
    source.summary_version = version;
  }
  if (value.summary_hash !== undefined) {
    const hash = str(value, 'summary_hash', 64, 64);
    if (hash === null || !/^[a-f0-9]{64}$/i.test(hash)) return fail(`sources[${index}].summary_hash invalid`);
    source.summary_hash = hash.toLowerCase();
  }
  return { ok: true, value: source };
}

export function validatePrereadRoleConfig(value: unknown): GateValidation<PrereadRoleConfig> {
  if (!isRecord(value)) return fail('config must be an object');
  if (containsSensitiveData(value)) return fail('config contains key/secret-like content');
  if (value.schema !== PREREAD_CONFIG_SCHEMA) return fail(`schema must be ${PREREAD_CONFIG_SCHEMA}`);
  const role = value.role;
  if (typeof role !== 'string' || !(PREREAD_RUNTIME_ROLES as readonly string[]).includes(role)) return fail('role must be lead or worker');
  const revision = int(value.revision, 1, Number.MAX_SAFE_INTEGER);
  if (revision === null) return fail('revision must be a positive integer');
  if (typeof value.enabled !== 'boolean') return fail('enabled must be boolean');
  const source = value.source;
  if (typeof source !== 'string' || !(PREREAD_CONFIG_SOURCES as readonly string[]).includes(source)) return fail('source invalid');
  const actor = str(value, 'actor', 1, PREREAD_LIMITS.actorMax);
  if (actor === null) return fail('actor invalid');
  if (typeof value.locked !== 'boolean') return fail('locked must be boolean');
  if (!Array.isArray(value.sources)) return fail('sources must be an array');
  const sources: PrereadSourceConfig[] = [];
  for (const [index, item] of value.sources.entries()) {
    const result = readSource(item, index);
    if (!result.ok) return result;
    sources.push(result.value);
  }
  const limits = value.limits;
  if (!isRecord(limits)) return fail('limits must be an object');
  const perSource = int(limits.max_bytes_per_source, PREREAD_LIMITS.minBytes, PREREAD_LIMITS.maxBytes);
  const total = int(limits.max_total_bytes, PREREAD_LIMITS.minBytes, PREREAD_LIMITS.maxBytes);
  if (perSource === null || total === null) return fail('limits out of 1KB..256KB range');
  if (value.over_limit_policy !== 'fail_closed' && value.over_limit_policy !== 'truncate') return fail('over_limit_policy invalid');
  const updatedAt = int(value.updated_at, 1, Number.MAX_SAFE_INTEGER);
  if (updatedAt === null) return fail('updated_at must be a positive integer');
  if (source === 'agent_self' && actor !== role) return fail('agent_self actor must match role');
  if (source === 'agent_self' && value.enabled === false) return fail('agent_self cannot disable gate directly');
  if (source === 'agent_self' && value.locked === true) return fail('agent_self cannot lock config');
  return {
    ok: true,
    value: {
      schema: PREREAD_CONFIG_SCHEMA, role: role as PrereadRuntimeRole, revision, enabled: value.enabled,
      source: source as PrereadConfigSource, actor, locked: value.locked, sources,
      limits: { max_bytes_per_source: perSource, max_total_bytes: total },
      over_limit_policy: value.over_limit_policy, updated_at: updatedAt,
    },
  };
}

export function validatePrereadConfigFile(value: unknown): GateValidation<PrereadConfigFile> {
  if (!isRecord(value)) return fail('config file must be an object');
  if (value.schema !== PREREAD_CONFIG_SCHEMA) return fail(`schema must be ${PREREAD_CONFIG_SCHEMA}`);
  const revision = int(value.revision, 1, Number.MAX_SAFE_INTEGER);
  if (revision === null) return fail('revision must be a positive integer');
  if (!isRecord(value.agents)) return fail('agents must be an object');
  const agents: PrereadConfigFile['agents'] = {};
  for (const role of PREREAD_RUNTIME_ROLES) {
    const raw = value.agents[role];
    if (raw === undefined) continue;
    const validated = validatePrereadRoleConfig(raw);
    if (!validated.ok) return validated;
    if (validated.value.role !== role) return fail(`agents.${role} role mismatch`);
    agents[role] = validated.value;
  }
  return { ok: true, value: { schema: PREREAD_CONFIG_SCHEMA, revision, agents } };
}

export function validatePrereadDecision(value: unknown): value is PrereadDecision {
  return typeof value === 'string' && (PREREAD_DECISIONS as readonly string[]).includes(value);
}

export function validatePrereadReason(value: unknown): value is PrereadBlockReason | null {
  return value === null || (typeof value === 'string' && (PREREAD_BLOCK_REASONS as readonly string[]).includes(value));
}

export function validatePrereadSummary(value: unknown): GateValidation<PrereadSummary> {
  if (!isRecord(value) || containsSensitiveData(value)) return fail('summary invalid or contains sensitive content');
  if (!Array.isArray(value.sources)) return fail('summary.sources must be an array');
  const bytes = int(value.bytes, 0, Number.MAX_SAFE_INTEGER);
  const injectedBytes = int(value.injected_bytes, 0, Number.MAX_SAFE_INTEGER);
  const configRevision = int(value.configRevision, 1, Number.MAX_SAFE_INTEGER);
  if (bytes === null || injectedBytes === null || configRevision === null) return fail('summary numeric fields invalid');
  const task = str(value, 'task', 1, PREREAD_LIMITS.refMax);
  const agent = value.agent;
  if (task === null || typeof agent !== 'string' || !(PREREAD_RUNTIME_ROLES as readonly string[]).includes(agent)) return fail('summary task/agent invalid');
  const sources = [];
  for (const raw of value.sources) {
    if (!isRecord(raw)) return fail('summary source invalid');
    const id = str(raw, 'id', 1, PREREAD_LIMITS.idMax);
    const ref = str(raw, 'ref', 1, PREREAD_LIMITS.refMax);
    const hash = str(raw, 'hash', 64, 64);
    const sourceBytes = int(raw.bytes, 0, Number.MAX_SAFE_INTEGER);
    const injected = int(raw.injected_bytes, 0, Number.MAX_SAFE_INTEGER);
    if (id === null || ref === null || hash === null || !/^[a-f0-9]{64}$/i.test(hash) || sourceBytes === null || injected === null || typeof raw.truncated !== 'boolean') return fail('summary source fields invalid');
    sources.push({ id, ref, hash: hash.toLowerCase(), bytes: sourceBytes, injected_bytes: injected, truncated: raw.truncated, type: raw.type === 'intent' ? 'intent' : 'file' } as PrereadSourceMeta);
  }
  if (typeof value.truncated !== 'boolean') return fail('summary.truncated must be boolean');
  return { ok: true, value: { sources, bytes, injected_bytes: injectedBytes, truncated: value.truncated, configRevision, task, agent: agent as PrereadRuntimeRole } };
}
