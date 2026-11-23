/** UI-65 renderer 决策数据客户端：只走 preload IPC（控制面聚合/在线 resolve），不读 JSONL。 */
function bridge() {
  return globalThis.window?.chorus?.decisions ?? null;
}

function requireBridge() {
  const target = bridge();
  if (!target) throw new Error('决策控制面 IPC 不可用：请通过 Electron 桌面壳运行');
  return target;
}

export const decisionsClient = {
  listAll: () => requireBridge().listAll(),
  resolve: (request) => requireBridge().resolve(request),
  update: (request) => requireBridge().update(request),
  amend: (request) => requireBridge().amend(request),
  ackEvidenceReview: (request) => requireBridge().ackEvidenceReview(request),
};
