/** pending 拍板内容编辑表单：只渲染白名单字段；option id/数量/顺序与 evidence/kind/blocking 只读。 */
import { escapeHtml } from '../../../render-utils.js';
import { EDIT_LIMITS, NONE_RECOMMENDATION, RISK_LEVELS, errorKey } from './decision-edit-model.js';

const str = (value) => (typeof value === 'string' ? value : '');

function errorSlot(field) {
  return `<p class="decision-edit-field-error" id="decision-edit-error-${errorKey(field)}" data-decision-edit-error="${errorKey(field)}" role="status" hidden></p>`;
}

function textControl({ field, label, value, max, multiline = false, id }) {
  const attrs = `id="${escapeHtml(id)}" data-decision-edit-field="${escapeHtml(field)}" maxlength="${max}" aria-describedby="decision-edit-error-${errorKey(field)}"`;
  const control = multiline
    ? `<textarea class="c-textarea" ${attrs} rows="2">${escapeHtml(str(value))}</textarea>`
    : `<input class="c-input" ${attrs} type="text" value="${escapeHtml(str(value))}" />`;
  return `<label class="c-field"><span>${label}</span>${control}${errorSlot(field)}</label>`;
}

function optionRow(option, index) {
  return `<fieldset class="decision-edit-option" data-decision-edit-option="${escapeHtml(option.id)}" data-option-index="${index}">
    <legend><span class="command-id">${escapeHtml(option.id)}</span><span class="muted">选项 id 只读</span></legend>
    ${textControl({ field: `options.${index}.label`, label: '名称', value: option.label, max: EDIT_LIMITS.optionLabel, id: `decision-edit-opt-${index}-label` })}
    ${textControl({ field: `options.${index}.description`, label: '说明', value: option.description, max: EDIT_LIMITS.optionDetail, multiline: true, id: `decision-edit-opt-${index}-description` })}
    ${textControl({ field: `options.${index}.consequence`, label: '后果', value: option.consequence, max: EDIT_LIMITS.optionDetail, multiline: true, id: `decision-edit-opt-${index}-consequence` })}
  </fieldset>`;
}

function recommendationFields(decision) {
  const options = decision.options ?? [];
  const current = decision.recommendation?.optionId ?? NONE_RECOMMENDATION;
  const choices = [`<option value="${NONE_RECOMMENDATION}"${current === NONE_RECOMMENDATION ? ' selected' : ''}>无推荐</option>`, ...options.map((option) => `<option value="${escapeHtml(option.id)}"${option.id === current ? ' selected' : ''}>${escapeHtml(option.label)}</option>`)].join('');
  return `<div class="decision-edit-block" data-decision-edit-recommendation>
    <label class="c-field"><span>推荐选项</span><select class="c-select" id="decision-edit-rec-option" data-decision-edit-field="recommendation.optionId">${choices}</select>${errorSlot('recommendation.optionId')}</label>
    ${textControl({ field: 'recommendation.why', label: `推荐理由（≤${EDIT_LIMITS.why}）`, value: decision.recommendation?.why, max: EDIT_LIMITS.why, multiline: true, id: 'decision-edit-rec-why' })}
  </div>`;
}

function riskFields(decision) {
  const risk = decision.risk ?? null;
  const levels = RISK_LEVELS.map((level) => `<option value="${level}"${risk?.level === level ? ' selected' : ''}>${level}</option>`).join('');
  return `<div class="decision-edit-block" data-decision-edit-risk>
    <label class="c-field"><span>风险等级</span><select class="c-select" id="decision-edit-risk-level" data-decision-edit-field="risk.level"><option value=""${risk ? '' : ' selected'}>未声明</option>${levels}</select>${errorSlot('risk.level')}</label>
    ${textControl({ field: 'risk.impact', label: `影响（≤${EDIT_LIMITS.riskText}）`, value: risk?.impact, max: EDIT_LIMITS.riskText, multiline: true, id: 'decision-edit-risk-impact' })}
    ${textControl({ field: 'risk.notes', label: `备注（≤${EDIT_LIMITS.riskText}）`, value: risk?.notes, max: EDIT_LIMITS.riskText, multiline: true, id: 'decision-edit-risk-notes' })}
    <label class="c-checkbox"><input type="checkbox" data-decision-edit-field="risk.reversible"${risk?.reversible === false ? '' : ' checked'} /> <span>可逆变更</span></label>
  </div>`;
}

