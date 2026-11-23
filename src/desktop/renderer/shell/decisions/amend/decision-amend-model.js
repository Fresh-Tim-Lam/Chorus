/** task-256 拍板更正纯逻辑：执行状态派生、可见性矩阵、草稿映射、请求白名单与文案。 */
import { composerMapping, FREEFORM } from '../decision-page-shared.js';

const APPROVE = '__approve__';
const MAX_NOTE = 2000;
const MAX_SUMMARY = 4000;

const trim = (value) => (typeof value === 'string' ? value.trim() : '');

/** 旧记录缺 executionState ⇒ 读取派生 not_landed + legacy-default（不写回 journal）。 */
export function effectiveExecution(decision) {
  const state = decision?.executionState ?? decision?.execution?.state ?? 'not_landed';
  const source = decision?.executionState === undefined ? (decision?.execution?.source ?? 'legacy-default') : (decision?.execution?.source ?? 'resolve-default');
  return { state, source, legacy: source === 'legacy-default' };
}

const ACTION_LABELS = { approve: '批准', reject: '拒绝', choose: '选择', request_changes: '要求修改' };

export function resolutionLabel(decision) {
  const resolution = decision?.resolution;
  if (!resolution) return '（无拍板）';
  const label = ACTION_LABELS[resolution.action] ?? resolution.action;
  if (resolution.action === 'choose') {
    const option = (decision?.options ?? []).find((item) => item.id === resolution.optionId);
    return `${label}：${option?.label ?? resolution.optionId ?? ''}`;
  }
  return label;
}

/**
 * 可见性矩阵（D-125 RA1/RA3）：pending 不显示；landed 隐藏并显示 supersede；
 * in_progress 显示但强二次确认；离线/跨工作区禁用只读。
 */
export function amendAvailability(decision, { workspaceId = '', activeWorkspaceId = '', online = false } = {}) {
  const exec = effectiveExecution(decision);
  const base = {
    state: exec.state,
    source: exec.source,
    legacy: exec.legacy,
    visible: false,
    disabled: true,
    reason: '',
    strongConfirm: false,
    supersede: false,
  };
  if (decision?.status !== 'resolved') {
    return { ...base, reason: decision?.status === 'pending' ? '待决拍板请使用「编辑拍板内容」' : '仅已决决策可显示' };
  }
  if (exec.state === 'landed') {
    return { ...base, supersede: true, reason: '原拍板已落地，不能更正；请开新拍板（supersede）' };
  }
  if (workspaceId !== activeWorkspaceId) {
    return { ...base, visible: true, reason: '跨工作区只读，请在所属工作区更正' };
  }
  if (!online) {
    return { ...base, visible: true, reason: '工作区离线，可查看不可更正' };
  }
  return { ...base, visible: true, disabled: false, strongConfirm: exec.state === 'in_progress', reason: '' };
}

/** 表单草稿：沿用 composer 映射，预填当前 action/optionId/note/summary。 */
export function draftFromDecision(decision) {
  const resolution = decision?.resolution ?? {};
  let option = FREEFORM;
  if (resolution.action === 'choose' && resolution.optionId) option = resolution.optionId;
  else if (resolution.action === 'approve') option = APPROVE;
  return { option, note: trim(resolution.note), summary: trim(decision?.summary) };
}

export function validateAmendDraft(decision, draft) {
  const errors = {};
  const option = trim(draft?.option);
  if (option === '') errors.option = '请选择更正后的拍板选项或自由填写';
  if (option === FREEFORM && trim(draft?.note) === '') errors.note = '自由填写需要填写文本';
  const summary = trim(draft?.summary);
  if (summary === '') errors.summary = '摘要不能为空';
  else if (summary.length > MAX_SUMMARY) errors.summary = `摘要不超过 ${MAX_SUMMARY} 字`;
  if (option !== '' && option !== FREEFORM && option !== APPROVE && !(decision?.options ?? []).some((item) => item.id === option)) errors.option = '选项不存在';
  return errors;
}

/** 草稿 → 更正请求；只发变化字段，confirm 仅在显式确认后附带。 */
export function buildAmendRequest(decision, draft, { workspaceId = '', confirmed = false } = {}) {
  const option = trim(draft?.option);
  const note = trim(draft?.note);
  const mapped = composerMapping(decision, option, note);
  if (mapped.action === null) return null;
  const request = {
    workspaceId,
    decisionId: decision.id,
    expectedRevision: decision.revision,
    action: mapped.action,
  };
  if (mapped.optionId !== undefined) request.optionId = mapped.optionId;
  if (mapped.action === 'request_changes' && mapped.note !== undefined) request.note = mapped.note;
  if (trim(draft?.summary) !== trim(decision?.summary)) request.summary = trim(draft.summary);
  if (confirmed) request.confirm = 'affects-execution';
  if (note.length > MAX_NOTE) return null;
  return request;
}

/** 二次确认文案：旧 → 新 + revision 变化 + 团队重执行/返工风险。 */
export function confirmMessage(decision, draft, availability = amendAvailability(decision)) {
  const mapped = composerMapping(decision, trim(draft?.option), trim(draft?.note));
  const next = mapped.action === null ? '（未选择）' : mapped.action === 'choose' ? resolutionLabel({ ...decision, resolution: { action: 'choose', optionId: mapped.optionId } }) : (ACTION_LABELS[mapped.action] ?? mapped.action);
  const warning = availability.strongConfirm
    ? '团队可能已开始执行，旧工作可能返工；'
    : '';
  return `这会把拍板从「${resolutionLabel(decision)}」改为「${next}」，revision ${decision.revision} → ${decision.revision + 1}，并通知团队按新结果重新执行；${warning}已按旧结果做的工作可能需要返工。确认提交？`;
}

export function amendErrorCopy(error) {
  if (error?.code === 'revision-conflict') return '已被其他窗口修改：已加载最新 revision，你的输入仍保留，请再次确认后提交。';
  if (error?.code === 'cross-workspace-readonly') return '跨工作区只读，请在所属工作区更正。';
  if (error?.code === 'workspace-offline' || error?.status === 503) return '该工作区 daemon 离线，无法更正；未写入任何内容。';
  if (error?.code === 'workspace-unreadable') return '该工作区不可读，无法更正。';
  if (error?.code === 'already-landed' || error?.code === 'execution-started') return '原拍板已落地，不能更正；请开新拍板（supersede）。';
  if (error?.code === 'not-resolved') return '该决策并非已决状态，请使用对应的编辑入口。';
  if (error?.code === 'confirmation-required') return '请在二次确认中明确同意后再提交更正。';
  if (error?.status === 409) return '该决策状态已变化，未写入任何内容；请刷新后重试。';
  if (error?.status === 403) return '只有用户可以在所属工作区更正拍板。';
  if (error?.status === 404) return '决策不存在或已被移除。';
  if (error?.status === 400) return `更正校验失败：${error?.detail ?? error?.message ?? '请检查字段'}`;
  return `更正失败：${error instanceof Error ? error.message : String(error)}`;
}
