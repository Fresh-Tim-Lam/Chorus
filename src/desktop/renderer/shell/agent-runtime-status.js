/** D-195：Agent 运行状态的共享读取入口；无证据显示 unknown，不伪造 running。 */
export async function loadRuntimeStatus(api) {
  if (!api?.getRuntimeStatus) return [];
  const body = await api.getRuntimeStatus();
  return Array.isArray(body?.agents) ? body.agents : [];
}

export function applyRuntimeStatus(agents, statuses) {
  const byRole = new Map((Array.isArray(statuses) ? statuses : []).map((item) => [item.roleId, item]));
  return agents.map((agent) => {
    const status = byRole.get(agent.id);
    return status ? { ...agent, runtimeStatus: status.status, runtimeEvidence: status } : { ...agent, runtimeStatus: 'unknown' };
  });
}

export function runtimeStatusLabel(agent) {
  if (agent.runtimeStatus === 'running') return `running · ${agent.runtimeEvidence?.commandId ?? 'unknown'}`;
  if (agent.runtimeStatus === 'queued') return 'queued';
  if (agent.runtimeStatus === 'completed') return 'completed';
  if (agent.runtimeStatus === 'failed') return 'failed';
  return 'unknown（无运行证据）';
}
