/** DecisionUpdateInput 校验：pending 内容修正的字段白名单 + 长度/敏感信息限制。 */
import { DECISION_RISK_LEVELS } from './protocol.js';
import type { DecisionOption, DecisionRisk, DecisionUpdateInput } from './protocol.js';
import type { DecisionValidation } from './validation.js';
import { containsSensitiveData } from './validation.js';

const MAX_TITLE = 200;
const MAX_SUMMARY = 4000;
const MAX_OPTION_ID = 40;
const MAX_OPTION_LABEL = 120;
const MAX_OPTION_DETAIL = 500;
const MAX_RECOMMENDATION = 500;
const MAX_RISK_TEXT = 1000;
const MAX_OPTIONS = 8;
const UPDATE_FIELDS = new Set(['expectedRevision', 'title', 'summary', 'options', 'recommendation', 'risk', 'actor']);

const fail = <T>(detail: string): DecisionValidation<T> => ({ ok: false, detail });
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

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

function validateOptions(value: unknown): DecisionValidation<DecisionOption[]> {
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

function validateRisk(value: unknown): DecisionValidation<DecisionRisk | null> {
  if (value === null) return { ok: true, value: null };
  if (!isRecord(value)) return fail('risk must be an object or null');
  const level = value.level;
  if (typeof level !== 'string' || !(DECISION_RISK_LEVELS as readonly string[]).includes(level)) return fail(`risk.level must be one of ${DECISION_RISK_LEVELS.join('/')}`);
  const impact = readOptionalString(value, 'impact', MAX_RISK_TEXT);
  const notes = readOptionalString(value, 'notes', MAX_RISK_TEXT);
  if (impact === null || notes === null) return fail('risk impact/notes too long');
  if (value.reversible !== undefined && typeof value.reversible !== 'boolean') return fail('risk.reversible must be boolean');
  return { ok: true, value: { level: level as DecisionRisk['level'], ...(impact ? { impact } : {}), ...(notes ? { notes } : {}), ...(value.reversible === undefined ? {} : { reversible: value.reversible as boolean }) } };
}

/** pending 内容修正：白名单字段 + 与 create 相同的长度/敏感信息限制。 */
export function validateDecisionUpdate(value: unknown): DecisionValidation<DecisionUpdateInput> {
  if (!isRecord(value)) return fail('body must be a JSON object');
  if (value.actor !== undefined && value.actor !== 'user') return fail('actor must be user');
  for (const key of Object.keys(value)) if (!UPDATE_FIELDS.has(key)) return fail(`field not editable: ${key}`);
  const expectedRevision = value.expectedRevision;
  if (typeof expectedRevision !== 'number' || !Number.isInteger(expectedRevision) || expectedRevision < 1) return fail('expectedRevision must be a positive integer');
  const content = Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'actor'));
  if (containsSensitiveData(content)) return fail('update contains key/secret-like content');
  const hasContent = value.title !== undefined || value.summary !== undefined || value.options !== undefined || value.recommendation !== undefined || value.risk !== undefined;
  if (!hasContent) return fail('update requires at least one editable field');
  const update: DecisionUpdateInput = { expectedRevision };
  if (value.title !== undefined) {
    const title = readString(value, 'title', 1, MAX_TITLE);
    if (title === null) return fail(`title must be 1..${MAX_TITLE} chars`);
    update.title = title;
  }
  if (value.summary !== undefined) {
    const summary = readString(value, 'summary', 1, MAX_SUMMARY);
    if (summary === null) return fail(`summary must be 1..${MAX_SUMMARY} chars`);
    update.summary = summary;
  }
  if (value.options !== undefined) {
    const options = validateOptions(value.options);
    if (!options.ok) return options;
    update.options = options.value;
  }
  if (value.recommendation !== undefined) {
    if (value.recommendation === null) update.recommendation = null;
    else {
      if (!isRecord(value.recommendation)) return fail('recommendation must be an object or null');
      const optionId = readString(value.recommendation, 'optionId', 1, MAX_OPTION_ID);
      const why = readString(value.recommendation, 'why', 1, MAX_RECOMMENDATION);
      if (optionId === null || why === null) return fail('recommendation requires optionId and why');
      update.recommendation = { optionId, why };
    }
  }
  if (value.risk !== undefined) {
    const risk = validateRisk(value.risk);
    if (!risk.ok) return risk;
    update.risk = risk.value;
  }
  return { ok: true, value: update };
}
