/** DecisionRequest 输入校验（S3-3d）：只接受结构化字段，校验长度/选项/敏感信息；视觉交互另行设计。 */
import { DECISION_ACTIONS, DECISION_CATEGORIES, DECISION_KINDS, DECISION_RISK_LEVELS } from './protocol.js';
import type {
  DecisionAction,
  DecisionCancelInput,
  DecisionCategory,
  DecisionDefaultAction,
  DecisionEvidence,
  DecisionEvidenceLocator,
  DecisionInput,
  DecisionKind,
  DecisionOption,
  DecisionRecommendation,
  DecisionRequestedBy,
  DecisionResolveInput,
  DecisionRisk,
} from './protocol.js';

export {
  DECISION_ACTIONS,
  DECISION_CATEGORIES,
  DECISION_KINDS,
  DECISION_RISK_LEVELS,
  DECISION_SCHEMA,
  DECISION_STATUSES,
} from './protocol.js';
export { validateDecisionUpdate } from './update-validation.js';
export type {
  DecisionAction,
  DecisionCategory,
  DecisionCancellation,
  DecisionCancelInput,
  DecisionDefaultAction,
  DecisionEdit,
  DecisionEvidence,
  DecisionEvidenceLocator,
  DecisionInput,
  DecisionKind,
  DecisionOption,
  DecisionRecord,
  DecisionRecommendation,
  DecisionRequestedBy,
  DecisionResolveInput,
  DecisionResolution,
  DecisionRisk,
  DecisionStatus,
  DecisionUpdateInput,
} from './protocol.js';

export type DecisionValidation<T> = { ok: true; value: T } | { ok: false; detail: string };

const MAX_TITLE = 200;
const MAX_SUMMARY = 4000;
const MAX_KEY = 200;
const MAX_OPTION_ID = 40;
const MAX_OPTION_LABEL = 120;
const MAX_OPTION_DETAIL = 500;
const MAX_RECOMMENDATION = 500;
const MAX_RISK_TEXT = 1000;
const MAX_EVIDENCE = 10;
const MAX_EVIDENCE_LABEL = 120;
const MAX_EVIDENCE_EXCERPT = 1000;
const MAX_EVIDENCE_PATH = 500;
const MAX_NOTE = 2000;
const MAX_CANCEL_REASON = 1000;
const MAX_ACTOR = 100;
const MAX_OPTIONS = 8;
const MAX_LINE = 1_000_000;
const BLOCK_ID_RE = /^[A-Za-z0-9._:-]{1,120}$/;

