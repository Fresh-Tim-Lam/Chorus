/** pending 拍板内容编辑：打开/取消/保存（走 preload IPC + 乐观锁）；409 保留用户输入并重载最新 revision。 */
import { readDraftFromForm, writeDraftToForm } from './decision-edit-form.js';
import { buildUpdatePatch, hasPatchFields, validateEditDraft } from './decision-edit-model.js';

export function createEditController({ element, getDecision, setDecision, setEditing, online, setMessage, render, update, workspaceId, onSaved, editErrorCopy }) {
  let saving = false;
  const savedComposer = { option: '', note: '' };
  const formEl = () => element.querySelector('[data-decision-edit-form]');
  const currentDraft = () => readDraftFromForm(formEl(), getDecision());

  const open = (readComposer) => {
    const decision = getDecision();
    if (!decision || decision.status !== 'pending') return false;
    if (!online()) { setMessage('工作区离线，无法修改拍板内容（未写入）。', 'warn'); return false; }
    const snapshot = readComposer();
    savedComposer.option = snapshot.option;
    savedComposer.note = snapshot.note;
    setEditing(true);
    render(decision, '', '', { editing: true });
    return true;
  };

  const cancel = (restoreComposer, message = '已取消修改，未写入任何内容。') => {
    if (!formEl()) return;
    setEditing(false);
    render(getDecision(), message, 'neutral');
    restoreComposer?.(savedComposer);
  };

  const submit = async () => {
    const decision = getDecision();
    const form = formEl();
    if (!decision || !form || saving) return;
    if (!online()) { setMessage('工作区离线，无法保存修改（未写入）。', 'error'); return; }
    if (decision.status !== 'pending') { setMessage(editErrorCopy({ code: 'not-pending' }), 'error'); return; }
    const draft = currentDraft();
    const errors = validateEditDraft(decision, draft);
    if (Object.keys(errors).length > 0) {
      setMessage('内容校验失败，请检查标红字段。', 'error');
      return { errors };
    }
    const patch = buildUpdatePatch(decision, draft);
    if (!hasPatchFields(patch)) { setMessage('没有需要保存的修改。', 'neutral'); return; }
    saving = true;
    form.setAttribute('aria-busy', 'true');
    setMessage('正在保存修改…', 'warn');
    try {
      const result = await update({ workspaceId, decisionId: decision.id, ...patch });
      saving = false;
      if (!result?.ok) {
        if (result?.code === 'revision-conflict' && result.decision) {
          setDecision(result.decision);
          setEditing(true);
          render(result.decision, editErrorCopy(result), 'error', { editing: true });
          writeDraftToForm(formEl(), draft);
          return { conflict: true };
        }
        throw Object.assign(new Error(result?.detail ?? '保存失败'), { status: result?.status, code: result?.code, detail: result?.detail });
      }
      setEditing(false);
      const next = result.decision;
      render(next, `已保存为 revision ${next.revision}${next.lastEdit ? ` · 用户修改 · ${next.lastEdit.fields.join('、')}` : ''}`, 'ok');
      onSaved?.(next);
      return { ok: true };
    } catch (error) {
      saving = false;
      form.removeAttribute('aria-busy');
      const copy = editErrorCopy(error);
      setMessage(copy, 'error');
      const summary = element.querySelector('[data-decision-edit-summary-error]');
      if (summary instanceof HTMLElement) { summary.hidden = false; summary.textContent = copy; }
      return { error };
    }
  };

  return { open, cancel, submit, formEl, get saving() { return saving; } };
}
