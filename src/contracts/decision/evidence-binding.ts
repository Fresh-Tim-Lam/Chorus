/** D-137：证据引用绑定的 additive 契约类型；运行时纯函数在 renderer/evidence-binding.js。 */
import type { DecisionEvidence, DecisionEvidenceLocator } from './protocol.js';

export interface EvidenceBinding {
  path: string;
  location: DecisionEvidenceLocator;
  fileSha256: string;
  excerptHash: string;
  status?: 'rebound';
  fromLine?: number | null;
  toLine?: number | null;
  message?: string;
  reboundAt?: number;
  unbound?: boolean;
  unboundReason?: string;
}

export interface EvidenceRef extends DecisionEvidence {
  binding?: EvidenceBinding;
  section?: string;
  unbound?: boolean;
  unboundReason?: string;
  unboundAt?: number;
}

export type EvidenceResolveStatus = 'exact' | 'rebound' | 'stale' | 'unbound' | 'legacy';

export interface EvidenceResolveResult {
  status: EvidenceResolveStatus;
  location: DecisionEvidenceLocator | null;
  fromLine: number | null;
  toLine: number | null;
  message: string;
  ref?: EvidenceRef;
}

export interface EvidenceDrift {
  path: string;
  fromLine: number | null;
  toLine: number;
  fileSha256: string;
  at: number;
  reason: 'rebound';
}
