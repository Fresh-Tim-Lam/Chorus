/** task-256 更正表单：radio（复用 composer 映射）+ note + summary + inline 二次确认面板。 */
import { escapeHtml } from '../../../render-utils.js';
import { draftFromDecision } from './decision-amend-model.js';
import { FREEFORM } from '../decision-page-shared.js';

const APPROVE = '__approve__';
const str = (value) => (typeof value === 'string' ? value : '');
const lock = (disabled) => (disabled ? ' disabled aria-disabled="true"' : '');

function optionRow(decision, value, draft, disabled) {
  const id = escapeHtml(decision.id);
  const checked = draft.option === value ? ' checked' : '';
  if (value === FREEFORM) {
    return `<label class="decision-compose-option decision-compose-freeform"><input class="c-radio" type="radio" name="decision-amend-option-${id}" value="${FREEFORM}" data-amend-option${checked}${lock(disabled)} /><span class="decision-compose-option-label"><strong>自由填写</strong><span class="decision-compose-option-desc">拒绝 / 要求修改 / 补充条件（→ request_changes）</span></span></label>`;
  }
  if (value === APPROVE) {
    return `<label class="decision-compose-option"><input class="c-radio" type="radio" name="decision-amend-option-${id}" value="${APPROVE}" data-amend-option${checked}${lock(disabled)} /><span class="decision-compose-option-label"><strong>批准</strong><span class="decision-compose-option-desc">→ approve（不发送 optionId/note）</span></span></label>`;
  }
  const option = (decision.options ?? []).find((item) => item.id === value);
  return `<label class="decision-compose-option"><input class="c-radio" type="radio" name="decision-amend-option-${id}" value="${escapeHtml(value)}" data-amend-option${checked}${lock(disabled)} /><span class="decision-compose-option-label"><strong>${escapeHtml(option?.label ?? value)}</strong>${option?.description ? `<span class="decision-compose-option-desc">${escapeHtml(option.description)}</span>` : ''}</span></label>`;
}

function confirmPanel(decision) {
  return `<div class="decision-amend-confirm" data-amend-confirm hidden role="group" aria-label="更正拍板二次确认">
    <p class="decision-amend-confirm-text" data-amend-confirm-text role="status" aria-live="polite"></p>
    <div class="decision-amend-confirm-actions"><button class="c-button c-button--secondary" type="button" data-amend-confirm-cancel>取消</button><button class="c-button c-button--primary" type="button" data-amend-confirm-accept>确认更正并通知团队</button></div>
  </div>`;
}

/** 更正表单 markup；disabled 时所有输入与提交按钮不可操作并显示可见原因。 */
export function amendFormMarkup(decision, availability = {}) {
  const id = escapeHtml(decision.id);
  const draft = draftFromDecision(decision);
  const disabled = availability.disabled === true;
  const values = decision?.kind === 'choose' ? (decision.options ?? []).map((option) => option.id) : [];
  if (['approve', 'confirm', 'escalate'].includes(decision?.kind)) values.push(APPROVE);
  values.push(FREEFORM);
  const notices = [];
  if (availability.legacy) notices.push('<p class="decision-amend-legacy" data-amend-legacy>该决策未记录落地状态，默认按未落地处理；若团队其实已落地，请先由 Lead 标记，勿在此更正。</p>');
  if (availability.strongConfirm) notices.push('<p class="decision-amend-warning" data-amend-warning>团队可能已开始执行，旧工作可能返工；提交后必须二次确认。</p>');
  if (availability.reason) notices.push(`<p class="decision-amend-reason" data-amend-reason>${escapeHtml(availability.reason)}</p>`);
  return `<form class="decision-composer decision-amend-form" data-amend-form data-testid="decision-amend-form" novalidate aria-label="更正拍板">
    <p class="decision-amend-notice">只可更正用户自己的拍板结果（选项 / 批准 / 自由填写 / 摘要）；改后生成新 revision 并通知团队按新结果重执行。</p>
    ${notices.join('')}
    <fieldset class="decision-composer-options" data-amend-options><legend>更正后的拍板</legend>${values.map((value) => optionRow(decision, value, draft, disabled)).join('')}</fieldset>
    <label class="c-field"><span>自由填写文本（≤2000；选中自由填写时必填）</span><textarea class="c-textarea decision-compose-textarea" data-amend-note rows="3" maxlength="2000"${lock(disabled)}>${escapeHtml(draft.note)}</textarea></label>
    <p class="decision-amend-summary-readonly" data-amend-summary-readonly><span class="muted">原摘要（只读，不在更正范围内）：</span>${escapeHtml(decision.summary ?? '')}</p>
    <p class="decision-amend-error" data-amend-error role="alert"></p>
    ${confirmPanel(decision)}
    <div class="decision-compose-actions decision-amend-actions"><button class="c-button c-button--primary" type="button" data-amend-submit data-testid="decision-amend-submit"${lock(disabled)}>提交更正</button><button class="c-button c-button--secondary" type="button" data-amend-cancel data-testid="decision-amend-cancel">取消</button><span class="muted" id="decision-amend-hint-${id}">Ctrl/Cmd+Enter 提交；Esc 取消</span></div>
  </form>`;
}

/** DOM → 草稿（与 decision-amend-model.draftFromDecision 同形状）。 */
export function readAmendDraft(form) {
  const checked = form?.querySelector('input[data-amend-option]:checked');
  return {
    option: checked instanceof HTMLInputElement ? checked.value : '',
    note: str(form?.querySelector('[data-amend-note]')?.value),
    summary: str(form?.querySelector('[data-amend-summary]')?.value),
  };
}

export function writeAmendDraft(form, draft) {
  if (!form || !draft) return;
  if (typeof draft.option === 'string') {
    const radio = form.querySelector(`input[data-amend-option][value="${draft.option}"]`);
    if (radio instanceof HTMLInputElement) radio.checked = true;
  }
  const note = form.querySelector('[data-amend-note]');
  if (note instanceof HTMLTextAreaElement) note.value = str(draft.note);
  const summary = form.querySelector('[data-amend-summary]');
  if (summary instanceof HTMLTextAreaElement) summary.value = str(draft.summary);
}

export function showAmendConfirm(form, text) {
  const panel = form?.querySelector('[data-amend-confirm]');
  if (!(panel instanceof HTMLElement)) return;
  panel.hidden = false;
  if (form instanceof HTMLElement) form.dataset.confirming = 'true';
  const target = panel.querySelector('[data-amend-confirm-text]');
  if (target) target.textContent = text;
  const accept = panel.querySelector('[data-amend-confirm-accept]');
  if (accept instanceof HTMLElement) accept.focus({ preventScroll: true });
}

export function hideAmendConfirm(form) {
  const panel = form?.querySelector('[data-amend-confirm]');
  if (panel instanceof HTMLElement) panel.hidden = true;
  if (form instanceof HTMLElement) delete form.dataset.confirming;
}

export function showAmendErrors(form, errors) {
  if (!form) return;
  const slot = form.querySelector('[data-amend-error]');
  if (slot) slot.textContent = Object.values(errors).join('；');
  const note = form.querySelector('[data-amend-note]');
  if (note instanceof HTMLTextAreaElement) {
    if (errors.note) note.setAttribute('aria-invalid', 'true');
    else note.removeAttribute('aria-invalid');
  }
}
