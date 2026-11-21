/** UI-64 v0.13 DecisionPage：单一选项 radio group（A/B/C + 自由填写）+ 单提交；已决只读。 */
import { api } from '../../api.js';
import { escapeHtml } from '../../render-utils.js';
import { renderDecisionDetail } from '../../decisions-view.js';

const APPROVE_KINDS = new Set(['approve', 'confirm', 'escalate']);
const FREEFORM = '__freeform__';

export function errorCopy(error) {
  if (error?.status === 409) return '该决策已处理（可能已在其他窗口拍板），无法重复操作。';
  if (error?.status === 410) return '该决策已过期，无法拍板。';
  if (error?.status === 403) return '只有用户可以拍板，agent 请求被拒绝。';
  if (error?.status === 404) return '决策不存在或已被移除。';
  return `拍板失败：${error instanceof Error ? error.message : String(error)}`;
}

/** v0.13 唯一映射：A/B/C → choose/approve（无 note）；自由填写+文本 → request_changes(note)。 */
export function composerMapping(decision, optionValue = '', note = '') {
  const text = typeof note === 'string' ? note.trim() : '';
  if (!optionValue) return { action: null, hint: '请选择选项或自由填写' };
  if (optionValue === FREEFORM) {
    return text === ''
      ? { action: null, hint: '自由填写需要填写文本（不会发送 reject）' }
      : { action: 'request_changes', note: text, hint: '自由填写 + 文本 → request_changes(note)（不会发送 reject）' };
  }
  if (optionValue === '__approve__') return { action: 'approve', hint: '已选「批准」 → approve（不发送 optionId/note）' };
  const label = decision?.options?.find((item) => item.id === optionValue)?.label ?? optionValue;
  return { action: 'choose', optionId: optionValue, hint: `已选「${label}」 → choose（不发送 note）` };
}

/** composer 的 radio values：A/B/C（或批准 control）+ 自由填写；全部同一 group。 */
export function composerOptionValues(decision) {
  const values = decision?.kind === 'choose' ? (decision.options ?? []).map((option) => option.id) : [];
  if (APPROVE_KINDS.has(decision?.kind)) values.push('__approve__');
  values.push(FREEFORM);
  return values;
}

function optionMarkup(decision, id) {
  const choice = decision.kind === 'choose' ? (decision.options ?? []) : [];
  const rows = composerOptionValues(decision).map((value) => {
    if (value === FREEFORM) return `<label class="decision-compose-option decision-compose-freeform"><input class="c-radio" type="radio" name="decision-option-${escapeHtml(id)}" value="${FREEFORM}" data-decision-option /><span><strong>自由填写</strong><span class="decision-compose-option-desc">拒绝 / 要求修改 / 部分接受 / 补充条件</span></span></label>`;
    if (value === '__approve__') return `<label class="decision-compose-option"><input class="c-radio" type="radio" name="decision-option-${escapeHtml(id)}" value="__approve__" data-decision-option /><span><strong>批准</strong><span class="decision-compose-option-desc">选中后提交 approve（不发送 optionId）</span></span></label>`;
    const option = choice.find((item) => item.id === value);
    return `<label class="decision-compose-option"><input class="c-radio" type="radio" name="decision-option-${escapeHtml(id)}" value="${escapeHtml(value)}" data-decision-option /><span><strong>${escapeHtml(option?.label ?? value)}</strong>${option?.description ? `<span class="decision-compose-option-desc">${escapeHtml(option.description)}</span>` : ''}${decision.recommendation?.optionId === value ? '<span class="decision-compose-recommend">推荐</span>' : ''}</span></label>`;
  });
  return `<fieldset class="decision-composer-options" data-decision-composer-options><legend>选择或自由填写</legend>${rows.join('')}</fieldset>`;
}

function composerMarkup(decision) {
  const id = decision.id;
  return `<form class="decision-composer" data-decision-composer data-testid="decision-composer" novalidate>
    ${optionMarkup(decision, id)}
    <label class="c-field decision-compose-note"><span>自由文本（仅选中“自由填写”时可编辑）</span><textarea class="c-textarea decision-compose-textarea" data-decision-note rows="3" maxlength="2000" disabled aria-describedby="decision-mapping-${escapeHtml(id)} decision-compose-error-${escapeHtml(id)}"></textarea></label>
    <p class="decision-compose-mapping" id="decision-mapping-${escapeHtml(id)}" data-decision-mapping role="status" aria-live="polite">请选择选项或自由填写</p>
    <p class="decision-compose-error" id="decision-compose-error-${escapeHtml(id)}" data-decision-compose-error role="alert"></p>
    <div class="decision-compose-actions"><button class="c-button c-button--primary" type="submit" data-decision-submit data-testid="decision-submit" disabled aria-disabled="true">提交</button><span class="muted">Ctrl/Cmd+Enter 提交；不发送 reject</span></div>
  </form>`;
}

