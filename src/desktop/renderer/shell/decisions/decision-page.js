/** UI-65 DecisionPage：单一选项 radio group + 控制面 IPC 拍板；离线只读、成功只读保留 tab。 */
import { escapeHtml } from '../../render-utils.js';
import { renderDecisionDetail } from '../../decisions-view.js';
import { evidenceOpenIntent } from './evidence-intent.js';
import { evidenceRefFromAnchor } from './evidence-binding.js';
import { decisionsClient } from './decisions-client.js';
import { editFormMarkup, focusFirstField } from './edit/decision-edit-form.js';
import { createEditController } from './edit/decision-edit.js';
import { composerMapping, editErrorCopy, errorCopy, FREEFORM } from './decision-page-shared.js';
import { amendAvailability } from './amend/decision-amend-model.js';
import { amendFormMarkup } from './amend/decision-amend-form.js';
import { createAmendController } from './amend/decision-amend.js';
import { acknowledgeEvidenceReview, onDecisionReviewEvents, reviewNoticeMarkup } from './binding/review-ack.js';

export { evidenceOpenIntent };
export { errorCopy, editErrorCopy, composerMapping, composerOptionValues } from './decision-page-shared.js';
/** composer 映射固定（实现在 decision-page-shared.js）：A/B/C→action: 'choose'；批准→action: 'approve'；自由填写→action: 'request_changes'（request_changes(note)）；不发送 reject。 */

import { composerMarkup } from './edit/decision-composer.js';

/** task-256 按钮矩阵：landed 隐藏并提示 supersede；离线/跨区禁用并显示可见原因。 */
function amendEntryMarkup(state) {
  if (!state) return '';
  if (state.supersede) return '<div class="decision-supersede-hint" data-decision-supersede>原拍板已落地，不能更正；请开新拍板（supersede）。</div>';
  if (!state.visible) return '';
  if (state.disabled) return `<div class="decision-amend-entry" data-decision-amend-entry><button class="c-button c-button--secondary" type="button" disabled aria-disabled="true" data-tooltip="${escapeHtml(state.reason)}">更正拍板</button><span class="muted">${escapeHtml(state.reason)}</span></div>`;
  return `<div class="decision-amend-entry" data-decision-amend-entry><button class="c-button c-button--secondary" type="button" data-decision-amend-open data-testid="decision-amend-open">更正拍板</button>${state.legacy ? '<span class="muted">历史决策未记录落地状态，默认按未落地处理。</span>' : ''}</div>`;
}