export function editFormMarkup(decision) {
  const id = escapeHtml(decision.id);
  const choose = decision.kind === 'choose' && (decision.options ?? []).length > 0;
  return `<form class="decision-edit-form" data-decision-edit-form data-testid="decision-edit-form" novalidate aria-describedby="decision-edit-note-${id}">
    <p class="decision-edit-notice" id="decision-edit-note-${id}">本次仅修正内容，不改变决策语义；id/kind/blocking/过期/证据不可编辑。保存后生成新 revision（N → N+1）。</p>
    ${textControl({ field: 'title', label: `标题（≤${EDIT_LIMITS.title}）`, value: decision.title, max: EDIT_LIMITS.title, id: `decision-edit-title-${id}` })}
    ${textControl({ field: 'summary', label: `摘要（≤${EDIT_LIMITS.summary}）`, value: decision.summary, max: EDIT_LIMITS.summary, multiline: true, id: `decision-edit-summary-${id}` })}
    ${choose ? `<div class="decision-edit-options">${(decision.options ?? []).map(optionRow).join('')}</div>` : ''}
    ${recommendationFields(decision)}
    ${riskFields(decision)}
    <p class="decision-edit-error" data-decision-edit-summary-error role="alert" hidden></p>
    <div class="decision-edit-actions"><button class="c-button c-button--primary" type="submit" data-decision-edit-save>保存修改（新 revision）</button><button class="c-button c-button--secondary" type="button" data-decision-edit-cancel>取消</button><span class="muted">Ctrl/Cmd+Enter 保存；Esc 取消</span></div>
  </form>`;
}

function valueOf(node) {
  if (!node) return undefined;
  if (node instanceof HTMLInputElement && node.type === 'checkbox') return node.checked;
  return node.value;
}

/** DOM 表单 → 草稿（与 decision-edit-model.draftFromDecision 同形状）。 */
export function readDraftFromForm(form, decision) {
  const field = (name) => valueOf(form?.querySelector(`[data-decision-edit-field="${name}"]`));
  const noRec = decision.recommendation?.optionId === undefined;
  const recOption = field('recommendation.optionId');
  return {
    title: str(field('title')),
    summary: str(field('summary')),
    options: (decision.options ?? []).map((option, index) => ({
      id: option.id,
      label: str(field(`options.${index}.label`)),
      description: str(field(`options.${index}.description`)),
      consequence: str(field(`options.${index}.consequence`)),
    })),
    recommendationOptionId: typeof recOption === 'string' ? recOption : (noRec ? NONE_RECOMMENDATION : str(decision.recommendation?.optionId)),
    recommendationWhy: str(field('recommendation.why')),
    riskLevel: str(field('risk.level')),
    riskImpact: str(field('risk.impact')),
    riskNotes: str(field('risk.notes')),
    riskReversible: field('risk.reversible') !== false,
  };
}

export function writeDraftToForm(form, draft) {
  if (!form) return;
  const set = (name, value) => {
    const node = form.querySelector(`[data-decision-edit-field="${name}"]`);
    if (!node) return;
    if (node instanceof HTMLInputElement && node.type === 'checkbox') node.checked = value === true;
    else node.value = typeof value === 'string' ? value : '';
  };
  set('title', draft.title);
  set('summary', draft.summary);
  for (const [index, option] of (draft.options ?? []).entries()) {
    set(`options.${index}.label`, option.label);
    set(`options.${index}.description`, option.description);
    set(`options.${index}.consequence`, option.consequence);
  }
  set('recommendation.optionId', draft.recommendationOptionId);
  set('recommendation.why', draft.recommendationWhy);
  set('risk.level', draft.riskLevel);
  set('risk.impact', draft.riskImpact);
  set('risk.notes', draft.riskNotes);
  set('risk.reversible', draft.riskReversible);
}

export function showEditErrors(form, errors) {
  if (!form) return;
  for (const node of form.querySelectorAll('[data-decision-edit-error]')) {
    if (node instanceof HTMLElement) { node.hidden = true; node.textContent = ''; }
  }
  for (const [field, message] of Object.entries(errors)) {
    const node = form.querySelector(`[data-decision-edit-error="${errorKey(field)}"]`);
    if (node instanceof HTMLElement) { node.hidden = false; node.textContent = message; node.dataset.field = field; }
    const input = form.querySelector(`[data-decision-edit-field="${field}"]`);
    if (input instanceof HTMLElement) input.setAttribute('aria-invalid', 'true');
  }
  const first = Object.keys(errors)[0];
  const target = first ? form.querySelector(`[data-decision-edit-field="${first}"]`) : null;
  if (target instanceof HTMLElement) target.focus({ preventScroll: true });
}

export function focusFirstField(form) {
  const target = form?.querySelector('[data-decision-edit-field]');
  if (target instanceof HTMLElement) target.focus({ preventScroll: true });
}
