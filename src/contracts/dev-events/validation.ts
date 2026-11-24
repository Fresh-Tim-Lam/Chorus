/**
 * 研发事件校验与脱敏（纯函数，不做文件 IO）。
 * 未知 kind 标 unknown；字段非法 fail closed；reason/evidence 短文本脱敏但不记正文。
 */
import {
  DEV_EVENT_KINDS,
  DEV_EVENT_LIMITS,
  DEV_EVENT_SCHEMA,
  type DevEvent,
  type DevEventKind,
  type DevEventParseResult,
} from './protocol.js';

const SECRET_PATTERNS: RegExp[] = [
  /DEEPSEEK_API_KEY\s*[=:]\s*\S+/gi,
  /\bsk-[A-Za-z0-9_-]{8,}\b/g,
  /\bBearer\s+[A-Za-z0-9._-]{8,}\b/gi,
];

export class DevEventValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DevEventValidationError';
  }
}

/** 短文本脱敏；不尝试恢复原文，不记录命中内容。 */
export function redactDevEventText(value: string): string {
  let text = value;
  for (const pattern of SECRET_PATTERNS) text = text.replace(pattern, '[redacted]');
  return text;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function optionalText(value: unknown, field: keyof typeof DEV_EVENT_LIMITS, errors: string[]): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    errors.push(`${field} must be a string`);
    return undefined;
  }
  const limit = DEV_EVENT_LIMITS[field];
  if (value.length > limit) {
    errors.push(`${field} exceeds ${limit} chars`);
    return undefined;
  }
  return redactDevEventText(value);
}

function evidenceList(value: unknown, errors: string[]): string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) {
    errors.push('evidence must be an array');
    return undefined;
  }
  if (value.length > DEV_EVENT_LIMITS.evidenceItems) {
    errors.push(`evidence exceeds ${DEV_EVENT_LIMITS.evidenceItems} items`);
    return undefined;
  }
  const list: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') {
      errors.push('evidence item must be a string');
      return undefined;
    }
    if (item.length > DEV_EVENT_LIMITS.evidenceItem) {
      errors.push('evidence item exceeds limit');
      return undefined;
    }
    list.push(redactDevEventText(item));
  }
  return list;
}

/** 解析单行 JSON；未知 kind 返回 unknown，非法字段返回 invalid 并列出原因。 */
export function parseDevEvent(line: string): DevEventParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(line);
  } catch {
    return { status: 'invalid', errors: ['invalid JSON'] };
  }
  if (!isRecord(raw)) return { status: 'invalid', errors: ['event must be an object'] };
  const kind = typeof raw.kind === 'string' ? raw.kind : '';
  if (!DEV_EVENT_KINDS.includes(kind as DevEventKind)) return { status: 'unknown', kind, errors: ['unknown kind'] };
  const errors: string[] = [];
  if (raw.schema !== undefined && raw.schema !== DEV_EVENT_SCHEMA) errors.push('unsupported schema');
  if (typeof raw.ts !== 'number' || !Number.isFinite(raw.ts) || raw.ts < 0) errors.push('ts must be a non-negative finite number');
  const actor = optionalText(raw.actor, 'actor', errors);
  if (actor === undefined || actor.trim() === '') errors.push('actor is required');
  const task = optionalText(raw.task, 'task', errors);
  const id = optionalText(raw.id, 'id', errors);
  const ref = optionalText(raw.ref, 'ref', errors);
  const reason = optionalText(raw.reason, 'reason', errors);
  const evidence = evidenceList(raw.evidence, errors);
  if (errors.length > 0) return { status: 'invalid', kind, errors };
  return {
    status: 'valid',
    event: {
      ...(raw.schema !== undefined ? { schema: DEV_EVENT_SCHEMA } : {}),
      ts: raw.ts as number,
      kind: kind as DevEventKind,
      actor: actor as string,
      ...(task !== undefined ? { task } : {}),
      ...(id !== undefined ? { id } : {}),
      ...(ref !== undefined ? { ref } : {}),
      ...(reason !== undefined ? { reason } : {}),
      ...(evidence !== undefined ? { evidence } : {}),
    },
    kind,
    errors: [],
  };
}

export function isDevEvent(value: unknown): value is DevEvent {
  if (!isRecord(value)) return false;
  return parseDevEvent(JSON.stringify(value)).status === 'valid';
}
