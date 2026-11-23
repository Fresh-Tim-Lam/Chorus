/** evidence-locate 的最小显式类型；不引入 any，不改运行时行为。 */

export interface LocateNote {
  located: boolean;
  tone: string;
  message: string;
}

export interface ExcerptMatchResult {
  needle: string | null;
  count: number;
  startLine: number | null;
  endLine: number | null;
}

export interface SectionMatchResult {
  section: string | null;
  count: number;
  startLine: number | null;
}

export interface TokenMatchResult {
  tokens: string[];
  count: number;
  startLine: number | null;
  score: number;
  matched: string[];
}

export interface HeadingMatchResult {
  tokens: string[];
  count: number;
  startLine: number | null;
  score: number;
}

export interface EvidenceBindingLike {
  status?: string;
  fileSha256?: unknown;
  location?: {
    startLine?: number;
    endLine?: number;
    blockId?: string;
  };
  message?: string;
  fromLine?: number;
  toLine?: number;
}

export interface EvidenceRefLike {
  binding?: EvidenceBindingLike;
  location?: unknown;
  excerpt?: unknown;
  excerptHash?: unknown;
  section?: unknown;
}

export interface BindingResultLike {
  status?: string;
  message?: string;
}

export interface EvidenceBindingResolution {
  status: 'legacy' | 'exact' | 'rebound' | 'stale' | 'unbound';
  source: string;
  location: unknown;
  fromLine: number | null;
  toLine: number | null;
  message: string;
  ref: unknown;
}
