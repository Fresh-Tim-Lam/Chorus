/** DecisionPage 共享纯逻辑：错误文案与 composer 映射（从 decision-page.js 拆出，保持旧导出名）。 */
export const APPROVE_KINDS = new Set(['approve', 'confirm', 'escalate']);
export const FREEFORM = '__freeform__';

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
