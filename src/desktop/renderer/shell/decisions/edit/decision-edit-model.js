/** 决策内容编辑：本地字段模型 + PATCH 白名单 patch 生成（纯逻辑，UI 在 decision-page）。 */
export const EDIT_LIMITS = { title: 200, summary: 4000, optionLabel: 120, optionDetail: 500, why: 500, riskText: 1000 };
export const RISK_LEVELS = ['low', 'medium', 'high', 'critical'];
export const NONE_RECOMMENDATION = '__none__';
export const EDIT_FIELDS = ['title', 'summary', 'options', 'recommendation', 'risk'];

const str = (value) => (typeof value === 'string' ? value : '');
const trim = (value) => str(value).trim();

/** 表单形状的草稿：UI 读取 DOM 后与之合并，避免 form 元素依赖。 */
export function draftFromDecision(decision) {
  const options = (decision?.options ?? []).map((option) => ({
    id: option.id,
    label: str(option.label),
    description: str(option.description),
    consequence: str(option.consequence),
  }));
  const risk = decision?.risk ?? null;
  return {
    title: str(decision?.title),
    summary: str(decision?.summary),
    options,
    recommendationOptionId: decision?.recommendation?.optionId ?? NONE_RECOMMENDATION,
    recommendationWhy: str(decision?.recommendation?.why),
    riskLevel: str(risk?.level),
    riskImpact: str(risk?.impact),
    riskNotes: str(risk?.notes),
    riskReversible: risk?.reversible !== false,
  };
}

/** 草稿 → PATCH 白名单 patch：只发 dirty 字段；option id 原样保留；risk 清空发 null。 */
export function buildUpdatePatch(decision, draft) {
  const patch = { expectedRevision: decision.revision };
  if (trim(draft.title) !== decision.title) patch.title = trim(draft.title);
  if (trim(draft.summary) !== decision.summary) patch.summary = trim(draft.summary);
  const before = decision.options ?? [];
  const options = (draft.options ?? []).map((option, index) => {
    const original = before[index] ?? { id: option.id, label: '', description: '', consequence: '' };
    const next = { id: original.id, label: trim(option.label) === '' ? original.label : trim(option.label) };
    if (trim(option.description) !== '') next.description = trim(option.description);
    if (trim(option.consequence) !== '') next.consequence = trim(option.consequence);
    const changed = next.label !== original.label || (next.description ?? '') !== str(original.description) || (next.consequence ?? '') !== str(original.consequence);
    return { next, changed };
  });
  if (options.some((row) => row.changed)) patch.options = options.map((row) => row.next);
  const beforeId = decision.recommendation?.optionId ?? NONE_RECOMMENDATION;
  const beforeWhy = str(decision.recommendation?.why);
  const why = trim(draft.recommendationWhy) === '' ? beforeWhy : trim(draft.recommendationWhy);
  if (draft.recommendationOptionId !== beforeId || why !== beforeWhy) {
    patch.recommendation = draft.recommendationOptionId === NONE_RECOMMENDATION ? null : { optionId: draft.recommendationOptionId, why };
  }
  const risk = decision.risk ?? null;
  const impact = trim(draft.riskImpact);
  const notes = trim(draft.riskNotes);
  const reversible = draft.riskReversible !== false;
  const riskChanged = str(risk?.level) !== draft.riskLevel || str(risk?.impact) !== impact || str(risk?.notes) !== notes || (risk?.reversible ?? true) !== reversible;
  if (riskChanged) patch.risk = draft.riskLevel === '' ? null : { level: draft.riskLevel, ...(impact ? { impact } : {}), ...(notes ? { notes } : {}), reversible };
  return patch;
}

export function hasPatchFields(patch) {
  return EDIT_FIELDS.some((key) => patch[key] !== undefined);
}

/** 本地字段校验；返回 field → message（服务端仍会复核）。 */
export function validateEditDraft(decision, draft) {
  const errors = {};
  const title = trim(draft.title);
  if (title === '') errors.title = '标题不能为空';
  else if (title.length > EDIT_LIMITS.title) errors.title = `标题不超过 ${EDIT_LIMITS.title} 字`;
  const summary = trim(draft.summary);
  if (summary === '') errors.summary = '摘要不能为空';
  else if (summary.length > EDIT_LIMITS.summary) errors.summary = `摘要不超过 ${EDIT_LIMITS.summary} 字`;
  for (const [index, option] of (draft.options ?? []).entries()) {
    if (trim(option.label) === '') errors[`options.${index}.label`] = '选项名称不能为空';
  }
  if (draft.recommendationOptionId !== NONE_RECOMMENDATION && !(decision.options ?? []).some((option) => option.id === draft.recommendationOptionId)) {
    errors['recommendation.optionId'] = '推荐的选项不存在';
  }
  if (draft.riskLevel !== '' && !RISK_LEVELS.includes(draft.riskLevel)) errors['risk.level'] = '风险等级非法';
  return errors;
}

/** 服务端字段名（options[0].label）→ 稳定 DOM 键。 */
export function errorKey(field) {
  return `edit-${field.replace(/\[(\d+)\]\./g, '.$1.').replace(/\./g, '-')}`;
}
