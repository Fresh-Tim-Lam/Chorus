/**
 * T-0029 / M1 foundation — authoritative per-agent bindings resolver (ADR-0029 R17–R24).
 *
 * Pure, data-only resolver: no DOM, no UI/counting/floating-window, no I/O, no runtime claim.
 * Inputs are already-parsed snapshots supplied by the caller; this module never reads files,
 * never fabricates an agent, a tool, an approval or a decision reference.
 *
 * Sources of truth:
 *   - team/agent-bindings.json (authoritative store, keyed by agent.id)
 *   - team/tools.json (chorus/tool-registry/v2, tools[] declared only)
 *   - ADR-0029 R21.2 (closed six reason codes + fixed display strings)
 *   - ADR-0029 R21.3 / review N1 (group→child high-risk approval derivation)
 */

/** Locally authoritative four mutually exclusive honest states for the I/O-free resolver; aligned with ADR-0029 / team/tools.json / agent-tools-ui.js as applicable. */
export const BINDING_STATE = Object.freeze({
  PRESENT: 'present',
  EXPLICIT_NONE: 'explicit-none',
  UNKNOWN: 'unknown',
  FAILED: 'failed',
});

/** Closed six-code reason vocabulary; never add a seventh code (tools.json closedVocabulary). */
export const REASON_CODE = Object.freeze({
  BINDING_ID_UNRESOLVED: 'BINDING_ID_UNRESOLVED',
  BINDING_ABSENT: 'BINDING_ABSENT',
  REGISTRY_NOT_LOADED: 'REGISTRY_NOT_LOADED',
  BINDING_NOT_APPROVED: 'BINDING_NOT_APPROVED',
  BINDING_REVOKED: 'BINDING_REVOKED',
  READ_FAILED: 'READ_FAILED',
});

/** Which honest state each reason belongs to: five unknown, one failed. */
export const REASON_STATE = Object.freeze({
  [REASON_CODE.BINDING_ID_UNRESOLVED]: BINDING_STATE.UNKNOWN,
  [REASON_CODE.BINDING_ABSENT]: BINDING_STATE.UNKNOWN,
  [REASON_CODE.REGISTRY_NOT_LOADED]: BINDING_STATE.UNKNOWN,
  [REASON_CODE.BINDING_NOT_APPROVED]: BINDING_STATE.UNKNOWN,
  [REASON_CODE.BINDING_REVOKED]: BINDING_STATE.UNKNOWN,
  [REASON_CODE.READ_FAILED]: BINDING_STATE.FAILED,
});

/** Fixed display strings from tools.json unresolvedToolId.reasonCodes (R21.2). */
export const REASON_DISPLAY = Object.freeze({
  BINDING_ID_UNRESOLVED: '绑定 ID 未解析：', // prefix only; the unresolved ids are appended verbatim
  BINDING_ABSENT: '无权威绑定（且无 role 模板）',
  REGISTRY_NOT_LOADED: '注册表未加载',
  BINDING_NOT_APPROVED: '绑定未获批准',
  BINDING_REVOKED: '绑定已撤销',
  READ_FAILED: '读取失败，稍后重试；不伪造工具',
});

/** Schema id of the authoritative store; an unknown schema is a read failure, never an empty binding. */
export const STORE_SCHEMA = 'chorus/agent-bindings/v1';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const has = (object, key) => Object.hasOwn(object, key); // exact key; no prototype fallback

/**
 * Index the registry by exact tool id. team/tools.json stores `tools[]` as an array (v2), so the
 * caller's snapshot is read-only-indexed here; a map form is accepted for callers that pre-index.
 * Returns null when the registry is unusable (→ REGISTRY_NOT_LOADED, never an empty success).
 */
function indexTools(registry) {
  if (!isObject(registry)) return null;
  const list = Array.isArray(registry.tools)
    ? registry.tools
    : (isObject(registry.tools) ? Object.values(registry.tools) : null);
  if (list === null) return null;
  const index = Object.create(null);
  for (const tool of list) {
    if (isObject(tool) && typeof tool.id === 'string' && tool.id !== '') index[tool.id] = tool;
  }
  return index;
}

/** Format a reason message. Unknown codes yield no message — never invent a reason. */
export function formatReason(code, unresolvedIds = []) {
  const base = has(REASON_DISPLAY, code) ? REASON_DISPLAY[code] : '';
  if (!base) return '';
  return code === REASON_CODE.BINDING_ID_UNRESOLVED ? `${base}${unresolvedIds.join(', ')}` : base;
}

/** Build one view. A view always has exactly one state, its matching reason, and no fabricated tool. */
function makeView(state, reason = null, extra = {}) {
  return {
    state,
    reason,
    message: reason ? formatReason(reason, extra.unresolvedToolIds) : '',
    bindingSource: state === BINDING_STATE.PRESENT || state === BINDING_STATE.EXPLICIT_NONE ? 'agent' : null,
    tools: [],
    unresolvedToolIds: [],
    ...extra,
  };
}

const failed = () => makeView(BINDING_STATE.FAILED, REASON_CODE.READ_FAILED);
const unknown = (reason, ids = []) => makeView(BINDING_STATE.UNKNOWN, reason, { unresolvedToolIds: ids });