export function mountDecisionPage(tab, { onOpenFile = () => undefined, onReady = () => undefined, onError = () => undefined } = {}) {
  const element = document.createElement('section');
  element.className = 'content-pane decision-page';
  element.dataset.testid = 'decision-page';
  element.dataset.decisionId = tab.decisionId ?? '';
  element.dataset.workspaceId = tab.workspaceId ?? '';
  element.tabIndex = -1;
  let decision = null;
  let workspace = null;
  let activeWorkspaceId = '';
  let submitting = false;
  let amending = false;
  let destroyed = false;
  const online = () => workspace?.online === true;
  const setMessage = (text, tone = '') => {
    const node = element.querySelector('[data-decision-page-message]');
    if (!node) return;
    node.textContent = text;
    node.dataset.tone = tone;
  };
  const render = (nextDecision = decision, message = '', tone = '', options = {}) => {
    decision = nextDecision;
    if (!decision) return;
    element.dataset.status = decision.status;
    const pending = decision.status === 'pending';
    const editMode = Boolean(options.editing) && pending;
    const amendState = pending ? null : amendAvailability(decision, { workspaceId: tab.workspaceId ?? '', activeWorkspaceId, online: online() });
    const amendMode = Boolean(options.amending) && amendState?.visible === true && amendState.disabled === false;
    element.dataset.editing = String(editMode);
    element.dataset.amending = String(amendMode);
    const context = workspace ? `<div class="decision-page-workspace" data-decision-page-workspace><strong>${escapeHtml(workspace.workspaceName)}</strong><span class="decision-workspace-state is-${workspace.daemonStatus}">${workspace.online ? '在线' : '离线 · 可看不可拍'}</span></div>` : '';
    const editEntry = pending && !editMode ? `<div class="decision-edit-entry" data-decision-edit-entry><button class="c-button c-button--secondary" type="button" data-decision-edit-open data-testid="decision-edit-open"${online() ? '' : ' disabled aria-disabled="true" data-tooltip="工作区离线，暂不可修改"'}>编辑拍板内容</button>${online() ? '' : '<span class="muted">工作区离线，暂不可修改。</span>'}</div>` : '';
    const reviewDisabled = !online() || tab.workspaceId !== activeWorkspaceId;
    const reviewNotice = reviewNoticeMarkup(decision, { disabled: reviewDisabled, reason: reviewDisabled ? (online() ? '跨工作区只读' : '工作区离线') : '' });
    const detailSlot = editMode || amendMode ? '' : editEntry + amendEntryMarkup(amendState);
    const detailMarkup = renderDecisionDetail(decision, { actions: false, showOptions: !pending, workspaceId: tab.workspaceId ?? '', editSlot: detailSlot });
    const detail = editMode ? editFormMarkup(decision)
      : amendMode ? `${detailMarkup}${amendFormMarkup(decision, amendState)}`
        : `${detailMarkup}${pending ? composerMarkup(decision, { offline: !online() }) : ''}`;
    element.innerHTML = `<div class="decision-page-shell" data-decision-page-body>${context}${reviewNotice}${detail}<p class="decision-page-message" data-decision-page-message role="status" aria-live="polite">${escapeHtml(message)}</p></div>`;
    if (pending) element.setAttribute('data-decision-pending', 'true');
    else element.removeAttribute('data-decision-pending');
    if (editMode) focusFirstField(element.querySelector('[data-decision-edit-form]'));
    else if (pending) updateComposerState();
  };
  const load = async () => {
    try {
      const data = await decisionsClient.listAll();
      activeWorkspaceId = typeof data?.activeWorkspaceId === 'string' ? data.activeWorkspaceId : '';
      const found = (data?.items ?? []).find((item) => item.workspaceId === tab.workspaceId && item.decision?.id === tab.decisionId) ?? null;
      if (!found) throw new Error(`未找到决策 ${tab.decisionId}（工作区 ${tab.workspaceId}）`);
      workspace = (data?.workspaces ?? []).find((item) => item.workspaceId === tab.workspaceId && !item.conflict) ?? null;
      if (!workspace) throw new Error(`未找到工作区 ${tab.workspaceId}`);
      if (!destroyed) { render(found.decision, workspace.online ? '' : '工作区离线，可查看但不可拍板。', workspace.online ? '' : 'warn'); onReady(found.decision); }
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
  let noteDraft = '';
  const noteValue = () => (element.querySelector('[data-decision-note]')?.value ?? '').trim();
  const isFreeform = () => selectedOption()?.value === FREEFORM;
  const mapping = () => composerMapping(decision, selectedOption()?.value ?? '', noteValue());
  const setFreeformError = (visible) => {
    const form = element.querySelector('[data-decision-composer]');
    if (!form) return;
    const error = form.querySelector('[data-decision-freeform-error]');
    const note = form.querySelector('[data-decision-note]');
    if (error instanceof HTMLElement) {
      error.hidden = !visible;
      error.textContent = visible ? '自由填写不能为空' : '';
    }
    if (note instanceof HTMLTextAreaElement) {
      if (visible) note.setAttribute('aria-invalid', 'true');
      else note.removeAttribute('aria-invalid');
    }
  };
  const updateComposerState = () => {
    const form = element.querySelector('[data-decision-composer]');
    if (!form) return;
    const current = mapping();
    const freeform = isFreeform();
    setFreeformError(freeform && noteValue() === '' && !submitting);
    const pageMessage = element.querySelector('[data-decision-page-message]');
    if (pageMessage?.textContent === '请先填写自由填写内容。' && (!freeform || noteValue() !== '')) setMessage('');
    const submit = form.querySelector('[data-decision-submit]');
    const disabled = current.action === null || submitting || !online();
    if (submit instanceof HTMLButtonElement) {
      submit.disabled = disabled;
      submit.setAttribute('aria-disabled', String(disabled));
    }
    const note = form.querySelector('[data-decision-note]');
    if (note instanceof HTMLTextAreaElement) {
      note.disabled = submitting || !online();
      note.required = freeform;
    }
    for (const radio of form.querySelectorAll('input[data-decision-option]')) {
      if (radio instanceof HTMLInputElement) radio.disabled = !online() || submitting;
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
    if (!online()) { setMessage('工作区离线，无法拍板；可查看，但不会写入或伪造成功。', 'error'); return; }
    const current = mapping();
    if (current.action === null) {
      if (isFreeform()) {
        setFreeformError(true);
        setMessage('请先填写自由填写内容。', 'error');
        focusFreeform();
        return;
      }
      setMessage('请选择选项或自由填写后再提交。', 'error');
      return;
    }
    submitting = true;
    updateComposerState();
    setMessage('正在提交决议…', 'warn');
    element.querySelector('[data-decision-composer]')?.setAttribute('aria-busy', 'true');
    try {
      const result = await decisionsClient.resolve({ workspaceId: tab.workspaceId, decisionId: decision.id, action: current.action, ...(current.optionId ? { optionId: current.optionId } : {}), ...(current.action === 'request_changes' ? { note: current.note } : {}) });
      submitting = false;
      if (!result?.ok) {
        const failure = Object.assign(new Error(result?.detail ?? '拍板失败'), { status: result?.status, code: result?.code });
        throw failure;
      }
      const next = result.decision;
      render(next, '拍板成功：当前页签保留为只读，不会自动关闭。', 'ok');
      window.dispatchEvent(new CustomEvent('chorus:decision-resolved', { detail: { workspaceId: tab.workspaceId, workspaceName: workspace?.workspaceName ?? '', decision: next } }));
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
  let editing = false;
  const edit = createEditController({
    element,
    getDecision: () => decision,
    setDecision: (next) => { decision = next; },
    setEditing: (value) => { editing = Boolean(value); },
    online: () => online(),
    setMessage,
    render: (next, message, tone, options) => render(next, message, tone, options),
    update: (request) => decisionsClient.update(request),
    workspaceId: tab.workspaceId,
    editErrorCopy,
    onSaved: (next) => {
      window.dispatchEvent(new CustomEvent('chorus:decision-edited', { detail: { workspaceId: tab.workspaceId, workspaceName: workspace?.workspaceName ?? '', decision: next } }));
    },
  });
  const openEdit = () => edit.open(() => ({ option: selectedOption()?.value ?? '', note: noteValue() }));
  const cancelEdit = () => edit.cancel((saved) => {
    const options = (decision?.options ?? []).map((option) => option.id);
    const keep = saved.option && (saved.option === FREEFORM || saved.option === '__approve__' || options.includes(saved.option));
    const radio = keep ? element.querySelector(`input[data-decision-option][value="${saved.option}"]`) : null;
    if (radio instanceof HTMLInputElement) radio.checked = true;
    const note = element.querySelector('[data-decision-note]');
    if (note instanceof HTMLTextAreaElement && keep && saved.note) note.value = saved.note;
    if (keep) noteDraft = saved.note;
    updateComposerState();
  });
  const submitEdit = () => edit.submit();
  const amend = createAmendController({
    element, getDecision: () => decision, setDecision: (next) => { decision = next; },
    setAmending: (value) => { amending = Boolean(value); }, online: () => online(), setMessage,
    render: (next, message, tone, options) => render(next, message, tone, options),
    amend: (request) => decisionsClient.amend(request), workspaceId: tab.workspaceId, getActiveWorkspaceId: () => activeWorkspaceId,
    onAmended: (next, eventDeliveryFailed, before) => window.dispatchEvent(new CustomEvent('chorus:decision-amended', {
      detail: { workspaceId: tab.workspaceId, workspaceName: workspace?.workspaceName ?? '', decisionId: before.id, previousResolution: before.resolution, decision: next, reason: '用户更正拍板', revision: next.revision, requiresReexecution: true, eventDeliveryFailed },
    })),
  });
  element.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('button, [data-decision-edit-cancel], [data-decision-evidence-path]') ?? event.target : null;
    if (target?.closest('[data-decision-edit-open]')) { openEdit(); return; }
    if (target?.closest('[data-decision-edit-cancel]')) { cancelEdit(); return; }
    if (target?.closest('[data-decision-amend-open]')) { amend.open(); return; }
    if (target?.closest('[data-amend-cancel]')) { amend.cancel(); return; }
    if (target?.closest('[data-amend-confirm-cancel]')) { amend.cancelConfirm(); return; }
    if (target?.closest('[data-amend-confirm-accept], [data-amend-submit]')) { void amend.submit(); return; }
    if (target?.closest('[data-review-ack]')) { void acknowledgeEvidenceReview({ decision, workspaceId: tab.workspaceId, activeWorkspaceId, online: online(), setMessage, reload: load }); return; }
    const anchor = target?.closest('[data-decision-evidence-path]') ?? null;
    if (!anchor) return;
    if (!decision) return;
    event.preventDefault();
    const startLine = anchor.getAttribute('data-decision-evidence-start-line');
    const endLine = anchor.getAttribute('data-decision-evidence-end-line');
    const blockId = anchor.getAttribute('data-decision-evidence-block-id');
    const artifactBinding = evidenceRefFromAnchor(anchor);
    const intent = evidenceOpenIntent({
      artifactPath: anchor.getAttribute('data-decision-evidence-path') ?? '',
      artifactWorkspace: anchor.getAttribute('data-decision-evidence-workspace') ?? '',
      tabWorkspaceId: tab.workspaceId ?? '',
      activeWorkspaceId,
      online: online(),
      artifactLocation: startLine || endLine || blockId ? { ...(startLine ? { startLine: Number(startLine) } : {}), ...(endLine ? { endLine: Number(endLine) } : {}), ...(blockId ? { blockId } : {}) } : null,
      excerpt: anchor.getAttribute('data-decision-evidence-excerpt') ?? '',
      label: anchor.getAttribute('data-decision-evidence-label') ?? '',
      artifactBinding,
    });
    if (intent.action !== 'open') { setMessage(intent.message, intent.tone); return; }
    try {
      onOpenFile(intent.file);
      if (intent.notice) setMessage(intent.notice.message, intent.notice.tone);
    } catch (error) {
      setMessage(`文件页打开失败：${error instanceof Error ? error.message : String(error)}`, 'error');
    }
  });
  element.addEventListener('change', (event) => {
    if (!(event.target instanceof Element) || !event.target.closest('[data-decision-composer]')) return;
    updateComposerState();
    if (event.target instanceof HTMLInputElement && event.target.value === FREEFORM) focusFreeform();
  });
  element.addEventListener('input', (event) => {
    if (event.target instanceof HTMLTextAreaElement && event.target.matches('[data-decision-note]')) {
      noteDraft = event.target.value;
      if (!isFreeform()) {
        const freeformRadio = element.querySelector('input[data-decision-option][value="' + FREEFORM + '"]');
        if (freeformRadio instanceof HTMLInputElement) freeformRadio.checked = true;
      }
      updateComposerState();
      return;
    }
    if (event.target instanceof Element && event.target.closest('[data-decision-composer]')) updateComposerState();
  });
  element.addEventListener('submit', (event) => {
    event.preventDefault();
    if (event.target instanceof Element && event.target.closest('[data-decision-edit-form]')) { void submitEdit(); return; }
    if (event.target instanceof Element && event.target.closest('[data-amend-form]')) { void amend.submit(); return; }
    void execute();
  });
  element.addEventListener('keydown', (event) => {
    if (amending) {
      if (event.key === 'Escape') { event.preventDefault(); if (amend.confirming) amend.cancelConfirm(); else amend.cancel(); return; }
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); void amend.submit(); return; }
      return;
    }
    if (editing) {
      if (event.key === 'Escape') { event.preventDefault(); cancelEdit(); return; }
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); void submitEdit(); return; }
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void execute();
      return;
    }
    if (event.key === 'Escape') setMessage('');
  });
  const offReviewEvents = onDecisionReviewEvents(tab.decisionId, () => { void load(); });
  load();
  return { element, destroy: () => { destroyed = true; offReviewEvents(); } };
}
