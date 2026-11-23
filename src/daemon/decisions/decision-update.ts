/** pending ??????:append-only ? revision + lastEdit,expectedRevision ???? */
import type { DecisionRecord, DecisionUpdateInput } from '../../contracts/decision/validation.js';
import type { DecisionMutation } from './decision-store.js';

const optionEditableKeys = ['label', 'description', 'consequence'] as const;
const TEXT_KEYS = ['title', 'summary'] as const;

function changedFields(current: DecisionRecord, input: DecisionUpdateInput): string[] {
  const fields: string[] = [];
  for (const key of TEXT_KEYS) if (input[key] !== undefined && input[key] !== current[key]) fields.push(key);
  if (input.options !== undefined) {
    input.options.forEach((option, index) => {
      const before = (current.options ?? [])[index];
      if (!before) return;
      for (const key of optionEditableKeys) if ((before[key] ?? '') !== (option[key] ?? '')) fields.push(`options[${index}].${key}`);
    });
  }
  if (input.recommendation !== undefined) fields.push('recommendation');
  if (input.risk !== undefined) fields.push('risk');
  return fields;
}

function optionsUnchanged(current: DecisionRecord, input: DecisionUpdateInput): boolean {
  if (input.options === undefined) return true;
  const existing = current.options ?? [];
  return input.options.length === existing.length && input.options.every((option, index) => option.id === existing[index]?.id);
}

/**
 * ???:?? pending/revision/??????????;???? code?
 * ???��??? store ??? append?
 */
export function buildUpdateRecord(current: DecisionRecord, input: DecisionUpdateInput, now: number): DecisionMutation {
  if (current.status !== 'pending') {
    return { ok: false, code: current.status === 'expired' ? 'expired' : 'not-pending', detail: `decision is ${current.status}`, decision: current };
  }
  if (input.expectedRevision !== current.revision) {
    return { ok: false, code: 'revision-conflict', detail: `revision conflict: expected ${input.expectedRevision}, current ${current.revision}`, decision: current };
  }
  if (!optionsUnchanged(current, input)) {
    return { ok: false, code: 'invalid-options', detail: 'option ids/order/count are read-only; create a new decision instead', decision: current };
  }
  const options = input.options ?? current.options ?? [];
  const recommendation = input.recommendation === undefined ? current.recommendation : input.recommendation === null ? undefined : input.recommendation;
  if (recommendation !== undefined && !options.some((option) => option.id === recommendation.optionId)) {
    return { ok: false, code: 'option-not-found', detail: `recommendation option not found: ${recommendation.optionId}`, decision: current };
  }
  const fields = changedFields(current, input);
  if (fields.length === 0) return { ok: false, code: 'invalid-update', detail: 'update does not change any editable field', decision: current };
  const next: DecisionRecord = {
    ...current,
    ...(input.title === undefined ? {} : { title: input.title }),
    ...(input.summary === undefined ? {} : { summary: input.summary }),
    ...(input.options === undefined ? {} : { options }),
    revision: current.revision + 1,
    updatedAt: now,
    lastEdit: { actor: 'user', at: now, revision: current.revision + 1, fields },
  };
  return { ok: true, decision: next };
}
