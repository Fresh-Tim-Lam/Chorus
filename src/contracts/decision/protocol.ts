/** DecisionRequest 协议类型与常量（S3-3d）；结构化内容由 agent 写入，校验/持久化在 validation/store。 */
export const DECISION_SCHEMA = 'chorus/decision/v1';
export const DECISION_KINDS = ['approve', 'choose', 'confirm', 'escalate'] as const;
export type DecisionKind = (typeof DECISION_KINDS)[number];
/** D-136：product=用户产品拍板；test=验收/探针/harness 拍板。缺省 product。 */
export const DECISION_CATEGORIES = ['product', 'test'] as const;
export type DecisionCategory = (typeof DECISION_CATEGORIES)[number];
export const DECISION_STATUSES = ['pending', 'resolved', 'expired', 'cancelled'] as const;
export type DecisionStatus = (typeof DECISION_STATUSES)[number];
export const DECISION_ACTIONS = ['approve', 'reject', 'choose', 'request_changes'] as const;
export type DecisionAction = (typeof DECISION_ACTIONS)[number];
export const DECISION_RISK_LEVELS = ['low', 'medium', 'high', 'critical'] as const;

export interface DecisionOption {
  id: string;
  label: string;
  description?: string;
  consequence?: string;
}

export interface DecisionRecommendation {
  optionId: string;
  why: string;
}

export interface DecisionRisk {
  level: (typeof DECISION_RISK_LEVELS)[number];
  impact?: string;
  reversible?: boolean;
  notes?: string;
}

export interface DecisionEvidenceLocator {
  startLine?: number;
  endLine?: number;
  blockId?: string;
}

export interface DecisionEvidence {
  label: string;
  path?: string;
  excerpt?: string;
  location?: DecisionEvidenceLocator; legacyLocateByExcerpt?: true; // D-140：仅 test 历史形状证据可标记；产品必须有 location
}

export interface DecisionRequestedBy {
  member?: string;
  task?: string;
  command?: string;
}

/** agent 明确预先授权的默认动作；首版只存审计，绝不自动拍板。 */
export interface DecisionDefaultAction {
  action: 'approve' | 'reject' | 'choose';
  optionId?: string;
  authorizedBy: string;
}

export interface DecisionInput {
  category?: DecisionCategory;
  idempotencyKey: string;
  title: string;
  summary: string;
  kind: DecisionKind;
  requestedBy?: DecisionRequestedBy;
  blocking: boolean;
  options?: DecisionOption[];
  recommendation?: DecisionRecommendation;
  risk?: DecisionRisk;
  evidence?: DecisionEvidence[];
  expiresAt?: number;
  defaultAction?: DecisionDefaultAction;
}

export interface DecisionResolution {
  action: DecisionAction;
  optionId?: string;
  note?: string;
  actor: 'user';
  at: number;
  revision: number;
}

export interface DecisionCancellation {
  reason: string;
  actor: string;
  at: number;
  revision: number;
}

export interface DecisionEdit {
  actor: 'user';
  at: number;
  revision: number;
  fields: string[];
}

export interface DecisionRecord extends DecisionInput {
  schema: typeof DECISION_SCHEMA;
  id: string;
  revision: number;
  status: DecisionStatus;
  createdAt: number;
  updatedAt: number;
  resolution?: DecisionResolution;
  cancellation?: DecisionCancellation;
  lastEdit?: DecisionEdit; evidenceReviewState?: 're-review';
  evidenceReview?: { affected: Array<{ index: number; path: string; status: string; fromLine: number | null; toLine: number | null; refHash: string; reason?: string }>; at?: number };
}

/** pending 内容修正：只允许白名单字段；不改 status/kind/blocking/expiry/evidence。 */
export interface DecisionUpdateInput {
  expectedRevision: number;
  title?: string;
  summary?: string;
  options?: DecisionOption[];
  recommendation?: DecisionRecommendation | null;
  risk?: DecisionRisk | null;
}

export interface DecisionResolveInput {
  action: DecisionAction;
  optionId?: string;
  note?: string;
}

export interface DecisionCancelInput {
  reason: string;
  actor?: string;
}
