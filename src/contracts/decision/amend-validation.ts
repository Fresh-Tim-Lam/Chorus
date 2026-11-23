/**
 * task-256：已决未落地拍板更正输入校验（纯函数）。
 *
 * 白名单只含 expectedRevision/action/optionId/note/summary/confirm；
 * actor/status/revision/evidence/reason 等只读字段出现即失败，不静默忽略。
 * confirm:'affects-execution' 必填，与 UI 二次确认形成双保险（RA7）。
 */
import { DECISION_ACTIONS } from './protocol.js';
import type { DecisionAction } from './protocol.js';
import type { DecisionAmendInput } from './amendment.js';
import { containsSensitiveData } from './validation.js';

export type DecisionAmendFailureCode =
  | 'confirmation-required'
  | 'invalid-amendment'
  | 'invalid-action'
  | 'option-required'
  | 'invalid-summary'
  | 'invalid-note'
  | 'invalid-expected-revision'
  | 'sensitive-data';

export type DecisionAmendValidation =
  | { ok: true; value: DecisionAmendInput }
  | { ok: false; code: DecisionAmendFailureCode; detail: string };

const MAX_SUMMARY = 4000;
const MAX_NOTE = 2000;
const MAX_OPTION_ID = 40;
const AMEND_FIELDS = new Set(['expectedRevision', 'action', 'optionId', 'note', 'summary', 'confirm', 'actor']);

const fail = (code: DecisionAmendFailureCode, detail: string): DecisionAmendValidation => ({ ok: false, code, detail });
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

function optionalString(value: Record<string, unknown>, key: string, max: number): string | undefined | null {
  if (value[key] === undefined) return undefined;
  if (typeof value[key] !== 'string') return null;
  const trimmed = (value[key] as string).trim();
  return trimmed.length <= max ? trimmed : null;
}

/** 更正输入校验：确认凭证、白名单、action/optionId/note/summary 与敏感信息。 */
export function validateDecisionAmend(value: unknown): DecisionAmendValidation {
  if (!isRecord(value)) return fail('invalid-amendment', 'body must be a JSON object');
  // actor 由路由强制为 user；这里只接受该值，不进入返回的白名单请求。
  if (value.actor !== undefined && value.actor !== 'user') return fail('invalid-amendment', 'actor must be user');
  if (value.confirm !== 'affects-execution') return fail('confirmation-required', "confirm must be 'affects-execution'");
  for (const key of Object.keys(value)) {
    if (!AMEND_FIELDS.has(key)) return fail('invalid-amendment', `field not amendable: ${key}`);
  }
  const expectedRevision = value.expectedRevision;
  if (typeof expectedRevision !== 'number' || !Number.isInteger(expectedRevision) || expectedRevision < 1) {
    return fail('invalid-expected-revision', 'expectedRevision must be a positive integer');
  }
  const action = value.action;
  if (typeof action !== 'string' || !(DECISION_ACTIONS as readonly string[]).includes(action)) {
    return fail('invalid-action', `action must be one of ${DECISION_ACTIONS.join('/')}`);
  }
  const optionId = optionalString(value, 'optionId', MAX_OPTION_ID);
  if (optionId === null) return fail('invalid-amendment', `optionId must be <=${MAX_OPTION_ID} chars`);
  const note = optionalString(value, 'note', MAX_NOTE);
  if (note === null) return fail('invalid-note', `note must be <=${MAX_NOTE} chars`);
  if (action === 'choose' && (optionId === undefined || optionId === '')) return fail('option-required', 'choose action requires optionId');
  if (action !== 'choose' && optionId !== undefined) return fail('invalid-amendment', 'optionId is only valid for choose');
  if (action === 'request_changes' && (note === undefined || note === '')) return fail('invalid-note', 'request_changes requires note');
  let summary: string | undefined;
  if (value.summary !== undefined) {
    if (typeof value.summary !== 'string') return fail('invalid-summary', 'summary must be a string');
    const trimmed = value.summary.trim();
    if (trimmed.length < 1 || trimmed.length > MAX_SUMMARY) return fail('invalid-summary', `summary must be 1..${MAX_SUMMARY} chars`);
    summary = trimmed;
  }
  if (containsSensitiveData({ action, optionId, note, summary })) return fail('sensitive-data', 'amendment contains key/secret-like content');
  return {
    ok: true,
    value: {
      expectedRevision,
      action: action as DecisionAction,
      ...(optionId ? { optionId } : {}),
      ...(note ? { note } : {}),
      ...(summary === undefined ? {} : { summary }),
      confirm: 'affects-execution',
    },
  };
}