function fail<T>(detail: string): DecisionValidation<T> {
  return { ok: false, detail };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(record: Record<string, unknown>, key: string, min: number, max: number): string | null {
  const value = record[key];
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length >= min && trimmed.length <= max ? trimmed : null;
}

function readOptionalString(record: Record<string, unknown>, key: string, max: number): string | undefined | null {
  if (record[key] === undefined) return undefined;
  if (typeof record[key] !== 'string') return null;
  const trimmed = (record[key] as string).trim();
  return trimmed.length <= max ? trimmed : null;
}

export function validateDecisionInput(value: unknown, now: number): DecisionValidation<DecisionInput> {
  if (!isRecord(value)) return fail('body must be a JSON object');
  if (containsSensitiveData(value)) return fail('decision contains key/secret-like content');
  const category = value.category === undefined ? 'product' : value.category;
  if (typeof category !== 'string' || !(DECISION_CATEGORIES as readonly string[]).includes(category)) return fail(`category must be one of ${DECISION_CATEGORIES.join('/')}`);
  const idempotencyKey = readString(value, 'idempotencyKey', 1, MAX_KEY);
  if (idempotencyKey === null) return fail(`idempotencyKey must be 1..${MAX_KEY} chars`);
  const title = readString(value, 'title', 1, MAX_TITLE);
  if (title === null) return fail(`title must be 1..${MAX_TITLE} chars`);
  const summary = readString(value, 'summary', 1, MAX_SUMMARY);
  if (summary === null) return fail(`summary must be 1..${MAX_SUMMARY} chars`);
  const kind = value.kind;
  if (typeof kind !== 'string' || !(DECISION_KINDS as readonly string[]).includes(kind)) return fail(`kind must be one of ${DECISION_KINDS.join('/')}`);
  if (typeof value.blocking !== 'boolean') return fail('blocking must be boolean');
  const requestedByValue = value.requestedBy;
  let requestedBy: DecisionRequestedBy | undefined;
  if (requestedByValue !== undefined) {
    if (!isRecord(requestedByValue)) return fail('requestedBy must be an object');
    const member = readOptionalString(requestedByValue, 'member', 200);
    const task = readOptionalString(requestedByValue, 'task', 200);
    const command = readOptionalString(requestedByValue, 'command', 200);
    if (member === null || task === null || command === null) return fail('requestedBy fields must be <=200 chars');
    requestedBy = { ...(member ? { member } : {}), ...(task ? { task } : {}), ...(command ? { command } : {}) };
    if (Object.keys(requestedBy).length === 0) return fail('requestedBy must contain member/task/command');
  }
  const optionsValidation = validateOptions(value.options);
  if (!optionsValidation.ok) return optionsValidation;
  const options = optionsValidation.value;
  if (kind === 'choose' && options.length === 0) return fail('kind=choose requires options');
  const optionIds = new Set(options.map((option) => option.id));
  let recommendation: DecisionRecommendation | undefined;
  if (value.recommendation !== undefined) {
    if (!isRecord(value.recommendation)) return fail('recommendation must be an object');
    const optionId = readString(value.recommendation, 'optionId', 1, MAX_OPTION_ID);
    const why = readString(value.recommendation, 'why', 1, MAX_RECOMMENDATION);
    if (optionId === null || why === null) return fail('recommendation requires optionId and why');
    if (!optionIds.has(optionId)) return fail('recommendation.optionId must exist in options');
    recommendation = { optionId, why };
  }
  let risk: DecisionRisk | undefined;
  if (value.risk !== undefined) {
    if (!isRecord(value.risk)) return fail('risk must be an object');
    const level = value.risk.level;
    if (typeof level !== 'string' || !(DECISION_RISK_LEVELS as readonly string[]).includes(level)) return fail(`risk.level must be one of ${DECISION_RISK_LEVELS.join('/')}`);
    const impact = readOptionalString(value.risk, 'impact', MAX_RISK_TEXT);
    const notes = readOptionalString(value.risk, 'notes', MAX_RISK_TEXT);
    if (impact === null || notes === null) return fail('risk impact/notes too long');
    if (value.risk.reversible !== undefined && typeof value.risk.reversible !== 'boolean') return fail('risk.reversible must be boolean');
    risk = { level: level as DecisionRisk['level'], ...(impact ? { impact } : {}), ...(notes ? { notes } : {}), ...(value.risk.reversible === undefined ? {} : { reversible: value.risk.reversible as boolean }) };
  }
  const evidenceValidation = validateEvidence(value.evidence);
  if (!evidenceValidation.ok) return evidenceValidation;
  let expiresAt: number | undefined;
  if (value.expiresAt !== undefined) {
    if (typeof value.expiresAt !== 'number' || !Number.isFinite(value.expiresAt)) return fail('expiresAt must be an epoch ms number');
    if (value.expiresAt <= now) return fail('expiresAt must be in the future');
    expiresAt = value.expiresAt;
  }
  let defaultAction: DecisionDefaultAction | undefined;
  if (value.defaultAction !== undefined) {
    if (!isRecord(value.defaultAction)) return fail('defaultAction must be an object');
    const action = value.defaultAction.action;
    if (action !== 'approve' && action !== 'reject' && action !== 'choose') return fail('defaultAction.action must be approve/reject/choose');
    const authorizedBy = readString(value.defaultAction, 'authorizedBy', 1, 200);
    if (authorizedBy === null) return fail('defaultAction requires authorizedBy (explicit prior user authorization)');
    const optionId = readOptionalString(value.defaultAction, 'optionId', MAX_OPTION_ID);
    if (optionId === null) return fail('defaultAction.optionId too long');
    if (action === 'choose' && (!optionId || !optionIds.has(optionId))) return fail('defaultAction.choose requires a valid optionId');
    defaultAction = { action, authorizedBy, ...(optionId ? { optionId } : {}) };
  }
  return {
    ok: true,
    value: {
      category: category as DecisionCategory,
      idempotencyKey,
      title,
      summary,
      kind: kind as DecisionKind,
      blocking: value.blocking,
      ...(requestedBy === undefined ? {} : { requestedBy }),
      ...(options.length === 0 ? {} : { options }),
      ...(recommendation === undefined ? {} : { recommendation }),
      ...(risk === undefined ? {} : { risk }),
      ...(evidenceValidation.value.length === 0 ? {} : { evidence: evidenceValidation.value }),
      ...(expiresAt === undefined ? {} : { expiresAt }),
      ...(defaultAction === undefined ? {} : { defaultAction }),
    },
  };
}

export function containsSensitiveData(value: unknown): boolean {
  const text = JSON.stringify(value ?? '');
  return /sk-[A-Za-z0-9_-]{8,}/.test(text)
    || /DEEPSEEK_API_KEY/i.test(text)
    || /Authorization\s*:\s*Bearer/i.test(text)
    || /(?:^|["'\s:])(?:password|passwd|secret|api[_-]?key)\s*[:=]/i.test(text)
    || /Bearer\s+[A-Za-z0-9._-]{12,}/i.test(text);
}

function validateOptions(value: unknown): DecisionValidation<DecisionOption[]> {
  if (value === undefined) return { ok: true, value: [] };
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_OPTIONS) return fail(`options must be an array of 1..${MAX_OPTIONS}`);
  const options: DecisionOption[] = [];
  const ids = new Set<string>();
  for (const [index, item] of value.entries()) {
    if (!isRecord(item)) return fail(`options[${index}] must be an object`);
    const id = readString(item, 'id', 1, MAX_OPTION_ID);
    if (id === null || !/^[A-Za-z0-9_-]+$/.test(id)) return fail(`options[${index}].id must match [A-Za-z0-9_-]{1,${MAX_OPTION_ID}}`);
    if (ids.has(id)) return fail(`duplicate option id: ${id}`);
    ids.add(id);
    const label = readString(item, 'label', 1, MAX_OPTION_LABEL);
    if (label === null) return fail(`options[${index}].label must be 1..${MAX_OPTION_LABEL} chars`);
    const description = readOptionalString(item, 'description', MAX_OPTION_DETAIL);
    const consequence = readOptionalString(item, 'consequence', MAX_OPTION_DETAIL);
    if (description === null || consequence === null) return fail(`options[${index}] description/consequence too long`);
    options.push({ id, label, ...(description ? { description } : {}), ...(consequence ? { consequence } : {}) });
  }
  return { ok: true, value: options };
}

function validateEvidence(value: unknown): DecisionValidation<DecisionEvidence[]> {
  if (value === undefined) return { ok: true, value: [] };
  if (!Array.isArray(value) || value.length > MAX_EVIDENCE) return fail(`evidence must be an array of <=${MAX_EVIDENCE}`);
  const evidence: DecisionEvidence[] = [];
  for (const [index, item] of value.entries()) {
    if (!isRecord(item)) return fail(`evidence[${index}] must be an object`);
    const label = readString(item, 'label', 1, MAX_EVIDENCE_LABEL);
    if (label === null) return fail(`evidence[${index}].label must be 1..${MAX_EVIDENCE_LABEL} chars`);
    const pathValue = readOptionalString(item, 'path', MAX_EVIDENCE_PATH);
    const excerpt = readOptionalString(item, 'excerpt', MAX_EVIDENCE_EXCERPT);
    if (pathValue === null || excerpt === null) return fail(`evidence[${index}] path/excerpt too long`);
    const location = validateEvidenceLocation(item.location, index);
    if (!location.ok) return location;
    evidence.push({ label, ...(pathValue ? { path: pathValue } : {}), ...(excerpt ? { excerpt } : {}), ...(location.value === undefined ? {} : { location: location.value }) });
  }
  return { ok: true, value: evidence };
}

function readLineNumber(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > MAX_LINE) return null;
  return value;
}

/** 行/块定位：非法锚点直接失败（不静默丢弃，避免伪造定位）。 */
function validateEvidenceLocation(value: unknown, index: number): DecisionValidation<DecisionEvidenceLocator | undefined> {
  if (value === undefined) return { ok: true, value: undefined };
  if (!isRecord(value)) return fail(`evidence[${index}].location must be an object`);
  const startLine = value.startLine === undefined ? undefined : readLineNumber(value.startLine);
  const endLine = value.endLine === undefined ? undefined : readLineNumber(value.endLine);
  if (value.startLine !== undefined && startLine === null) return fail(`evidence[${index}].location.startLine must be a positive integer`);
  if (value.endLine !== undefined && endLine === null) return fail(`evidence[${index}].location.endLine must be a positive integer`);
  if (endLine !== undefined && endLine !== null && (startLine === undefined || startLine === null)) return fail(`evidence[${index}].location.endLine requires startLine`);
  if (typeof startLine === 'number' && typeof endLine === 'number' && endLine < startLine) return fail(`evidence[${index}].location.endLine must be >= startLine`);
  let blockId: string | undefined;
  if (value.blockId !== undefined) {
    if (typeof value.blockId !== 'string' || !BLOCK_ID_RE.test(value.blockId)) return fail(`evidence[${index}].location.blockId must match ${BLOCK_ID_RE}`);
    blockId = value.blockId;
  }
  const start = typeof startLine === 'number' ? startLine : undefined;
  const end = typeof endLine === 'number' ? endLine : undefined;
  if (start === undefined && blockId === undefined) return fail(`evidence[${index}].location requires startLine or blockId`);
  return { ok: true, value: { ...(start === undefined ? {} : { startLine: start }), ...(end === undefined ? {} : { endLine: end }), ...(blockId === undefined ? {} : { blockId }) } };
}


export function validateDecisionResolve(value: unknown): DecisionValidation<DecisionResolveInput> {
  if (!isRecord(value)) return fail('body must be a JSON object');
  const action = value.action;
  if (typeof action !== 'string' || !(DECISION_ACTIONS as readonly string[]).includes(action)) return fail(`action must be one of ${DECISION_ACTIONS.join('/')}`);
  const optionId = readOptionalString(value, 'optionId', MAX_OPTION_ID);
  const note = readOptionalString(value, 'note', MAX_NOTE);
  if (optionId === null || note === null) return fail('optionId/note invalid or too long');
  if (action === 'choose' && (optionId === undefined || optionId === '')) return fail('choose action requires optionId');
  if (action === 'request_changes' && (note === undefined || note === '')) return fail('request_changes requires note');
  return { ok: true, value: { action: action as DecisionAction, ...(optionId ? { optionId } : {}), ...(note ? { note } : {}) } };
}

export function validateDecisionCancel(value: unknown): DecisionValidation<DecisionCancelInput> {
  if (!isRecord(value)) return fail('body must be a JSON object');
  const reason = readString(value, 'reason', 1, MAX_CANCEL_REASON);
  if (reason === null) return fail(`reason must be 1..${MAX_CANCEL_REASON} chars`);
  const actor = readOptionalString(value, 'actor', MAX_ACTOR);
  if (actor === null) return fail('actor too long');
  return { ok: true, value: { reason, ...(actor ? { actor } : {}) } };
}