export function mountDecisionPage(tab, { onReady = () => undefined, onError = () => undefined } = {}) {
  const element = document.createElement('section');
  element.className = 'content-pane decision-page';
  element.dataset.testid = 'decision-page';
  element.dataset.decisionId = tab.decisionId ?? '';
  element.tabIndex = -1;
  let decision = null;
  let submitting = false;
  let destroyed = false;
  const setMessage = (text, tone = '') => {
    const node = element.querySelector('[data-decision-page-message]');
    if (!node) return;
    node.textContent = text;
    node.dataset.tone = tone;
  };
  const render = (nextDecision = decision, message = '', tone = '') => {
    decision = nextDecision;
    if (!decision) return;
    element.dataset.status = decision.status;
    const pending = decision.status === 'pending';
    element.innerHTML = `<div class="decision-page-shell" data-decision-page-body>${renderDecisionDetail(decision, { actions: false, showOptions: !pending })}${pending ? composerMarkup(decision) : ''}<p class="decision-page-message" data-decision-page-message role="status" aria-live="polite">${escapeHtml(message)}</p></div>`;
    if (pending) element.setAttribute('data-decision-pending', 'true');
    else element.removeAttribute('data-decision-pending');
    if (pending) updateComposerState();
  };
  const load = async () => {
    try {
      const data = await api.getDecisions();
      const found = (data?.decisions ?? []).find((item) => item.id === tab.decisionId) ?? null;
      if (!found) throw new Error(`未找到决策 ${tab.decisionId}`);
      if (!destroyed) { render(found); onReady(found); }
    } catch (error) {
      if (destroyed) return;
      element.innerHTML = `<div class="content-state content-state--error" data-testid="decision-page-error" role="alert"><strong>决策加载失败</strong><span>${escapeHtml(error instanceof Error ? error.message : String(error))}</span></div>`;
      onError(error);
    }
  };
  const selectedOption = () => {
    const checked = element.querySelector('input[data-decision-option]:checked');
    return checked instanceof HTMLInputElement ? checked : null;
  };
  const noteValue = () => (element.querySelector('[data-decision-note]')?.value ?? '').trim();
  const isFreeform = () => selectedOption()?.value === FREEFORM;
  const mapping = () => composerMapping(decision, selectedOption()?.value ?? '', noteValue());
  const updateComposerState = () => {
    const form = element.querySelector('[data-decision-composer]');
    if (!form) return;
    const current = mapping();
    const freeform = isFreeform();
    const submit = form.querySelector('[data-decision-submit]');
    const disabled = current.action === null || submitting;
    if (submit instanceof HTMLButtonElement) {
      submit.disabled = disabled;
      submit.setAttribute('aria-disabled', String(disabled));
    }
    const note = form.querySelector('[data-decision-note]');
    if (note instanceof HTMLTextAreaElement) {
      note.disabled = !freeform || submitting;
      note.required = freeform;
      if (!freeform || current.action !== null) note.removeAttribute('aria-invalid');
    }
    const hint = form.querySelector('[data-decision-mapping]');
    if (hint) hint.textContent = current.hint;
    form.dataset.action = current.action ?? '';
  };
  const focusFreeform = () => {
    const note = element.querySelector('[data-decision-note]');
    if (note instanceof HTMLTextAreaElement && !note.disabled) note.focus({ preventScroll: true });
  };
  const execute = async () => {
    if (!decision || decision.status !== 'pending' || submitting) return;
    const current = mapping();
    if (current.action === null) {
      setMessage('请选择选项或自由填写后再提交。', 'error');
      const note = element.querySelector('[data-decision-note]');
      if (isFreeform() && note instanceof HTMLTextAreaElement) note.setAttribute('aria-invalid', 'true');
      return;
    }
    submitting = true;
    updateComposerState();
    setMessage('正在提交决议…', 'warn');
    element.querySelector('[data-decision-composer]')?.setAttribute('aria-busy', 'true');
    try {
      const body = { action: current.action, actor: 'user', ...(current.optionId ? { optionId: current.optionId } : {}), ...(current.action === 'request_changes' ? { note: current.note } : {}) };
      const data = await api.resolveDecision(decision.id, body);
      submitting = false;
      const next = data?.decision ?? { ...decision, status: 'resolved', resolution: { action: current.action, note: current.note, actor: 'user' } };
      render(next, '拍板成功：当前页签保留为只读，不会自动关闭。', 'ok');
      window.dispatchEvent(new CustomEvent('chorus:decision-resolved', { detail: next }));
      element.focus({ preventScroll: true });
    } catch (error) {
      submitting = false;
      const form = element.querySelector('[data-decision-composer]');
      form?.removeAttribute('aria-busy');
      updateComposerState();
      setMessage(errorCopy(error), 'error');
      const errorNode = form?.querySelector('[data-decision-compose-error]');
      if (errorNode) errorNode.textContent = errorCopy(error);
      if (isFreeform()) focusFreeform();
    }
  };
  element.addEventListener('change', (event) => {
    if (!(event.target instanceof Element) || !event.target.closest('[data-decision-composer]')) return;
    updateComposerState();
    if (event.target instanceof HTMLInputElement && event.target.value === FREEFORM) focusFreeform();
  });
  element.addEventListener('input', (event) => {
    if (event.target instanceof Element && event.target.closest('[data-decision-composer]')) updateComposerState();
  });
  element.addEventListener('submit', (event) => {
    event.preventDefault();
    void execute();
  });
  element.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void execute();
      return;
    }
    if (event.key === 'Escape') setMessage('');
  });
  load();
  return { element, destroy: () => { destroyed = true; } };
}
