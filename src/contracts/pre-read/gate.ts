/** Pre-Read Gate A1–A5 的稳定契约；只描述配置/解析/证据，不含正文事实源。 */
export const PREREAD_CONFIG_SCHEMA = 'chorus/pre-read-config/v1';
export const PREREAD_EVIDENCE_SCHEMA = 'chorus/pre-read-evidence/v1';
export const PREREAD_EVENT_SCHEMA = 'chorus/pre-read-event/v1';
export const PREREAD_EVENT_NAME = 'chorus:pre-read-evaluated';

export const PREREAD_RUNTIME_ROLES = ['lead', 'worker'] as const;
export type PrereadRuntimeRole = (typeof PREREAD_RUNTIME_ROLES)[number];

export const PREREAD_CONFIG_SOURCES = ['agent_self', 'human', 'lead', 'system'] as const;
export type PrereadConfigSource = (typeof PREREAD_CONFIG_SOURCES)[number];

export const PREREAD_SOURCE_TYPES = ['file', 'doc', 'intent'] as const;
export type PrereadSourceType = (typeof PREREAD_SOURCE_TYPES)[number];

export const PREREAD_DECISIONS = ['not_required', 'passed', 'passed_truncated', 'blocked', 'error'] as const;
export type PrereadDecision = (typeof PREREAD_DECISIONS)[number];

export const PREREAD_BLOCK_REASONS = [
  'not_configured', 'disabled', 'not_applicable', 'missing_source', 'unreadable_source',
  'over_limit_total', 'over_limit_source', 'invalid_config', 'invalid_source_ref',
  'stale_evidence', 'missing_evidence', 'internal_error',
] as const;
export type PrereadBlockReason = (typeof PREREAD_BLOCK_REASONS)[number];

export const PREREAD_LIMITS = {
  minBytes: 1024,
  maxBytes: 256 * 1024,
  defaultBytesPerSource: 32 * 1024,
  defaultTotalBytes: 64 * 1024,
  idMax: 128,
  refMax: 500,
  actorMax: 200,
  detailMax: 300,
} as const;

export interface PrereadSourceConfig {
  id: string;
  type: PrereadSourceType;
  ref: string;
  /** Protocol/摘要引用可选；本切片只登记，不替代原文事实源。 */
  protocol_hash?: string;
  summary_version?: number;
  summary_hash?: string;
}

export interface PrereadLimits {
  max_bytes_per_source: number;
  max_total_bytes: number;
}

export interface PrereadRoleConfig {
  schema: typeof PREREAD_CONFIG_SCHEMA;
  role: PrereadRuntimeRole;
  revision: number;
  enabled: boolean;
  source: PrereadConfigSource;
  actor: string;
  locked: boolean;
  sources: PrereadSourceConfig[];
  limits: PrereadLimits;
  over_limit_policy: 'fail_closed' | 'truncate';
  updated_at: number;
}

export interface PrereadConfigFile {
  schema: typeof PREREAD_CONFIG_SCHEMA;
  revision: number;
  agents: Partial<Record<PrereadRuntimeRole, PrereadRoleConfig>>;
}

export interface ResolvedPrereadSource {
  id: string;
  /** 归一化后的 canonical 类型；doc 与 file 都归为 file。 */
  type: 'file' | 'intent';
  ref: string;
  sha256: string;
  bytes: number;
  /** 只在内存/注入包中使用，绝不写入 evidence 或日志。 */
  content: string;
}

export interface PrereadSourceMeta {
  id: string;
  type: 'file' | 'intent';
  ref: string;
  hash: string;
  bytes: number;
  injected_bytes: number;
  truncated: boolean;
}

/** 用户要求的 package 摘要字段白名单：不出现正文、key 或 token 预算。 */
export interface PrereadSummary {
  sources: PrereadSourceMeta[];
  bytes: number;
  injected_bytes: number;
  truncated: boolean;
  configRevision: number;
  task: string;
  agent: PrereadRuntimeRole;
}

export interface PrereadPackage {
  text: string;
  summary: PrereadSummary;
}

export interface PrereadEvaluation {
  decision: PrereadDecision;
  reason: PrereadBlockReason | null;
  detail: string;
  package: PrereadPackage | null;
  /** 无配置时显式 not_required；不伪造为启用。 */
  configured: boolean;
}

export interface PrereadEvidence {
  schema: typeof PREREAD_EVIDENCE_SCHEMA;
  ts: string;
  event: typeof PREREAD_EVENT_NAME;
  decision: PrereadDecision;
  reason: PrereadBlockReason | null;
  detail: string;
  summary: PrereadSummary;
}

export type PrereadReadConfigResult =
  | { kind: 'configured'; config: PrereadRoleConfig }
  | { kind: 'missing'; detail: string }
  | { kind: 'invalid'; detail: string };
