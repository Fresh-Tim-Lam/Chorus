/** ProtocolSummaryRef / 摘要工件协议（Pre-Read A1，S1–S5 待拍板，MVP 默认）。 */
export const PROTOCOL_SUMMARY_SCHEMA = 'chorus/protocol-summary-artifact/v1';
export const PROTOCOL_SUMMARY_STATUSES = ['draft', 'approved', 'deprecated'] as const;
export type ProtocolSummaryStatus = (typeof PROTOCOL_SUMMARY_STATUSES)[number];

/** gate 消费的引用；摘要正文在 summary_ref 指向的工件中。 */
export interface ProtocolSummaryRef {
  protocol_id: string;
  protocol_hash: string;
  summary_ref: string;
  summary_version: number;
  summary_hash: string;
  summary_status: ProtocolSummaryStatus;
  clause_refs: string[];
  approved_by?: string;
  approved_at?: number;
  approval_note?: string;
}

/** 落盘工件：引用字段 + 摘要正文 + 提交/更新时间审计。 */
export type ProtocolSummaryArtifact = ProtocolSummaryRef & {
  schema: typeof PROTOCOL_SUMMARY_SCHEMA;
  summary_text: string;
  submitted_by: string;
  created_at: number;
  updated_at: number;
};

export const SUMMARY_STALE_REASONS = [
  'invalid-ref',
  'missing-artifact',
  'protocol-hash-mismatch',
  'summary-hash-mismatch',
  'summary-version-mismatch',
  'status-not-approved',
  'superseded',
  'configured-protocol-hash-mismatch',
  'configured-summary-version-mismatch',
  'configured-summary-hash-mismatch',
] as const;
export type SummaryStaleReason = (typeof SUMMARY_STALE_REASONS)[number];

export interface SummaryFreshnessContext {
  current_protocol_hash: string;
  artifact?: Pick<ProtocolSummaryArtifact, 'summary_hash' | 'summary_status' | 'summary_version'>;
  latest_approved_version?: number;
  configured?: {
    protocol_hash?: string;
    summary_version?: number;
    summary_hash?: string;
  };
}

export type SummaryFreshness =
  | { fresh: true }
  | { fresh: false; reason: SummaryStaleReason; detail: string };
