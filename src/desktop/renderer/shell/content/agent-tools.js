/** D-217/D-218 + T-0024: read-only Agent tools overview section + click-to-open read-only floating detail window. */
import { escapeHtml } from '../../render-utils.js';

/**
 * Minimal declared tool shape (D-217). Defined HERE, not in generated contracts: the repo has
 * no authoritative tools source yet, so this only fixes the shape a future source must satisfy.
 *
 * @typedef {Object} AgentTool
 * @property {string} id - stable tool id; display name is kept separate
 * @property {string} [name] - display name; degrades to id when absent, never invented
 * @property {string} [description] - optional detail field; absent shows 未记录
 * @property {'declared' | 'registry'} [source] - declared node or future registry; never inferred from events
 * @property {string} [evidenceRef] - reviewable, redacted reference (no absolute local path)
 */

/** Four mutually exclusive overview states (ADR-0027 §2 / D-217). unknown ≠ none, failure ≠ empty. */
export const TOOL_STATE = Object.freeze({
  PRESENT: 'present',
  EXPLICIT_NONE: 'explicit-none',
  UNKNOWN: 'unknown',
  FAILED: 'failed',
});

const NOT_RECORDED = '未记录';
const recorded = (value) => (value === undefined || value === null || value === '' ? NOT_RECORDED : String(value));

/** Normalize one declared entry without inventing any identity or alias (D-217: name 缺失退化为 id). */
function normalizeTool(raw) {
  if (typeof raw === 'string') return raw ? { id: raw, name: raw } : null;
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id ? raw.id : (typeof raw.name === 'string' && raw.name ? raw.name : '');
  if (!id) return null;
  const tool = { id, name: typeof raw.name === 'string' && raw.name ? raw.name : id };
  if (typeof raw.description === 'string' && raw.description) tool.description = raw.description;
  if (raw.source === 'declared' || raw.source === 'registry') tool.source = raw.source;
  if (typeof raw.evidenceRef === 'string' && raw.evidenceRef) tool.evidenceRef = raw.evidenceRef;
  return tool;
}

/**
 * Resolve the honest overview view. No tools source exists today, so an absent field is always
 * UNKNOWN — never an empty list and never a fabricated tool. Callers may pass loadState for the
 * future read path, but no loader is wired in this change.
 *
 * @param {AgentTool[] | null | undefined} tools
 * @param {'ready' | 'loading' | 'failed'} [loadState]
 */
export function resolveToolsView(tools, loadState = 'ready') {
  if (loadState === 'loading') return { state: TOOL_STATE.FAILED, tools: [], message: '读取中…' };
  if (loadState === 'failed') return { state: TOOL_STATE.FAILED, tools: [], message: '读取失败，稍后重试；不伪造工具。' };
  if (tools === undefined || tools === null || !Array.isArray(tools)) return { state: TOOL_STATE.UNKNOWN, tools: [], message: '未声明（unknown）' };
  if (tools.length === 0) return { state: TOOL_STATE.EXPLICIT_NONE, tools: [], message: '未声明可调用 tools' };
  const normalized = tools.map(normalizeTool).filter(Boolean);
  if (normalized.length === 0) return { state: TOOL_STATE.EXPLICIT_NONE, tools: [], message: '未声明可调用 tools' };
  return { state: TOOL_STATE.PRESENT, tools: normalized, message: `Tools · ${normalized.length}` };
}

/** Overview section; only the PRESENT state emits clickable tool buttons (D-218: no fake items). */
export function agentToolsMarkup(tools, loadState = 'ready') {
  const view = resolveToolsView(tools, loadState);
  const list = view.state === TOOL_STATE.PRESENT
    ? `<ul class="agent-tools-list" data-testid="agent-tools-list">${view.tools.map((tool) => `<li><button class="agent-tool-item" type="button" data-testid="agent-tool-item" data-tool-id="${escapeHtml(tool.id)}" title="${escapeHtml(tool.name)}"><span class="agent-tool-name">${escapeHtml(tool.name)}</span></button></li>`).join('')}</ul>`
    : '';
  return `<section class="agent-tools" data-testid="agent-tools" data-tools-state="${escapeHtml(view.state)}"><header class="detail-subhead"><h2>Tools</h2><span class="content-note" data-testid="agent-tools-note">${escapeHtml(view.message)}</span></header>${list}</section>`;
}

/** The ONLY fields surfaced by the read-only detail window; absent → 未记录, nothing synthesized. */
export function toolDetailFields(tool) {
  return [
    ['id', recorded(tool?.id)],
    ['名称', recorded(tool?.name)],
    ['描述', recorded(tool?.description)],
    ['来源', recorded(tool?.source)],
    ['证据出处', recorded(tool?.evidenceRef)],
  ].map(([label, value]) => ({ label, value }));
}

export function toolDetailMarkup(tool) {
  return `<div class="agent-tool-detail" data-testid="agent-tool-detail" role="dialog" aria-label="工具详情" data-tool-id="${escapeHtml(recorded(tool?.id))}">${toolDetailFields(tool).map(({ label, value }) => `<div class="agent-tool-detail-field"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('')}</div>`;
}

/** D-218: portaled, fixed, read-only click detail. No editing, invoking or dispatching controls. */
export function mountToolDetail(element, getTools = () => []) {
  const portal = document.createElement('div');
  portal.className = 'agent-tool-detail-portal';
  portal.dataset.testid = 'agent-tool-detail-portal';
  document.body.appendChild(portal);
  let activeId = null;
  const hide = () => { activeId = null; portal.replaceChildren(); };
  const show = (button) => {
    const id = button.getAttribute('data-tool-id');
    if (!id) return hide();
    const tool = resolveToolsView(getTools()).tools.find((item) => item.id === id);
    if (!tool) return hide();
    activeId = id;
    portal.innerHTML = toolDetailMarkup(tool);
    const popover = portal.firstElementChild, rect = button.getBoundingClientRect();
    const width = popover.offsetWidth || 280, height = popover.offsetHeight || 180;
    const left = rect.right + 8 + width <= window.innerWidth ? rect.right + 8 : Math.max(8, rect.left - width - 8);
    const top = Math.max(8, Math.min(rect.top, window.innerHeight - height - 8));
    popover.style.top = `${top}px`; popover.style.left = `${left}px`;
  };
  const onClick = (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('button[data-tool-id]');
    if (button) return show(button);
    if (event.target.closest('[data-testid="agent-tool-detail"]')) return;
    if (activeId) hide();
  };
  const onDocumentClick = (event) => {
    if (!activeId || !(event.target instanceof Element)) return;
    if (event.target.closest('button[data-tool-id], [data-testid="agent-tool-detail"]')) return;
    hide();
  };
  const onKeydown = (event) => { if (event.key === 'Escape' && activeId) hide(); };
  const onViewport = () => { if (activeId) hide(); };
  element.addEventListener('click', onClick);
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('resize', onViewport);
  window.addEventListener('scroll', onViewport, true);
  return {
    hide,
    stop: () => {
      element.removeEventListener('click', onClick);
      document.removeEventListener('click', onDocumentClick);
      document.removeEventListener('keydown', onKeydown);
      window.removeEventListener('resize', onViewport);
      window.removeEventListener('scroll', onViewport, true);
      hide(); portal.remove();
    },
  };
}
