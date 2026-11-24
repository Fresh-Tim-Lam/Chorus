/** D-156：decision 生命周期事件的唯一构造入口，避免 detail 形状散落。 */
const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

export function emitDecisionResolved({ workspaceId, workspaceName = '', decision }) {
  emit('chorus:decision-resolved', { workspaceId, workspaceName, decision });
}
export function emitDecisionEdited({ workspaceId, workspaceName = '', decision }) {
  emit('chorus:decision-edited', { workspaceId, workspaceName, decision });
}
export function emitDecisionAmended({ workspaceId, workspaceName = '', next, before, eventDeliveryFailed = false }) {
  emit('chorus:decision-amended', {
    workspaceId,
    workspaceName,
    decisionId: before?.id ?? next?.id,
    previousResolution: before?.resolution,
    decision: next,
    reason: '用户更正拍板',
    revision: next?.revision,
    requiresReexecution: true,
    eventDeliveryFailed,
  });
}
