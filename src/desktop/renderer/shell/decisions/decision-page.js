/** UI-65 DecisionPage：单一选项 radio group + 控制面 IPC 拍板；离线只读、成功只读保留 tab。 */
import { escapeHtml } from '../../render-utils.js';
import { renderDecisionDetail } from '../../decisions-view.js';
import { normalizeEvidencePath } from './evidence-path.js';
import { decisionsClient } from './decisions-client.js';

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

function composerMarkup(decision, { offline = false } = {}) {
  const id = decision.id;
  return `<form class="decision-composer" data-decision-composer data-testid="decision-composer" novalidate>
    ${optionMarkup(decision, id, offline)}
    <p class="decision-compose-mapping" id="decision-mapping-${escapeHtml(id)}" data-decision-mapping role="status" aria-live="polite">请选择选项或自由填写</p>
    <p class="decision-compose-error" id="decision-compose-error-${escapeHtml(id)}" data-decision-compose-error role="alert"></p>
    ${offline ? '<p class="decision-compose-offline" data-decision-offline role="status">工作区离线，可查看但不可拍板；启动/连接 daemon 后可操作。</p>' : ''}
    <div class="decision-compose-actions"><button class="c-button c-button--primary" type="submit" data-decision-submit data-testid="decision-submit" disabled aria-disabled="true">提交</button><span class="muted">Ctrl/Cmd+Enter 提交；不发送 reject</span></div>
  </form>`;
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
  let destroyed = false;
  const online = () => workspace?.online === true;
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
    const context = workspace ? `<div class="decision-page-workspace" data-decision-page-workspace><strong>${escapeHtml(workspace.workspaceName)}</strong><span class="decision-workspace-state is-${workspace.daemonStatus}">${workspace.online ? '在线' : '离线 · 可看不可拍'}</span></div>` : '';
    element.innerHTML = `<div class="decision-page-shell" data-decision-page-body>${context}${renderDecisionDetail(decision, { actions: false, showOptions: !pending, workspaceId: tab.workspaceId ?? '' })}${pending ? composerMarkup(decision, { offline: !online() }) : ''}<p class="decision-page-message" data-decision-page-message role="status" aria-live="polite">${escapeHtml(message)}</p></div>`;
    if (pending) element.setAttribute('data-decision-pending', 'true');
    else element.removeAttribute('data-decision-pending');
    if (pending) updateComposerState();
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
  element.addEventListener('click', (event) => {
    const anchor = event.target instanceof Element ? event.target.closest('[data-decision-evidence-path]') : null;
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