/**
 * Resolve the honest bindings view for one agent instance.
 *
 * @param {object} input
 * @param {{id: string}} input.agent - agent instance; id is the exact store key
 * @param {object|null} input.store - parsed team/agent-bindings.json (authoritative)
 * @param {object|null} input.registry - parsed team/tools.json (tools[] declared)
 * @param {'ready'|'loading'|'failed'} [input.loadState] - read-path status from the caller
 * @returns {object} exactly one of present / explicit-none / unknown / failed
 *
 * Precedence (honest, deterministic):
 *   load failure → failed/READ_FAILED
 *   unreadable store or missing agent.id → failed/READ_FAILED
 *   no store entry for agent.id → unknown/BINDING_ABSENT (never explicit-none)
 *   entry.toolIds = [] → explicit-none (an explicit empty binding in the authoritative store)
 *   registry unavailable → unknown/REGISTRY_NOT_LOADED
 *   any id (or group child) not resolvable → unknown/BINDING_ID_UNRESOLVED (ids listed)
 *   revoked high-risk child → unknown/BINDING_REVOKED
 *   unapproved high-risk child → unknown/BINDING_NOT_APPROVED
 *   otherwise → present
 */
export function resolveAgentBindings({ agent, store, registry, loadState = 'ready' } = {}) {
  // 1. Read-path failures are never downgraded to an empty/unknown-success view.
  if (loadState !== 'ready') return failed();
  if (!isObject(agent) || typeof agent.id !== 'string' || agent.id === '') return failed();

  // 2. The authoritative store must be the expected schema; otherwise we cannot trust it.
  if (!isObject(store) || store.schema !== STORE_SCHEMA || !isObject(store.agents)) return failed();

  // 3. No entry for this agent: absent binding is unknown, NOT explicit-none and NOT present.
  const entry = has(store.agents, agent.id) ? store.agents[agent.id] : null;
  if (!isObject(entry)) return unknown(REASON_CODE.BINDING_ABSENT);
  if (!Array.isArray(entry.toolIds)) return failed();

  // 4. An explicit empty binding in the authoritative store is the only explicit-none path.
  if (entry.toolIds.length === 0) return makeView(BINDING_STATE.EXPLICIT_NONE);

  // 5. Registry must be loaded before any id can be resolved. Index tools[] by exact id.
  const toolsById = indexTools(registry);
  if (toolsById === null) return unknown(REASON_CODE.REGISTRY_NOT_LOADED);

  // 6. Exact-id resolution of every bound id; unresolved ids are listed, never replaced by a fake tool.
  const unresolved = [];
  const bound = [];
  for (const id of entry.toolIds) {
    if (typeof id !== 'string' || id === '' || !has(toolsById, id)) {
      unresolved.push(typeof id === 'string' ? id : String(id));
      continue;
    }
    bound.push(toolsById[id]);
  }

  // 7. Expand coarse groups to their fine children (R21.3): approval is per resolved leaf item.
  const seen = new Set();
  const leaves = [];
  for (const tool of bound) {
    const childIds = tool.granularity === 'group' && Array.isArray(tool.expandsTo)
      ? tool.expandsTo
      : [tool.id];
    for (const childId of childIds) {
      if (seen.has(childId)) continue;
      if (typeof childId !== 'string' || !has(toolsById, childId)) {
        if (!unresolved.includes(childId)) unresolved.push(String(childId));
        continue;
      }
      seen.add(childId);
      leaves.push({ id: childId, tool: toolsById[childId] });
    }
  }
  if (unresolved.length > 0) return unknown(REASON_CODE.BINDING_ID_UNRESOLVED, unresolved);

  // 8. Derive approval from expanded high-risk children; distinct unapproved vs revoked reasons.
  const approvals = isObject(entry.approvals) ? entry.approvals : {};
  let revoked = false;
  let unapproved = false;
  for (const { id, tool } of leaves) {
    // High risk requires binding-time approval unless explicitly auto-authorized.
    if (tool.riskLevel !== 'high' || tool.autoAuthorize === true) continue;
    const record = has(approvals, id) && isObject(approvals[id]) ? approvals[id] : null;
    if (record?.state === 'revoked') { revoked = true; continue; }
    // An approval without a reviewable decisionRef is not an approval (no fabricated approval).
    const approved = record?.state === 'approved'
      && typeof record.decisionRef === 'string' && record.decisionRef.length > 0;
    if (!approved) unapproved = true;
  }
  if (revoked) return unknown(REASON_CODE.BINDING_REVOKED);
  if (unapproved) return unknown(REASON_CODE.BINDING_NOT_APPROVED);

  // 9. Present: read-only projection of bound entries. No count label, no floating window, no runtime claim.
  const tools = bound.map((tool) => {
    const projected = {
      id: tool.id,
      name: typeof tool.name === 'string' && tool.name ? tool.name : tool.id,
      kind: tool.kind,
      granularity: tool.granularity,
      riskLevel: tool.riskLevel,
    };
    // Only surface what the registry declares; this resolver never asserts runtime verification.
    if (tool.verification === 'declared') projected.verification = 'declared';
    if (Array.isArray(tool.expandsTo)) projected.expandsTo = [...tool.expandsTo];
    return projected;
  });
  return { ...makeView(BINDING_STATE.PRESENT), tools, leafIds: [...seen] };
}
