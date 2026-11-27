/** T-0061 / D-256 / ADR-0029 R31-R33: single-container tools accordion.
 * State, markup, surgical toggle and focus restore. No two-column carrier, no shim.
 */
import { escapeHtml } from '../../../../render-utils.js';
import { indexTools } from './capability.js';

export { indexTools };
const shown = (value) => (value === undefined || value === null || value === '' ? '未记录' : String(value));

/** One state object per agent detail panel mount; default all collapsed, at most one group open. */
export function createAccordionState() { return { expandedGroupId: null }; }

/** Coarse group / parent-with-bound-child = group button; bound atomic primitive = top-level tool button. */
export function groupModel(view, registry) {
  const byId = indexTools(registry);
  const groups = [];
  const byGroup = new Map();
  for (const bound of view.tools ?? []) {
    const def = byId[bound.id] ?? bound;
    const groupId = def.granularity === 'operation' ? (def.parent ?? bound.id) : bound.id;
    if (!byGroup.has(groupId)) {
      const groupDef = byId[groupId] ?? def;
      const group = {
        id: groupId, name: shown(groupDef.name), granularity: groupDef.granularity ?? def.granularity, leaves: [],
      };
      byGroup.set(groupId, group);
      groups.push(group);
    }
    const leaves = def.granularity === 'group' && Array.isArray(def.expandsTo) ? def.expandsTo : [bound.id];
    const collected = byGroup.get(groupId).leaves;
    for (const leaf of leaves) if (!collected.includes(leaf)) collected.push(leaf);
  }
  return groups;
}

/** Bound leaves of one group as native tool buttons; no click state, no two-column write path. */
export function groupItemsMarkup(group, registry) {
  const byId = indexTools(registry);
  return (group?.leaves ?? []).map((id) => {
    const name = shown(byId[id]?.name ?? id);
    return `<button class="agent-tool-item agent-tool-fine" type="button" data-testid="agent-tool-item" data-tool-id="${escapeHtml(id)}" title="${escapeHtml(name)}"><span class="agent-tool-name">${escapeHtml(name)}</span></button>`;
  }).join('');
}

/** The one container: group buttons + independent top-level tool buttons + inline controlled regions. */
export function accordionMarkup(groups, registry, state) {
  const expandedGroupId = state?.expandedGroupId ?? null;
  const parts = groups.map((group, index) => {
    const name = escapeHtml(group.name);
    const id = escapeHtml(group.id);
    if (group.granularity === 'atomic') {
      return `<button class="agent-tool-item" type="button" data-testid="agent-tool-item" data-tool-id="${id}" title="${name}"><span class="agent-tool-name">${name}</span></button>`;
    }
    const controls = `agent-tools-region-${index}`;
    const open = expandedGroupId === group.id;
    const count = group.leaves.length;
    return `<button class="agent-tool-item" type="button" data-testid="agent-tool-group" data-tool-group="${id}" aria-label="${name}，${count} 项" aria-expanded="${open}" aria-controls="${controls}"><span class="agent-tool-name">${name}</span><span class="agent-tool-badge" aria-hidden="true">${count} 项</span></button>`
      + `<div id="${controls}" class="agent-tool-region" data-tool-region="${id}" role="group" aria-label="${name} 的内部工具"${open ? '' : ' hidden'}>${groupItemsMarkup(group, registry)}</div>`;
  });
  return `<div class="agent-tool-buttons" data-testid="agent-tool-buttons">${parts.join('')}</div>`;
}

/** Surgical DOM update: only aria-expanded / hidden change; the clicked button node is untouched. */
export function toggleGroup(host, state, groupId) {
  if (!host || typeof groupId !== 'string') return;
  state.expandedGroupId = state.expandedGroupId === groupId ? null : groupId;
  const regions = new Map();
  for (const node of host.querySelectorAll('[data-tool-region]')) regions.set(node.getAttribute('data-tool-region'), node);
  for (const button of host.querySelectorAll('[data-tool-group]')) {
    const id = button.getAttribute('data-tool-group');
    const open = id === state.expandedGroupId;
    button.setAttribute('aria-expanded', String(open));
    const region = regions.get(id);
    if (!region) continue;
    const active = globalThis.document?.activeElement;
    if (!open && active && region.contains?.(active)) button.focus?.();
    region.hidden = !open;
  }
}

/** Fallback for whole-pane repaint: remember the focused control by stable data key. */
export function focusSnapshot(host) {
  const active = globalThis.document?.activeElement;
  if (!active || !host?.contains?.(active)) return null;
  return {
    group: active.getAttribute?.('data-tool-group') ?? null,
    tool: active.getAttribute?.('data-tool-id') ?? null,
  };
}

/** Restore after repaint; missing target falls back to the tools container (no new tab stop). */
export function restoreFocus(host, snapshot) {
  if (!snapshot || !host) return;
  const controls = [...host.querySelectorAll('[data-tool-group], [data-tool-id]')];
  const target = controls.find((node) => snapshot.tool
    ? node.getAttribute('data-tool-id') === snapshot.tool
    : node.getAttribute('data-tool-group') === snapshot.group);
  (target ?? host).focus?.();
}
