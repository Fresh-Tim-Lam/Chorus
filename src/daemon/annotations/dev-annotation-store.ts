/**
 * Dev 批注存储（task-78）：append-only `.chorus/dev-annotations.jsonl`。
 *
 * schema `chorus/dev-annotation/v1`；按 id 折叠 last-write-wins，revision 递增；
 * 坏行容错；跨进程写用 `.chorus/dev-annotations.lock` 串行化；不做硬删除，resolved 即可。
 */
import { randomUUID } from 'node:crypto';
import { appendFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { withBoardLock } from '../../tasks/board-lock.js';
import { readJsonlTolerant } from '../../runtime/dispatch/jsonl.js';
export const DEV_ANNOTATION_SCHEMA = 'chorus/dev-annotation/v1';
export const ANNOTATION_STATUSES = ['open', 'resolved', 'deleted'] as const;
export const ANNOTATION_ID_PATTERN = /^ann-[a-z0-9-]+$/;
export const MAX_SELECTOR_LENGTH = 2000;
export const MAX_NOTE_LENGTH = 4000;
export const MAX_TEXT_LENGTH = 4000;
export const MAX_ROUTE_LENGTH = 2000;
export const TRACE_ID_PATTERN = /^trace-[a-z0-9-]+$/;
export const STEP_ID_PATTERN = /^step-\d+$/;
export type AnnotationStatus = (typeof ANNOTATION_STATUSES)[number];
export interface AnnotationRect {
  left: number;
  top: number;
  width: number;
  height: number;
}
export interface AnnotationViewport {
  width: number;
  height: number;
}
export interface DevAnnotationRecord {
  schema: typeof DEV_ANNOTATION_SCHEMA;
  id: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
  selector: string;
  tag: string;
  testid: string | null;
  dataPath: string | null;
  dataNav: string | null;
  text: string;
  note: string;
  rect: AnnotationRect | null;
  viewport: AnnotationViewport | null;
  route: string;
  url: string;
  status: AnnotationStatus;
  traceId?: string | null;
  stepId?: string | null;
  bugPoint?: boolean;
}
export interface DevAnnotationCreateInput {
  selector?: unknown;
  tag?: unknown;
  testid?: unknown;
  dataPath?: unknown;
  dataNav?: unknown;
  text?: unknown;
  note?: unknown;
  rect?: unknown;
  viewport?: unknown;
  route?: unknown;
  url?: unknown;
  status?: unknown;
  traceId?: unknown;
  stepId?: unknown;
  bugPoint?: unknown;
}
export interface DevAnnotationPatch {
  note?: unknown;
  selector?: unknown;
  text?: unknown;
  status?: unknown;
  expectedRevision?: unknown;
  bugPoint?: unknown;
}
export interface DevAnnotationStoreOptions {
  rootDir: string;
  now?: () => number;
  lockTimeoutMs?: number;
  idFactory?: (nowMs: number) => string;
}
export interface DevAnnotationReadResult {
  annotations: DevAnnotationRecord[];
  skippedLines: number;
  missing: boolean;
}
export class DevAnnotationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DevAnnotationValidationError';
  }
}
export class DevAnnotationNotFoundError extends Error {}
export class DevAnnotationConflictError extends Error {}
function optionalString(value: unknown, field: string, max: number): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw new DevAnnotationValidationError(`${field} must be a string`);
  if (value.length > max) throw new DevAnnotationValidationError(`${field} too long (max ${max})`);
  return value;
}
function requiredString(value: unknown, field: string, max: number): string {
  if (typeof value !== 'string' || value.trim() === '') throw new DevAnnotationValidationError(`${field} must be a non-empty string`);
  if (value.length > max) throw new DevAnnotationValidationError(`${field} too long (max ${max})`);
  return value;
}
function optionalLinkedId(value: unknown, field: string, pattern: RegExp): string | null {
  const linked = optionalString(value, field, 100);
  if (linked !== null && !pattern.test(linked)) throw new DevAnnotationValidationError(`${field} has invalid format`);
  return linked;
}
function parseBoolean(value: unknown, field: string): boolean {
  if (value === undefined) return false;
  if (typeof value !== 'boolean') throw new DevAnnotationValidationError(`${field} must be a boolean`);
  return value;
}
function finiteNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new DevAnnotationValidationError(`${field} must be a finite number`);
  return value;
}
function parseRect(value: unknown): AnnotationRect | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'object' || Array.isArray(value)) throw new DevAnnotationValidationError('rect must be an object');
  const record = value as Record<string, unknown>;
  return { left: finiteNumber(record.left, 'rect.left'), top: finiteNumber(record.top, 'rect.top'), width: finiteNumber(record.width, 'rect.width'), height: finiteNumber(record.height, 'rect.height') };
}
function parseViewport(value: unknown): AnnotationViewport | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'object' || Array.isArray(value)) throw new DevAnnotationValidationError('viewport must be an object');
  const record = value as Record<string, unknown>;
  return { width: finiteNumber(record.width, 'viewport.width'), height: finiteNumber(record.height, 'viewport.height') };
}
function parseStatus(value: unknown): AnnotationStatus {
  if (value === undefined) return 'open';
  if (typeof value === 'string' && (ANNOTATION_STATUSES as readonly string[]).includes(value)) return value as AnnotationStatus;
  throw new DevAnnotationValidationError(`status must be one of ${ANNOTATION_STATUSES.join(', ')}`);
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function isValidRecord(value: unknown): value is DevAnnotationRecord {
  if (!isRecord(value)) return false;
  const record = value as Record<string, unknown>;
  return record.schema === DEV_ANNOTATION_SCHEMA
    && typeof record.id === 'string'
    && ANNOTATION_ID_PATTERN.test(record.id)
    && typeof record.revision === 'number'
    && Number.isInteger(record.revision)
    && record.revision > 0
    && typeof record.createdAt === 'string'
    && typeof record.updatedAt === 'string'
    && typeof record.selector === 'string'
    && record.selector.trim() !== ''
    && typeof record.tag === 'string'
    && (record.testid === null || typeof record.testid === 'string')
    && (record.dataPath === null || typeof record.dataPath === 'string')
    && (record.dataNav === null || typeof record.dataNav === 'string')
    && typeof record.text === 'string'
    && typeof record.note === 'string'
    && (record.rect === null || isRecord(record.rect))
    && (record.viewport === null || isRecord(record.viewport))
    && typeof record.route === 'string'
    && typeof record.url === 'string'
    && (record.traceId === undefined || record.traceId === null || (typeof record.traceId === 'string' && TRACE_ID_PATTERN.test(record.traceId)))
    && (record.stepId === undefined || record.stepId === null || (typeof record.stepId === 'string' && STEP_ID_PATTERN.test(record.stepId)))
    && (record.bugPoint === undefined || typeof record.bugPoint === 'boolean')
    && (record.status === 'open' || record.status === 'resolved' || record.status === 'deleted');
}
/** 折叠 append-only 日志：同 id 取 revision 最大；同 revision 取后写。 */
export function foldAnnotations(records: DevAnnotationRecord[]): DevAnnotationRecord[] {
  const latest = new Map<string, DevAnnotationRecord>();
  for (const record of records) {
    const previous = latest.get(record.id);
    if (!previous || record.revision >= previous.revision) latest.set(record.id, record);
  }
  return [...latest.values()].sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id));
}
export class DevAnnotationStore {
  readonly rootDir: string;
  readonly annotationsFile: string;
  readonly lockFile: string;
  private readonly now: () => number;
  private readonly lockTimeoutMs: number | undefined;
  private readonly idFactory: (nowMs: number) => string;
  constructor(options: DevAnnotationStoreOptions) {
    this.rootDir = path.resolve(options.rootDir);
    this.annotationsFile = path.join(this.rootDir, '.chorus', 'dev-annotations.jsonl');
    this.lockFile = path.join(this.rootDir, '.chorus', 'dev-annotations.lock');
    this.now = options.now ?? Date.now;
    this.lockTimeoutMs = options.lockTimeoutMs;
    this.idFactory = options.idFactory ?? ((nowMs) => `ann-${nowMs.toString(36)}-${randomUUID().slice(0, 8)}`);
  }
  private readRaw(): { records: DevAnnotationRecord[]; skippedLines: number; missing: boolean } {
    const result = readJsonlTolerant<unknown>(this.annotationsFile);
    const records: DevAnnotationRecord[] = [];
    let skippedLines = result.skippedLines;
    for (const record of result.records) {
      if (isValidRecord(record)) records.push(record);
      else skippedLines += 1;
    }
    return { records, skippedLines, missing: result.missing };
  }
  read(): DevAnnotationReadResult {
    const result = this.readRaw();
    return { annotations: foldAnnotations(result.records).filter((record) => record.status !== 'deleted'), skippedLines: result.skippedLines, missing: result.missing };
  }
  list(): DevAnnotationRecord[] {
    return this.read().annotations;
  }
  create(input: DevAnnotationCreateInput): DevAnnotationRecord {
    if (!isRecord(input)) throw new DevAnnotationValidationError('body must be an object');
    const selector = requiredString(input.selector, 'selector', MAX_SELECTOR_LENGTH);
    const nowMs = this.now();
    return withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, () => {
      const now = new Date(nowMs).toISOString();
      const record: DevAnnotationRecord = {
        schema: DEV_ANNOTATION_SCHEMA,
        id: this.uniqueId(nowMs),
        revision: 1,
        createdAt: now,
        updatedAt: now,
        selector,
        tag: optionalString(input.tag, 'tag', 200) ?? '',
        testid: optionalString(input.testid, 'testid', 500),
        dataPath: optionalString(input.dataPath, 'dataPath', 1000),
        dataNav: optionalString(input.dataNav, 'dataNav', 200),
        text: optionalString(input.text, 'text', MAX_TEXT_LENGTH) ?? '',
        note: optionalString(input.note, 'note', MAX_NOTE_LENGTH) ?? '',
        rect: parseRect(input.rect),
        viewport: parseViewport(input.viewport),
        route: optionalString(input.route, 'route', MAX_ROUTE_LENGTH) ?? '',
        url: optionalString(input.url, 'url', 4000) ?? '',
        status: parseStatus(input.status),
        traceId: optionalLinkedId(input.traceId, 'traceId', TRACE_ID_PATTERN),
        stepId: optionalLinkedId(input.stepId, 'stepId', STEP_ID_PATTERN),
        bugPoint: parseBoolean(input.bugPoint, 'bugPoint'),
      };
      mkdirSync(path.dirname(this.annotationsFile), { recursive: true });
      appendFileSync(this.annotationsFile, `${JSON.stringify(record)}\n`);
      return record;
    });
  }
  update(id: string, patch: DevAnnotationPatch): DevAnnotationRecord {
    if (typeof id !== 'string' || !ANNOTATION_ID_PATTERN.test(id)) throw new DevAnnotationValidationError('invalid annotation id');
    if (!isRecord(patch)) throw new DevAnnotationValidationError('body must be an object');
    const hasPatch = ['note', 'selector', 'text', 'status', 'bugPoint'].some((key) => (patch as Record<string, unknown>)[key] !== undefined);
    if (!hasPatch) throw new DevAnnotationValidationError('patch must include note/selector/text/status/bugPoint');
    const expected = patch.expectedRevision;
    if (expected !== undefined && (typeof expected !== 'number' || !Number.isInteger(expected) || expected < 1)) {
      throw new DevAnnotationValidationError('expectedRevision must be a positive integer');
    }
    return withBoardLock({ path: this.lockFile, timeoutMs: this.lockTimeoutMs }, () => {
      const current = this.read().annotations.find((record) => record.id === id);
      if (!current) throw new DevAnnotationNotFoundError('annotation not found');
      if (expected !== undefined && expected !== current.revision) throw new DevAnnotationConflictError('revision conflict');
      const now = new Date(this.now()).toISOString();
      const record: DevAnnotationRecord = {
        ...current,
        revision: current.revision + 1,
        updatedAt: now,
        selector: patch.selector === undefined ? current.selector : requiredString(patch.selector, 'selector', MAX_SELECTOR_LENGTH),
        text: patch.text === undefined ? current.text : optionalString(patch.text, 'text', MAX_TEXT_LENGTH) ?? '',
        note: patch.note === undefined ? current.note : optionalString(patch.note, 'note', MAX_NOTE_LENGTH) ?? '',
        status: patch.status === undefined ? current.status : parseStatus(patch.status),
        bugPoint: patch.bugPoint === undefined ? current.bugPoint === true : parseBoolean(patch.bugPoint, 'bugPoint'),
      };
      mkdirSync(path.dirname(this.annotationsFile), { recursive: true });
      appendFileSync(this.annotationsFile, `${JSON.stringify(record)}\n`);
      return record;
    });
  }
  private uniqueId(nowMs: number): string {
    const existing = new Set(this.read().annotations.map((record) => record.id));
    let id = this.idFactory(nowMs);
    if (!ANNOTATION_ID_PATTERN.test(id) || existing.has(id)) id = `ann-${nowMs.toString(36)}-${randomUUID().slice(0, 8)}`;
    return id;
  }
}