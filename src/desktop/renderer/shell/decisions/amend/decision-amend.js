/**
 * task-256 更正 controller：打开/取消/二次确认/提交/冲突保留草稿。
 *
 * 取消与「取消确认」只改 DOM，不写 journal、不发事件；只有显式确认才带
 * confirm:'affects-execution' 发出，成功后由装配层发 chorus:decision-amended。
 */
import {
  amendAvailability,
  amendErrorCopy,
  buildAmendRequest,
  confirmMessage,
  validateAmendDraft,
} from './decision-amend-model.js';
import {
  hideAmendConfirm,
  readAmendDraft,
  showAmendConfirm,
  showAmendErrors,
  writeAmendDraft,
} from './decision-amend-form.js';

export function createAmendController({ element, getDecision, setDecision, setAmending, online, setMessage, render, amend, workspaceId, getActiveWorkspaceId, onAmended }) {
  let submitting = false;
  let confirming = false;
  let lastDraft = null;
  const formEl = () => element.querySelector('[data-amend-form]');
  const availability = () => amendAvailability(getDecision(), { workspaceId, activeWorkspaceId: getActiveWorkspaceId(), online: online() });

  const open = () => {
    const decision = getDecision();
    if (!decision || decision.status !== 'resolved') return false;
    const state = availability();
    if (state.disabled) { setMessage(state.reason || '当前不可更正。', 'warn'); return false; }
    confirming = false;
    lastDraft = null;
    setAmending(true);
    render(decision, '', '', { amending: true });
    return true;
  };

  const cancel = () => {
    setAmending(false);
    confirming = false;
    lastDraft = null;
    render(getDecision(), '已取消更正，未写入任何内容，也未通知团队。', 'neutral');
  };

  const requestConfirm = () => {
    const decision = getDecision();
    const form = formEl();
    if (!decision || !form || submitting) return { errors: {} };
    const draft = readAmendDraft(form);
    const errors = validateAmendDraft(decision, draft);
    if (Object.keys(errors).length > 0) {
      showAmendErrors(form, errors);
      setMessage('请检查更正内容后再确认。', 'error');
      return { errors };
    }
    if (buildAmendRequest(decision, draft, { workspaceId, confirmed: false }) === null) {
      setMessage('请选择选项或填写自由填写内容。', 'error');
      return { errors: { option: '未选择' } };
    }
    lastDraft = draft;
    confirming = true;
    showAmendConfirm(form, confirmMessage(decision, draft, availability()));
    setMessage('请确认返工风险后提交；取消不会产生任何写入或事件。', 'warn');
    return { needsConfirm: true };
  };

  const cancelConfirm = () => {
    confirming = false;
    hideAmendConfirm(formEl());
    setMessage('已取消确认，未写入任何内容，也未通知团队；草稿已保留。', 'neutral');
  };

  const submit = async () => {
    const decision = getDecision();
    const form = formEl();
    if (!decision || !form || submitting) return;
    if (!online()) { setMessage('工作区离线，无法更正（未写入）。', 'error'); return; }
    if (decision.status !== 'resolved') { setMessage(amendErrorCopy({ code: 'not-resolved' }), 'error'); return; }
    const before = decision;
    if (!confirming || !lastDraft) return requestConfirm();
    const payload = buildAmendRequest(before, lastDraft, { workspaceId, confirmed: true });
    if (payload === null) return requestConfirm();
    submitting = true;
    form.setAttribute('aria-busy', 'true');
    setMessage('正在提交更正…', 'warn');
    try {
      const result = await amend(payload);
      submitting = false;
      if (!result?.ok) {
        if (result?.code === 'revision-conflict' && result.decision) {
          setDecision(result.decision);
          confirming = false;
          render(result.decision, amendErrorCopy(result), 'error', { amending: true });
          writeAmendDraft(formEl(), lastDraft);
          hideAmendConfirm(formEl());
          return { conflict: true };
        }
        throw Object.assign(new Error(result?.detail ?? '更正失败'), { status: result?.status, code: result?.code, detail: result?.detail });
      }
      confirming = false;
      setAmending(false);
      const next = result.decision;
      const failed = result.eventDeliveryFailed === true;
      render(next, failed ? '更正已保存，但通知团队失败；请重试通知（未显示已通知团队）。' : `已更正为 revision ${next.revision}；团队将按新结果重执行。`, failed ? 'warn' : 'ok');
      onAmended?.(next, failed, before);
      return { ok: true, eventDeliveryFailed: failed };
    } catch (error) {
      submitting = false;
      form.removeAttribute('aria-busy');
      setMessage(amendErrorCopy(error), 'error');
      const slot = form.querySelector('[data-amend-error]');
      if (slot) slot.textContent = amendErrorCopy(error);
      return { error };
    }
  };

  return {
    open,
    cancel,
    submit,
    requestConfirm,
    cancelConfirm,
    formEl,
    get confirming() { return confirming; },
    get submitting() { return submitting; },
  };
}
