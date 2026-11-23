/** handoff packet 构建与严格校验。 */
import { createHash } from 'node:crypto';
import { isSanitizedText, normalizeRelativePath, sanitizeText } from './redaction.js';
import {
  ContextHandoffError,
  HANDOFF_LIMITS,
  HANDOFF_SCHEMA_VERSION,
  type HandoffDecisionRef,
  type HandoffPacket,
  type HandoffPacketInput,
  type HandoffTaskRef,
} from './types.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ContextHandoffError('invalid-schema', `${label} must be a finite number`);
  }
  return value;
}

function requiredText(value: unknown, label: string, maxLength: number): string {
  const text = sanitizeText(value, maxLength);
  if (text === '') throw new ContextHandoffError('invalid-schema', `${label} must not be empty`);
  return text;
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!isRecord(value)) return value;
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) result[key] = canonicalize(value[key]);
  return result;
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

export function digestPacket(packet: Omit<HandoffPacket, 'digest'>): string {
  return createHash('sha256').update(canonicalJson(packet)).digest('hex');
}

function taskRefs(values: readonly unknown[]): HandoffTaskRef[] {
  if (!Array.isArray(values)) return [];
  const refs: HandoffTaskRef[] = [];
  for (const value of values) {
    if (!isRecord(value)) continue;
    const id = sanitizeText(value.id, HANDOFF_LIMITS.id);
    if (id === '') continue;
    refs.push({
      id,
      subject: sanitizeText(value.subject ?? value.title, HANDOFF_LIMITS.shortText),
      status: sanitizeText(value.status, HANDOFF_LIMITS.shortText),
      owner: sanitizeText(value.owner ?? value.ownerId, HANDOFF_LIMITS.id),
    });
    if (refs.length >= HANDOFF_LIMITS.activeTasks) break;
  }
  return refs;
}

function decisionRefs(values: readonly unknown[]): HandoffDecisionRef[] {
  if (!Array.isArray(values)) return [];
  const refs: HandoffDecisionRef[] = [];
  for (const value of values) {
    if (!isRecord(value)) continue;
    const id = sanitizeText(value.id, HANDOFF_LIMITS.id);
    if (id === '') continue;
    refs.push({
      id,
      status: sanitizeText(value.status, HANDOFF_LIMITS.shortText),
      title: sanitizeText(value.title, HANDOFF_LIMITS.shortText),
    });
    if (refs.length >= HANDOFF_LIMITS.recentDecisions) break;
  }
  return refs;
}

function textList(values: readonly unknown[], limit: number): string[] {
  if (!Array.isArray(values)) return [];
  const result: string[] = [];
  for (const value of values) {
    const text = sanitizeText(value, HANDOFF_LIMITS.nextStep);
    if (text !== '') result.push(text);
    if (result.length >= limit) break;
  }
  return result;
}

function pathList(values: readonly unknown[], limit: number): string[] {
  if (!Array.isArray(values)) return [];
  const result: string[] = [];
  for (const value of values) {
    const normalized = normalizeRelativePath(value);
    if (!result.includes(normalized)) result.push(normalized);
    if (result.length >= limit) break;
  }
  return result;
}

export function createHandoffPacket(input: HandoffPacketInput): HandoffPacket {
  if (!isRecord(input)) throw new ContextHandoffError('invalid-schema', 'input must be an object');
  const createdAt = finiteNumber(input.createdAt, 'createdAt');
  const body: Omit<HandoffPacket, 'digest'> = {
    version: HANDOFF_SCHEMA_VERSION,
    createdAt,
    triggerReason: requiredText(input.triggerReason, 'triggerReason', HANDOFF_LIMITS.triggerReason),
    sourceSessionId: requiredText(input.sourceSessionId, 'sourceSessionId', HANDOFF_LIMITS.sessionId),
    activeTasks: taskRefs(input.activeTasks),
    recentDecisions: decisionRefs(input.recentDecisions),
    nextSteps: textList(input.nextSteps, HANDOFF_LIMITS.nextSteps),
    sourcePaths: pathList(input.sourcePaths, HANDOFF_LIMITS.sourcePaths),
    memoryCardPaths: pathList(input.memoryCardPaths, HANDOFF_LIMITS.memoryCardPaths),
  };
  return { ...body, digest: digestPacket(body) };
}

const PACKET_KEYS = [
  'version', 'createdAt', 'triggerReason', 'sourceSessionId', 'activeTasks',
  'recentDecisions', 'nextSteps', 'sourcePaths', 'memoryCardPaths', 'digest',
] as const;

function assertKeys(value: Record<string, unknown>): void {
  const keys = Object.keys(value);
  if (keys.length !== PACKET_KEYS.length || keys.some((key) => !(PACKET_KEYS as readonly string[]).includes(key))) {
    throw new ContextHandoffError('invalid-schema', 'unexpected packet fields');
  }
}

