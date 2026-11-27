/**
 * T-0035 / D-238 — the user-approved 12-agent binding matrix (data, not authority by itself).
 *
 * Source: todo/decisions.md D-238 + evidence/AGENT-UI-ANNOTATIONS-001/per-agent-bindings-approval-d238.md.
 * Agent ids are the exact member ids from docs/migration/chorus-dev-2026-11-24/roster.json.
 * Only fine/atomic tool ids appear; no coarse group is bound. The three high-risk fine items are
 * approved by the user with D-238 as the reviewable decisionRef (approval ts from the D-238
 * lead-verdict entry in team/dispatch-log.jsonl: 2026-11-27T03:16:33.079Z).
 */

import type { ApprovalInput } from './writer.js';

export const D238_MATRIX: Record<string, string[]> = {
  'lead': ['primitive.read', 'primitive.grep', 'chorus.evidence.read', 'chorus.evidence.append', 'chorus.decision.create', 'chorus.decision.wait', 'chorus.task.create', 'chorus.task.claim'],
  'dev-implementer': ['primitive.read', 'primitive.write', 'primitive.edit', 'primitive.grep', 'chorus.evidence.read', 'chorus.evidence.append', 'chorus.task.create', 'chorus.task.claim'],
  'dev-reviewer': ['primitive.read', 'primitive.grep', 'chorus.evidence.read', 'chorus.decision.wait'],
  'docs-curator': ['primitive.read', 'primitive.write', 'primitive.edit', 'primitive.grep', 'chorus.evidence.read', 'chorus.evidence.append'],
  'design-lead': ['primitive.read', 'primitive.grep', 'chorus.evidence.read'],
  'visual-designer': ['primitive.read', 'primitive.grep', 'chorus.evidence.read'],
  'todo-curator': ['primitive.read', 'primitive.write', 'primitive.edit', 'primitive.grep', 'chorus.evidence.read', 'chorus.evidence.append', 'chorus.decision.create', 'chorus.decision.wait'],
  'slow-leader': ['primitive.read', 'primitive.grep', 'chorus.evidence.read', 'chorus.decision.wait'],
  'markdown-porter': ['primitive.read', 'primitive.write', 'primitive.edit', 'primitive.grep', 'chorus.evidence.read'],
  'team-architect': ['primitive.read', 'primitive.write', 'primitive.edit', 'primitive.grep', 'chorus.evidence.read', 'chorus.evidence.append', 'chorus.decision.create', 'chorus.decision.wait', 'chorus.task.create', 'chorus.task.claim'],
  'product-architect': ['primitive.read', 'primitive.write', 'primitive.edit', 'primitive.grep', 'chorus.evidence.read', 'chorus.evidence.append', 'chorus.decision.wait'],
  'open-source-researcher': ['primitive.read', 'primitive.grep', 'chorus.evidence.read'],
};

export const D238_APPROVAL_TS = '2026-11-27T03:16:33.079Z';

/** Only the three high-risk fine items named by D-238; never synthesize approvals for other tools. */
export const D238_APPROVALS: Record<string, ApprovalInput> = {
  'chorus.decision.create': { state: 'approved', decisionRef: 'D-238', ts: D238_APPROVAL_TS, actor: 'user' },
  'chorus.task.create': { state: 'approved', decisionRef: 'D-238', ts: D238_APPROVAL_TS, actor: 'user' },
  'chorus.task.claim': { state: 'approved', decisionRef: 'D-238', ts: D238_APPROVAL_TS, actor: 'user' },
};

/** Store-level facts that become true only after the matrix is materialized by the writer. */
export const D238_STORE_META: Record<string, unknown> = {
  basis: ['D-233', 'D-238', 'ADR-0029 R17', 'T-0028 design-review-gate m1Preconditions'],
  task: 'T-0035',
  date: '2026-11-27',
  authority: {
    note: '这是 per-agent 权威绑定的唯一落点，按 agent.id 精确键控；12 个 agent 的绑定由 src/team-bindings/writer.ts 依 D-238 程序化写入。role 模板与本文件之外的示意数据不具权威性，也不得覆盖任何 agent 自身绑定。',
  },
  perAgentEntrySchema: {
    note: '本块是条目契约说明；下方 agents 由 D-238 写入 12 条，高风险细项以 D-238 为 decisionRef 记录用户提供批准，低/中风险细项不生成批准记录。',
  },
  writeAuditRollback: {
    entryPoint: 'src/team-bindings/writer.ts（writeAgentBinding / applyApprovedMatrix / rollbackAgentBinding）— 唯一程序化入口，写入 team/agent-bindings.json',
    write: '仅在 toolIds 全部按 id 精确解析为 fine/atomic 细项、且所有高风险细项的绑定时用户审批已记录（decisionRef=D-238）后，按 agent.id 原子写入；不臆造工具 id、批准或 role 权威，不提升 verification。',
  },
  verification: {
    registryTools: 'declared-not-runtime-verified',
    fabricatedApproval: false,
    note: '权威 store 已含 D-238 批准的 12 个 agent 绑定与 9 条高风险批准；所有 tools 仍为 declared，未 runtime-verified。L5 真实 GUI 与 L6 用户点检未做，T-0035 未标记 complete。',
  },
  note: 'T-0035 依 D-238 通过 bindings writer API 落 12 个 agent 的权威 per-agent 绑定与审计链（含回滚快照）。D-233/R17 的零绑定起点已被本轮真实绑定革命式替换，无兼容 shim、无双语义。本文件不是 UI、计数、悬浮窗或审批流实现；Q20/Q21/Q22/Q23 仍为开放参数。',
};
