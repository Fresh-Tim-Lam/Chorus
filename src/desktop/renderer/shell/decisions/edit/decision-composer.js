/** UI-65 DecisionPage ?? composer:?? radio group(??/??/????)+ ????? */
import { escapeHtml } from '../../../render-utils.js';

const APPROVE_KINDS = new Set(['approve', 'confirm', 'escalate']);
const FREEFORM = '__freeform__';

/** composer ? radio values:A/B/C(??? control)+ ????;???? group? */
export function composerOptionValues(decision) {
  const values = decision?.kind === 'choose' ? (decision.options ?? []).map((option) => option.id) : [];
  if (APPROVE_KINDS.has(decision?.kind)) values.push('__approve__');
  values.push(FREEFORM);
  return values;
}

function freeformBodyMarkup(id, disabled) {
  const safeId = escapeHtml(id);
  const lock = disabled ? ' disabled' : '';
  return `<div class="decision-compose-freeform-body" data-decision-freeform-body><label class="c-field"><span>自由填写文本（可直接输入；输入即选中自由填写）</span><textarea class="c-textarea decision-compose-textarea" id="decision-note-${safeId}" data-decision-note rows="3" maxlength="2000" aria-describedby="decision-mapping-${safeId} decision-compose-error-${safeId} decision-freeform-error-${safeId}" placeholder="直接输入即代表选择自由填写；拒绝/修改/部分接受均可写在这里。"${lock}></textarea></label><p class="decision-compose-freeform-error" id="decision-freeform-error-${safeId}" data-decision-freeform-error data-testid="decision-freeform-error" role="status" aria-live="polite" hidden></p></div>`;
}

function freeformCardMarkup(id, disabled) {
  const safeId = escapeHtml(id);
  const lock = disabled ? ' disabled' : '';
  return `<div class="decision-compose-option decision-compose-freeform" data-decision-freeform-card role="group"><label class="decision-compose-option-main"><input class="c-radio" type="radio" name="decision-option-${safeId}" value="${FREEFORM}" data-decision-option aria-controls="decision-note-${safeId}"${lock} /><span class="decision-compose-option-label"><strong>自由填写</strong><span class="decision-compose-option-desc">拒绝 / 要求修改 / 部分接受 / 补充条件</span></span></label>${freeformBodyMarkup(id, disabled)}</div>`;
}

function optionMarkup(decision, id, disabled) {
  const choice = decision.kind === 'choose' ? (decision.options ?? []) : [];
  const lock = disabled ? ' disabled' : '';
  const rows = composerOptionValues(decision).map((value) => {
    if (value === FREEFORM) return freeformCardMarkup(id, disabled);
    const span = (content) => `<span class="decision-compose-option-label">${content}</span>`;
    if (value === '__approve__') return `<label class="decision-compose-option"><input class="c-radio" type="radio" name="decision-option-${escapeHtml(id)}" value="__approve__" data-decision-option${lock} />${span('<strong>批准</strong><span class="decision-compose-option-desc">选中后提交 approve（不发送 optionId）</span>')}</label>`;
    const option = choice.find((item) => item.id === value);
    return `<label class="decision-compose-option"><input class="c-radio" type="radio" name="decision-option-${escapeHtml(id)}" value="${escapeHtml(value)}" data-decision-option${lock} />${span(`<strong>${escapeHtml(option?.label ?? value)}</strong>${option?.description ? `<span class="decision-compose-option-desc">${escapeHtml(option.description)}</span>` : ''}${decision.recommendation?.optionId === value ? '<span class="decision-compose-recommend">推荐</span>' : ''}`)}</label>`;
  });
  return `<fieldset class="decision-composer-options" data-decision-composer-options><legend>选择或自由填写</legend>${rows.join('')}</fieldset>`;
}

export function composerMarkup(decision, { offline = false } = {}) {
  const id = decision.id;
  return `<form class="decision-composer" data-decision-composer data-testid="decision-composer" novalidate>
    ${optionMarkup(decision, id, offline)}
    <p class="decision-compose-mapping" id="decision-mapping-${escapeHtml(id)}" data-decision-mapping role="status" aria-live="polite">请选择选项或自由填写</p>
    <p class="decision-compose-error" id="decision-compose-error-${escapeHtml(id)}" data-decision-compose-error role="alert"></p>
    ${offline ? '<p class="decision-compose-offline" data-decision-offline role="status">工作区离线，可查看但不可拍板；启动/连接 daemon 后可操作。</p>' : ''}
    <div class="decision-compose-actions"><button class="c-button c-button--primary" type="submit" data-decision-submit data-testid="decision-submit" disabled aria-disabled="true">提交</button><span class="muted">Ctrl/Cmd+Enter 提交；不发送 reject</span></div>
  </form>`;
}


export { FREEFORM };