function assertTaskRefs(values: unknown): asserts values is HandoffTaskRef[] {
  if (!Array.isArray(values) || values.length > HANDOFF_LIMITS.activeTasks) {
    throw new ContextHandoffError('invalid-schema', 'invalid activeTasks');
  }
  for (const value of values) {
    if (!isRecord(value) || Object.keys(value).length !== 4) throw new ContextHandoffError('invalid-schema', 'invalid active task');
    if (!isSanitizedText(value.id, HANDOFF_LIMITS.id) || value.id === '') throw new ContextHandoffError('invalid-schema', 'invalid task id');
    if (!isSanitizedText(value.subject, HANDOFF_LIMITS.shortText)) throw new ContextHandoffError('invalid-schema', 'invalid task subject');
    if (!isSanitizedText(value.status, HANDOFF_LIMITS.shortText)) throw new ContextHandoffError('invalid-schema', 'invalid task status');
    if (!isSanitizedText(value.owner, HANDOFF_LIMITS.id)) throw new ContextHandoffError('invalid-schema', 'invalid task owner');
  }
}

function assertDecisionRefs(values: unknown): asserts values is HandoffDecisionRef[] {
  if (!Array.isArray(values) || values.length > HANDOFF_LIMITS.recentDecisions) {
    throw new ContextHandoffError('invalid-schema', 'invalid recentDecisions');
  }
  for (const value of values) {
    if (!isRecord(value) || Object.keys(value).length !== 3) throw new ContextHandoffError('invalid-schema', 'invalid decision');
    if (!isSanitizedText(value.id, HANDOFF_LIMITS.id) || value.id === '') throw new ContextHandoffError('invalid-schema', 'invalid decision id');
    if (!isSanitizedText(value.status, HANDOFF_LIMITS.shortText)) throw new ContextHandoffError('invalid-schema', 'invalid decision status');
    if (!isSanitizedText(value.title, HANDOFF_LIMITS.shortText)) throw new ContextHandoffError('invalid-schema', 'invalid decision title');
  }
}

function assertTextArray(values: unknown, limit: number, maxLength: number, label: string): asserts values is string[] {
  if (!Array.isArray(values) || values.length > limit || !values.every((item) => isSanitizedText(item, maxLength))) {
    throw new ContextHandoffError('invalid-schema', `invalid ${label}`);
  }
}

function assertPathArray(values: unknown, limit: number, label: string): asserts values is string[] {
  if (!Array.isArray(values) || values.length > limit) throw new ContextHandoffError('invalid-schema', `invalid ${label}`);
  for (const value of values) {
    if (typeof value !== 'string' || normalizeRelativePath(value) !== value) {
      throw new ContextHandoffError('invalid-schema', `invalid ${label} path`);
    }
  }
}

export function validateHandoffPacket(value: unknown): HandoffPacket {
  if (!isRecord(value)) throw new ContextHandoffError('invalid-schema', 'packet must be an object');
  assertKeys(value);
  if (value.version !== HANDOFF_SCHEMA_VERSION) throw new ContextHandoffError('unsupported-version', String(value.version));
  finiteNumber(value.createdAt, 'createdAt');
  if (!isSanitizedText(value.triggerReason, HANDOFF_LIMITS.triggerReason) || value.triggerReason === '') {
    throw new ContextHandoffError('invalid-schema', 'invalid triggerReason');
  }
  if (!isSanitizedText(value.sourceSessionId, HANDOFF_LIMITS.sessionId) || value.sourceSessionId === '') {
    throw new ContextHandoffError('invalid-schema', 'invalid sourceSessionId');
  }
  assertTaskRefs(value.activeTasks);
  assertDecisionRefs(value.recentDecisions);
  assertTextArray(value.nextSteps, HANDOFF_LIMITS.nextSteps, HANDOFF_LIMITS.nextStep, 'nextSteps');
  assertPathArray(value.sourcePaths, HANDOFF_LIMITS.sourcePaths, 'sourcePaths');
  assertPathArray(value.memoryCardPaths, HANDOFF_LIMITS.memoryCardPaths, 'memoryCardPaths');
  if (typeof value.digest !== 'string' || !/^[0-9a-f]{64}$/.test(value.digest)) {
    throw new ContextHandoffError('digest-mismatch', 'invalid digest format');
  }
  const { digest, ...body } = value;
  if (digestPacket(body as Omit<HandoffPacket, 'digest'>) !== digest) {
    throw new ContextHandoffError('digest-mismatch', 'packet digest does not match payload');
  }
  return value as unknown as HandoffPacket;
}
