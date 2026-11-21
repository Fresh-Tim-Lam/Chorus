/** UI-48 dev-only 复现轨迹存储：append-only `.chorus/dev-traces.jsonl`；仅 schema/步序/安全快照，不含输入或文件内容。 */
import { appendFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { withBoardLock } from '../../tasks/board-lock.js';
import { readJsonlTolerant } from '../../runtime/dispatch/jsonl.js';

export const DEV_TRACE_SCHEMA = 'chorus/dev-trace/v1';
export const DEV_TRACE_TOMBSTONE_SCHEMA = 'chorus/dev-trace-tombstone/v1';
export const TRACE_ID_PATTERN = /^trace-[a-z0-9-]+$/;
export const STEP_KINDS = ['start', 'click', 'navigate', 'state'] as const;
export const MAX_TRACE_STEPS = 500;
export const MAX_TRACE_SELECTOR = 2000;
export const MAX_TRACE_ROUTE = 2000;
export const MAX_TRACE_TEXT = 80;
export const MAX_TRACE_TIMESTAMP = 40;

type StepKind = (typeof STEP_KINDS)[number];

export interface DevTraceTarget {
  selector: string;
  tag: string;
  testid: string | null;
  text: string;
}

export interface DevTracePage {
  type: string | null;
  identity: string;
  activeTabId: string;
  tabCount: number;
  detailTab: string | null;
}

export interface DevTraceState {
  surface: string;
  activity: string;
  sidebar: string;
  mainKind: string;
  activeSide: string | null;
  pages: DevTracePage[];
}

export interface DevTraceStep {
  id: string;
  seq: number;
  ts: string;
  kind: StepKind;
  route: string;
  target: DevTraceTarget | null;
  state: DevTraceState | null;
}

export interface DevTraceRecord {
  schema: typeof DEV_TRACE_SCHEMA;
  id: string;
  startedAt: string;
  endedAt: string;
  durationMs: number;
  truncated: boolean;
  steps: DevTraceStep[];
}

export interface DevTraceCreateInput {
  id?: unknown;
  startedAt?: unknown;
  endedAt?: unknown;
  durationMs?: unknown;
  truncated?: unknown;
  steps?: unknown;
}

export interface DevTraceStoreOptions {
  rootDir: string;
  now?: () => number;
  lockTimeoutMs?: number;
  idFactory?: (nowMs: number) => string;
}

export interface DevTraceTombstone {
  schema: typeof DEV_TRACE_TOMBSTONE_SCHEMA;
  traceId: string;
  deletedAt: string;
}

export interface DevTraceDeleteResult {
  traceId: string;
  deletedAt: string | null;
  alreadyDeleted: boolean;
}

export interface DevTraceReadResult {
  traces: DevTraceRecord[];
  skippedLines: number;
  missing: boolean;
  deletedTraceIds: string[];
}

export class DevTraceNotFoundError extends Error {}

export class DevTraceValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DevTraceValidationError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const trim = (value: unknown, max: number): string => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const timestamp = (value: unknown, field: string): string => {
  if (typeof value !== 'string' || value.length > MAX_TRACE_TIMESTAMP || Number.isNaN(Date.parse(value))) throw new DevTraceValidationError(`${field} must be an ISO timestamp`);
  return value;
};

function parseTarget(value: unknown): DevTraceTarget | null {
  if (value === undefined || value === null) return null;
  if (!isRecord(value)) throw new DevTraceValidationError('target must be an object');
  return {
    selector: trim(value.selector, MAX_TRACE_SELECTOR),
    tag: trim(value.tag, 40),
    testid: trim(value.testid, 200) || null,
    text: trim(value.text, MAX_TRACE_TEXT),
  };
}

function parseState(value: unknown): DevTraceState | null {
  if (value === undefined || value === null) return null;
  if (!isRecord(value)) throw new DevTraceValidationError('state must be an object');
  const pages = Array.isArray(value.pages) ? value.pages.slice(0, 2).filter(isRecord).map((page) => ({
    type: trim(page.type, 40) || null,
    identity: trim(page.identity, 300),
    activeTabId: trim(page.activeTabId, 300),
    tabCount: typeof page.tabCount === 'number' && Number.isInteger(page.tabCount) ? Math.max(0, page.tabCount) : 0,
    detailTab: trim(page.detailTab, 40) || null,
  })) : [];
  return {
    surface: trim(value.surface, 40) || 'pages',
    activity: trim(value.activity, 40),
    sidebar: trim(value.sidebar, 40),
    mainKind: trim(value.mainKind, 20) || 'empty',
    activeSide: value.activeSide === 'left' || value.activeSide === 'right' ? value.activeSide : null,
    pages,
  };
}

function parseSteps(value: unknown): DevTraceStep[] {
  if (!Array.isArray(value) || value.length === 0) throw new DevTraceValidationError('steps must be a non-empty array');
  if (value.length > MAX_TRACE_STEPS) throw new DevTraceValidationError(`steps too large (max ${MAX_TRACE_STEPS})`);
  return value.map((item, index) => {
    if (!isRecord(item)) throw new DevTraceValidationError('step must be an object');
    const seq = typeof item.seq === 'number' && Number.isInteger(item.seq) && item.seq > 0 ? item.seq : index + 1;
    return {
      id: trim(item.id, 40) || `step-${seq}`,
      seq,
      ts: timestamp(item.ts, 'step.ts'),
      kind: STEP_KINDS.includes(item.kind as StepKind) ? item.kind as StepKind : 'click',
      route: trim(item.route, MAX_TRACE_ROUTE),
      target: parseTarget(item.target),
      state: parseState(item.state),
    };
  });
}

function isValidRecord(value: unknown): value is DevTraceRecord {
  if (!isRecord(value)) return false;
  if (value.schema !== DEV_TRACE_SCHEMA || typeof value.id !== 'string' || !TRACE_ID_PATTERN.test(value.id)) return false;
  if (typeof value.startedAt !== 'string' || typeof value.endedAt !== 'string') return false;
  if (typeof value.durationMs !== 'number' || !Number.isFinite(value.durationMs) || value.durationMs < 0) return false;
  if (typeof value.truncated !== 'boolean' || !Array.isArray(value.steps) || value.steps.length > MAX_TRACE_STEPS) return false;
  return value.steps.every((step) => isRecord(step) && typeof step.id === 'string' && Number.isInteger(step.seq) && STEP_KINDS.includes(step.kind as StepKind));
}

function isTombstone(value: unknown): value is DevTraceTombstone {
  return isRecord(value)
    && value.schema === DEV_TRACE_TOMBSTONE_SCHEMA
    && typeof value.traceId === 'string'
    && TRACE_ID_PATTERN.test(value.traceId)
    && typeof value.deletedAt === 'string';
}

export class DevTraceStore {
  readonly tracesFile: string;
  readonly lockFile: string;
  private readonly now: () => number;
  private readonly lockTimeoutMs: number | undefined;

  constructor(options: DevTraceStoreOptions) {
    const root = path.resolve(options.rootDir);
    this.tracesFile = path.join(root, '.chorus', 'dev-traces.jsonl');
    this.lockFile = path.join(root, '.chorus', 'dev-traces.lock');
    this.now = options.now ?? Date.now;
    this.lockTimeoutMs = options.lockTimeoutMs;
  }

  read(): DevTraceReadResult {
    const result = readJsonlTolerant<unknown>(this.tracesFile);
    const traces: DevTraceRecord[] = [];
    const deletedTraceIds = new Set<string>();
    let skippedLines = result.skippedLines;
    for (const record of result.records) {
      if (isValidRecord(record)) traces.push(record);
      else if (isTombstone(record)) deletedTraceIds.add(record.traceId);
      else skippedLines += 1;
    }
    const deleted = [...deletedTraceIds];
    return {
      traces: traces.filter((trace) => !deletedTraceIds.has(trace.id)).sort((left, right) => right.startedAt.localeCompare(left.startedAt) || right.id.localeCompare(left.id)),
      skippedLines,
      missing: result.missing,
      deletedTraceIds: deleted,
    };
  }

  list(): DevTraceRecord[] {
    return this.read().traces;
  }

  create(input: DevTraceCreateInput): DevTraceRecord {
    const id = trim(input.id, 80) || `trace-${Date.now().toString(36)}`;
    if (!TRACE_ID_PATTERN.test(id)) throw new DevTraceValidationError('invalid trace id');
    const record: DevTraceRecord = {
      schema: DEV_TRACE_SCHEMA,
      id,
      startedAt: timestamp(input.startedAt, 'startedAt'),
      endedAt: timestamp(input.endedAt, 'endedAt'),
      durationMs: typeof input.durationMs === 'number' && Number.isFinite(input.durationMs) ? Math.max(0, input.durationMs) : 0,
      truncated: input.truncated === true,
      steps: parseSteps(input.steps),
    };
    return withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, () => {
      const existing = this.read();
      if (existing.traces.some((trace) => trace.id === record.id) || existing.deletedTraceIds.includes(record.id)) throw new DevTraceValidationError(`trace id already exists: ${record.id}`);
      mkdirSync(path.dirname(this.tracesFile), { recursive: true });
      appendFileSync(this.tracesFile, `${JSON.stringify(record)}\n`);
      return record;
    });
  }

  /** append-only tombstone：不物理删除用户数据；重复删除幂等。 */
  delete(id: string): DevTraceDeleteResult {
    if (typeof id !== 'string' || !TRACE_ID_PATTERN.test(id)) throw new DevTraceValidationError('invalid trace id');
    return withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, () => {
      const current = this.read();
      const exists = current.traces.some((trace) => trace.id === id);
      const alreadyDeleted = current.deletedTraceIds.includes(id);
      if (!exists && !alreadyDeleted) throw new DevTraceNotFoundError('trace not found');
      if (alreadyDeleted) return { traceId: id, deletedAt: null, alreadyDeleted: true };
      const tombstone: DevTraceTombstone = { schema: DEV_TRACE_TOMBSTONE_SCHEMA, traceId: id, deletedAt: new Date(this.now()).toISOString() };
      mkdirSync(path.dirname(this.tracesFile), { recursive: true });
      appendFileSync(this.tracesFile, `${JSON.stringify(tombstone)}\n`);
      return { traceId: id, deletedAt: tombstone.deletedAt, alreadyDeleted: false };
    });
  }
}
