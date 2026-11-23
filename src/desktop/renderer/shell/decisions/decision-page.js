/** UI-65 DecisionPage：单一选项 radio group + 控制面 IPC 拍板；离线只读、成功只读保留 tab。 */
import { escapeHtml } from '../../render-utils.js';
import { renderDecisionDetail } from '../../decisions-view.js';
import { normalizeEvidencePath } from './evidence-path.js';
import { decisionsClient } from './decisions-client.js';
import { editFormMarkup, focusFirstField } from './decision-edit-form.js';
import { createEditController } from './decision-edit.js';

const APPROVE_KINDS = new Set(['approve', 'confirm', 'escalate']);
const FREEFORM = '__freeform__';
const basename = (filePath) => filePath.split('/').pop() || filePath;

/** 证据文件点击的纯决策：安全路径 + 可读 workspace 才产出 FilePage 请求。 */
export function evidenceOpenIntent({ artifactPath = '', artifactWorkspace = '', tabWorkspaceId = '', activeWorkspaceId = '', online = false } = {}) {
  const path = normalizeEvidencePath(artifactPath);
  if (!path) return { action: null, message: '该证据路径不可打开。', tone: 'error' };
  const workspaceId = artifactWorkspace || tabWorkspaceId || '';
  if (!online) return { action: null, message: '该工作区文件暂不可打开：daemon 离线。', tone: 'warn' };
  if (activeWorkspaceId && workspaceId !== activeWorkspaceId) return { action: null, message: '该工作区文件暂不可打开（P0 仅当前工作区可读）。', tone: 'warn' };
  return { action: 'open', file: { kind: 'file', workspaceId, path, title: basename(path) } };
}

export function errorCopy(error) {
  if (error?.code === 'workspace-offline' || error?.status === 503) return '该工作区 daemon 离线，无法拍板；可查看，但不会写入或伪造成功。';
  if (error?.code === 'workspace-unreadable') return '该工作区不可读，无法拍板。';
  if (error?.code === 'workspace-conflict') return '该工作区 workspaceId 冲突，不合并、不可拍板。';
  if (error?.status === 409) return '该决策已处理（可能已在其他窗口拍板），无法重复操作。';
  if (error?.status === 410) return '该决策已过期，无法拍板。';
  if (error?.status === 403) return '只有用户可以拍板，agent 请求被拒绝。';
  if (error?.status === 404) return '决策不存在或已被移除。';
  return `拍板失败：${error instanceof Error ? error.message : String(error)}`;
}

/** 编辑失败文案：区分 revision 冲突/离线/已决策/校验。 */
export function editErrorCopy(error) {
  if (error?.code === 'revision-conflict') return '已被其他窗口修改：已刷新到最新 revision，你的输入仍保留，确认后请再次保存。';
  if (error?.code === 'workspace-offline' || error?.status === 503) return '该工作区 daemon 离线，无法保存修改；未写入任何内容。';
  if (error?.code === 'workspace-unreadable') return '该工作区不可读，无法保存修改。';
  if (error?.code === 'not-pending' || (error?.status === 409 && error?.code !== 'revision-conflict')) return '该决策已被处理，内容只读，无法保存修改。';
  if (error?.status === 410) return '该决策已过期，内容只读，无法保存修改。';
  if (error?.status === 403) return '只有用户可以修改拍板内容。';
  if (error?.status === 404) return '决策不存在或已被移除。';
  if (error?.status === 400 || error?.code === 'invalid-update') return `内容校验失败：${error?.detail ?? error?.message ?? '请检查字段'}`;
  return `保存失败：${error instanceof Error ? error.message : String(error)}`;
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

import { composerMarkup } from './decision-composer.js';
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
    element.dataset.editing = String(editMode);
    const context = workspace ? `<div class="decision-page-workspace" data-decision-page-workspace><strong>${escapeHtml(workspace.workspaceName)}</strong><span class="decision-workspace-state is-${workspace.daemonStatus}">${workspace.online ? '在线' : '离线 · 可看不可拍'}</span></div>` : '';
    const editEntry = pending && !editMode ? `<div class="decision-edit-entry" data-decision-edit-entry><button class="c-button c-button--secondary" type="button" data-decision-edit-open data-testid="decision-edit-open"${online() ? '' : ' disabled aria-disabled="true" data-tooltip="工作区离线，暂不可修改"'}>编辑拍板内容</button>${online() ? '' : '<span class="muted">工作区离线，暂不可修改。</span>'}</div>` : '';
    const detail = editMode ? editFormMarkup(decision) : `${renderDecisionDetail(decision, { actions: false, showOptions: !pending, workspaceId: tab.workspaceId ?? '', editSlot: editEntry })}${pending ? composerMarkup(decision, { offline: !online() }) : ''}`;
    element.innerHTML = `<div class="decision-page-shell" data-decision-page-body>${context}${detail}<p class="decision-page-message" data-decision-page-message role="status" aria-live="polite">${escapeHtml(message)}</p></div>`;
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
  element.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('button, [data-decision-edit-cancel], [data-decision-evidence-path]') ?? event.target : null;
    if (target?.closest('[data-decision-edit-open]')) { openEdit(); return; }
    if (target?.closest('[data-decision-edit-cancel]')) { cancelEdit(); return; }
    const anchor = target?.closest('[data-decision-evidence-path]') ?? null;
    if (!anchor) return;
    if (!decision) return;
    event.preventDefault();
    const intent = evidenceOpenIntent({
      artifactPath: anchor.getAttribute('data-decision-evidence-path') ?? '',
      artifactWorkspace: anchor.getAttribute('data-decision-evidence-workspace') ?? '',
      tabWorkspaceId: tab.workspaceId ?? '',
      activeWorkspaceId,
      online: online(),
    });
    if (intent.action !== 'open') { setMessage(intent.message, intent.tone); return; }
    try {
      onOpenFile(intent.file);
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
    void execute();
  });
  element.addEventListener('keydown', (event) => {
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
  load();
  return { element, destroy: () => { destroyed = true; } };
}
