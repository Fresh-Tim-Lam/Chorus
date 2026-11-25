/** UI-38 Agent 页：declared 详情 + Lead 真实 commands/result + composer；其他 Agent P1 提示。 */
import { api } from '../../api.js';
import { escapeHtml } from '../../render-utils.js';
import { loadFamilyCatalog } from '../architecture/architecture-catalog.js';
import { findAgent } from '../agent-catalog.js';
import { icon } from '../../ui/primitives.js';
import { openFileReference } from './file-reference.js'; import { renderMarkdownInto } from './markdown-result.js'; import { renderCommandProcess } from './command-process.js';
import { postRuntimeMessage } from '../runtime/post-runtime-message.js';
const MAX_TEXT_LENGTH = 4000;
const POLL_MS = 1200;
const TERMINAL = new Set(['completed', 'failed']);
const DETAIL_TABS = [['overview', '概览'], ['session', '会话'], ['files', '文件引用']];
const DETAIL_KINDS = new Set(DETAIL_TABS.map(([kind]) => kind));
export const isSessionDetail = (kind) => kind === 'session';
const STATUS_LABEL = { queued: 'queued', running: 'running', completed: 'completed', failed: 'failed', pending: 'pending' };
function edgeRows(edges, nodes, direction, targetId) {
  return edges.filter((edge) => (direction === 'in' ? edge.to : edge.from) === targetId).map((edge) => {
    const otherId = direction === 'in' ? edge.from : edge.to;
    const other = nodes.find((node) => node.id === otherId);
    return `<li class="detail-edge" data-edge-type="${escapeHtml(edge.type)}" data-direction="${direction}"><span class="detail-edge-type">${escapeHtml(edge.type)}</span><span class="detail-edge-label">${escapeHtml(edge.label ?? '')}</span><span class="detail-edge-other">${direction === 'in' ? '←' : '→'} ${escapeHtml(other?.name ?? otherId)}</span></li>`;
  });
}
export function buildAgentDetail(workspace, agentId) {
  const catalog = loadFamilyCatalog(workspace);
  let node = catalog.nodes.find((candidate) => candidate.id === agentId);
  if (!node) {
    const found = findAgent(agentId, workspace);
    if (!found) return null;
    node = { ...found, layer: found.scope === 'team' ? 'team' : 'workspace' };
  }
  return {
    node,
    incoming: edgeRows(catalog.edges, catalog.nodes, 'in', agentId),
    outgoing: edgeRows(catalog.edges, catalog.nodes, 'out', agentId),
  };
}
const formatTime = (value) => {
  if (!value) return '—';
  const date = typeof value === 'number' ? new Date(value) : new Date(String(value));
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('zh-CN', { hour12: false });
};
const statusOf = (command) => command?.result?.status ?? command?.status ?? 'pending';
export const recentCommands = (commands, limit = 12) => (Array.isArray(commands) ? [...commands] : []).sort((a, b) => (a?.ts ?? 0) - (b?.ts ?? 0)).slice(-limit);
const resultOf = (command) => {
  const value = command?.result?.result ?? command?.result?.error ?? '';
  if (!value) return '';
  if (typeof value === 'string') return value;
  return typeof value === 'object' && typeof value.message === 'string' ? value.message : JSON.stringify(value);
};

/** D-220/T-0023: the ONLY recorded CommandRecord/CommandResult fields surfaced to hover; absent → 未记录. No thinking/tool fields exist in the contracts, so none are synthesized. */
const NOT_RECORDED = '未记录';
const recorded = (value) => (value === undefined || value === null || value === '' ? NOT_RECORDED : String(value));
const summary = (value, max = 120) => { const text = recorded(value); return text.length <= max ? text : `${text.slice(0, max)}…`; };
export function historyDetailFields(command) {
  const result = command?.result && typeof command.result === 'object' ? command.result : null, err = result?.error && typeof result.error === 'object' ? result.error : null, raw = result?.result, ts = command?.ts;
  const resultText = typeof raw === 'string' ? raw : (typeof raw?.message === 'string' ? raw.message : (typeof err?.message === 'string' ? err.message : undefined)), time = typeof ts === 'number' || typeof ts === 'string' ? formatTime(ts) : NOT_RECORDED;
  return [['id', recorded(command?.id)], ['status', recorded(result?.status ?? command?.status)], ['时间', time === '—' ? NOT_RECORDED : time], ['actor', recorded(command?.actor)], ['命令摘要', summary(command?.text)], ['结果摘要', summary(resultText)], ['错误类别', recorded(err?.category)], ['耗时', typeof result?.durationMs === 'number' ? `${result.durationMs} ms` : NOT_RECORDED]].map(([label, value]) => ({ label, value }));
}
export function historyDetailMarkup(command) { return `<div class="agent-command-history-detail" data-testid="agent-command-history-detail" role="tooltip" data-command-id="${escapeHtml(recorded(command?.id))}">${historyDetailFields(command).map(({ label, value }) => `<div class="agent-command-history-detail-field"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('')}</div>`; }
/** D-209/T-0011: detail emitted as FLAT siblings — no article/shell/list wrapper. The head owns the single-command identity; every emitted node carries data-agent-command-part so the whole detail can be replaced in place. D-210 lifts the result node out to the pane-level result band. */
function commandDetailNodes(command, detail = false) {
  const status = statusOf(command), label = STATUS_LABEL[status] ?? status, completed = command.result?.completedAt;
  return `<header class="agent-command-head" data-testid="agent-command-detail" data-agent-command-part data-command-id="${escapeHtml(command.id)}" data-command-status="${escapeHtml(status)}"><span class="agent-command-id">${escapeHtml(command.id)}</span><span class="agent-command-status is-${escapeHtml(status)}">${escapeHtml(label)}</span><time>${escapeHtml(formatTime(command.ts))}</time></header><div class="agent-command-text" data-agent-command-part>${escapeHtml(command.text ?? '')}</div>${detail ? '<div class="agent-command-process" data-testid="agent-command-process" data-agent-command-part>过程读取中…</div>' : ''}<div class="agent-command-meta" data-agent-command-part>actor ${escapeHtml(command.actor ?? 'user')}${completed ? ` · 完成 ${escapeHtml(formatTime(completed))}` : ''}</div>`;
}
/** D-210/D-214: the result is a pane-level band, NOT a session detail node. data-command-id binds it to the same command as agent-command-head; no result emits nothing (no empty-state band). */
export function commandResultMarkup(command) { const result = command ? resultOf(command) : ''; return result ? `<div class="agent-command-result" data-testid="agent-command-result" data-agent-command-part data-command-id="${escapeHtml(command.id)}">${escapeHtml(String(result))}</div>` : ''; }
const emptyDetailMarkup = (message) => `<div class="agent-session-empty" data-testid="agent-command-detail" data-agent-command-part>${escapeHtml(message)}</div>`;

/** D-205/T-0009 overlay markup, D-207/T-0010 tab-strip styling: no boxed --outlined button; still a --radius-md rounded rectangle. D-208: the portaled menu uses an opaque background (CSS). */
export function commandTopBarMarkup(older, historyOpen = false) {
  return `<div class="agent-command-topbar" data-testid="agent-command-topbar"><div class="agent-command-archive" data-testid="agent-command-archive"><button class="agent-command-history-button agent-command-history-button--rounded" type="button" data-testid="agent-command-history-toggle" aria-expanded="${historyOpen}" aria-controls="agent-command-history-menu"><span>历史记录（${older.length}）</span><span class="agent-command-history-caret" aria-hidden="true">▾</span></button><div class="agent-command-history-menu" data-testid="agent-command-history-menu" id="agent-command-history-menu" role="menu"${historyOpen ? '' : ' hidden'}>${older.map((command) => `<div class="agent-command-history-row" role="button" tabindex="0" data-archive-command="${escapeHtml(command.id)}"><span>${escapeHtml(command.id)}</span><span>${escapeHtml(statusOf(command))}</span><time>${escapeHtml(formatTime(command.ts))}</time></div>`).join('')}</div></div></div>`;
}
/** D-209/T-0011: flat detail nodes are mounted directly beside the composer, never wrapped in an article/shell/list. */
export function commandDetailMarkup(current) { return current ? commandDetailNodes(current, true) : emptyDetailMarkup('暂无 Lead 命令记录；发送第一条消息后在此显示。'); }
export function commandListMarkup(current, older, historyOpen = false) { return `${commandTopBarMarkup(older, historyOpen)}${commandDetailMarkup(current)}`; }
/** D-203/T-0007 placement, D-204/T-0008 scope: standalone bar directly below the tabs, visible only on the Session tab. */
export function historyBarMarkup(older, historyOpen = false, hidden = false) {
  return `<div class="agent-detail-history-bar" data-testid="agent-detail-history-bar" data-agent-detail-history-bar${hidden ? ' hidden' : ''}>${commandTopBarMarkup(older, historyOpen)}</div>`;
}
const tabsMarkup = (detailKind) => `<div class="agent-detail-tabs" role="tablist" aria-label="Agent 详情页签" data-testid="agent-detail-tabs">${DETAIL_TABS.map(([kind, title]) => `<button class="agent-detail-tab${kind === detailKind ? ' is-active' : ''}" type="button" role="tab" aria-selected="${kind === detailKind}" data-agent-detail="${kind}">${title}</button>`).join('')}</div>`;
/** Tabs + history bar: the bar is the immediate next sibling of tabs, never inside a detail panel or the Session scroll area. */
export function detailHeaderMarkup(detailKind, older = [], historyOpen = false) { return `${tabsMarkup(detailKind)}${historyBarMarkup(older, historyOpen, !isSessionDetail(detailKind))}`; }
const filesMarkup = (files) => (files.length
  ? files.map((file) => `<li><button class="agent-file-link" type="button" data-agent-file-path="${escapeHtml(file)}" data-tooltip="${escapeHtml(file)}"><span class="agent-file-link-icon" aria-hidden="true">${icon('evidence-file', 16)}</span><span class="agent-file-link-text">${escapeHtml(file)}</span></button></li>`).join('')
  : '<li class="agent-session-empty" data-testid="agent-session-files-empty">暂无可打开的工作区文件</li>');

/** D-209/T-0011: the visible command-detail nodes are direct children of section.agent-session, siblings of form.lead-composer + its textarea. */
export const sessionMarkup = (isLead) => `<section class="agent-session" data-testid="agent-session" data-agent-detail-panel="session">
  <header class="detail-subhead"><h2>Session</h2><span class="content-note">${isLead ? 'Lead runtime · 真实记录' : 'declared · P1 未接入'}</span></header>
  <div class="agent-session-state" data-testid="agent-session-state">${isLead ? '读取 /api/commands 的 Lead 命令与结果；仅提交真实 runtime 消息，不伪造执行。' : '该 Agent 的实时 session P1 未接入；仅展示 declared 关系与 workspace 文件引用。'}</div>
  ${isLead ? `${emptyDetailMarkup('正在读取 Lead 命令记录…')}<form class="lead-composer" data-testid="lead-composer"><textarea data-testid="lead-composer-input" maxlength="4000" rows="3" placeholder="给 Lead 发一条消息（Ctrl/Cmd+Enter 发送，Enter 换行）"></textarea><div class="lead-composer-row"><span class="lead-composer-status" data-testid="lead-composer-status" role="status"></span><button type="submit" data-testid="lead-composer-send">发送</button></div></form>` : ''}
</section>`;

const filesSectionMarkup = () => `<section class="agent-files-section" data-agent-detail-panel="files"><header class="detail-subhead"><h2>文件引用</h2><span class="content-note">workspace files</span></header><ul class="agent-file-list" data-testid="agent-session-files">${filesMarkup([])}</ul></section>`;

/** D-205/T-0009: the menu is portaled to document.body and fixed to the toggle's viewport rect, escaping .agent-detail-content overflow clipping without growing the bar. */
function mountLeadSession(element, { isDisposed, activeDetail = () => 'session' }) {
  const historyBar = element.querySelector('[data-testid="agent-detail-history-bar"]'), session = element.querySelector('[data-testid="agent-session"]');
  const form = element.querySelector('[data-testid="lead-composer"]');
  const input = form?.querySelector('[data-testid="lead-composer-input"]');
  const send = form?.querySelector('[data-testid="lead-composer-send"]');
  const statusHost = element.querySelector('[data-testid="lead-composer-status"]');
  const portal = document.createElement('div');
  portal.className = 'agent-command-history-portal';
  portal.dataset.testid = 'agent-command-history-portal';
  document.body.appendChild(portal);
  const detailPortal = document.createElement('div'); detailPortal.className = 'agent-command-history-detail-portal'; detailPortal.dataset.testid = 'agent-command-history-detail-portal'; document.body.appendChild(detailPortal);
  let menu = null, toggle = null, pollTimer = null, pollCommandId = null, inFlight = false, selectedCommandId = null, currentCommands = [], historyOpen = false, detailRowId = null;
  const historyAllowed = () => isSessionDetail(activeDetail());
  const setStatus = (text, kind = '') => { if (!statusHost) return; statusHost.textContent = text; statusHost.dataset.kind = kind; };
  const placeMenu = () => { if (!menu || !toggle) return; const rect = toggle.getBoundingClientRect(); menu.style.top = `${rect.bottom + 4}px`; menu.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - 240))}px`; };
  /** D-220: hover detail is an additive fixed overlay; it never selects a command or touches the composer. */
  const hideDetail = () => { detailRowId = null; detailPortal.replaceChildren(); };
  const placeDetail = (row) => {
    const id = row.getAttribute('data-archive-command');
    if (detailRowId === id && detailPortal.firstElementChild) return;
    const command = currentCommands.find((item) => item?.id === id);
    if (!command) return hideDetail();
    detailRowId = id; detailPortal.innerHTML = historyDetailMarkup(command);
    const popover = detailPortal.firstElementChild, rect = row.getBoundingClientRect(), width = popover.offsetWidth || 280, height = popover.offsetHeight || 180;
    const left = rect.right + 8 + width <= window.innerWidth ? rect.right + 8 : Math.max(8, rect.left - width - 8), top = Math.max(8, Math.min(rect.top, window.innerHeight - height - 8));
    popover.style.top = `${top}px`; popover.style.left = `${left}px`;
  };
  const closeHistory = () => { historyOpen = false; hideDetail(); for (const node of portal.querySelectorAll('[data-testid="agent-command-history-menu"]')) node.hidden = true; if (menu) menu.hidden = true; toggle?.setAttribute('aria-expanded', 'false'); };
  /** D-209/T-0011: replace the session-side flat detail nodes in place, before the composer. D-210: the pane-level result band is scoped OUT of this sweep. */
  const replaceDetailNodes = (html) => { if (!form || !session) return; for (const node of session.querySelectorAll('[data-agent-command-part]')) node.remove(); const template = document.createElement('template'); template.innerHTML = html; for (const node of Array.from(template.content.children)) { node.setAttribute('data-agent-command-part', ''); form.before(node); } };
  /** D-210/D-214: the result band is a direct pane child after the history bar, before the panels; no result removes it entirely (no empty-state band). */
  const replaceResultNode = (html) => { if (!historyBar) return; for (const node of element.querySelectorAll('[data-testid="agent-command-result"]')) node.remove(); if (!html) return; const template = document.createElement('template'); template.innerHTML = html; let anchor = historyBar; for (const node of Array.from(template.content.children)) { node.hidden = !historyAllowed(); anchor.after(node); anchor = node; } };
  const renderCommands = (commands) => {
    if (!historyBar || !form) return;
    currentCommands = Array.isArray(commands) ? commands : [];
    const rows = recentCommands(currentCommands);
    const current = rows.find((command) => command.id === selectedCommandId) ?? rows.at(-1);
    const older = rows.filter((command) => command.id !== current?.id).reverse();
    historyBar.innerHTML = historyBarMarkup(older, historyOpen);
    toggle = historyBar.querySelector('[data-testid="agent-command-history-toggle"]');
    menu = historyBar.querySelector('[data-testid="agent-command-history-menu"]'); hideDetail();
    if (menu) { portal.replaceChildren(menu); placeMenu(); }
    if (menu) menu.hidden = !historyOpen;
    replaceDetailNodes(commandDetailMarkup(current));
    replaceResultNode(commandResultMarkup(current));
    for (const node of element.querySelectorAll('[data-testid="agent-command-result"]')) void renderMarkdownInto(node, node.textContent);
    const process = element.querySelector('[data-testid="agent-command-process"]');
    if (process && current) void renderCommandProcess(process, api, current.id);
  };
  const refresh = async () => {
    if (isDisposed() || inFlight) return;
    inFlight = true;
    try {
      const commands = await api.getCommands();
      if (isDisposed()) return;
      renderCommands(Array.isArray(commands) ? commands : []);
      if (pollCommandId) {
        const command = (Array.isArray(commands) ? commands : []).find((item) => item.id === pollCommandId);
        const status = command ? statusOf(command) : 'pending';
        if (TERMINAL.has(status)) { pollCommandId = null; if (pollTimer) { window.clearInterval(pollTimer); pollTimer = null; } setStatus(`${command.id} ${status}`, status === 'completed' ? 'success' : 'error'); }
        else setStatus(`${pollCommandId} ${status === 'pending' ? 'queued/running' : status}…`, 'info');
      }
    } catch {
      if (!isDisposed()) { replaceResultNode(''); replaceDetailNodes('<div class="agent-session-error" data-testid="agent-session-error">Lead 命令记录读取失败；稍后重试，不伪造记录。</div>'); setStatus('命令记录读取失败', 'error'); }
    } finally { inFlight = false; }
  };
  const startPolling = (commandId) => { pollCommandId = commandId; if (pollTimer) window.clearInterval(pollTimer); pollTimer = window.setInterval(() => { void refresh(); }, POLL_MS); void refresh(); };
  const submit = async () => {
    if (!input || !send) return;
    const text = input.value;
    if (text.trim() === '') { setStatus('消息不能为空', 'error'); input.focus(); return; }
    if (text.length > MAX_TEXT_LENGTH) { setStatus(`消息最多 ${MAX_TEXT_LENGTH} 字符`, 'error'); input.focus(); return; }
    send.disabled = true;
    setStatus('发送中…', 'info');
    try {
      const response = await postRuntimeMessage({ text, actor: 'user' });
      if (isDisposed()) return;
      input.value = '';
      input.focus();
      setStatus(`已入队 · ${response.commandId} · ${response.status}`, 'info');
      startPolling(response.commandId);
    } catch (error) {
      if (!isDisposed()) { setStatus(`发送失败：${error instanceof Error ? error.message : '网络错误'}`, 'error'); input.focus(); }
    } finally { if (!isDisposed() && send) send.disabled = false; }
  };
  const selectArchive = (row) => { selectedCommandId = row.getAttribute('data-archive-command'); closeHistory(); renderCommands(currentCommands); };
  const onHistoryClick = (event) => {
    if (!(event.target instanceof Element)) return;
    if (!historyAllowed()) return;
    const row = event.target.closest('[data-archive-command]');
    if (row) { selectArchive(row); return; }
    const button = event.target.closest('[data-testid="agent-command-history-toggle"]');
    if (!button || !menu) return;
    toggle = button;
    historyOpen = !historyOpen;
    toggle.setAttribute('aria-expanded', String(historyOpen));
    menu.hidden = !historyOpen;
    if (historyOpen) placeMenu();
  };
  const onHistoryKeydown = (event) => { if (!(event.target instanceof Element) || (event.key !== 'Enter' && event.key !== ' ')) return; if (!historyAllowed()) return; const row = event.target.closest('[data-archive-command]'); if (row) { event.preventDefault(); selectArchive(row); } };
  const onHistoryHover = (event) => {
    if (!(event.target instanceof Element) || !historyOpen || !historyAllowed()) return;
    const row = event.target.closest('[data-archive-command]');
    if (row) placeDetail(row); else if (event.target.closest('[data-testid="agent-command-history-menu"]')) hideDetail();
  };
  const onHistoryHoverOut = (event) => { if (!(event.target instanceof Element)) return; const row = event.target.closest('[data-archive-command]'); if (row && !row.contains(event.relatedTarget)) hideDetail(); };
  const onDocumentClick = (event) => { if (!historyOpen || !(event.target instanceof Element)) return; if (event.target.closest('[data-testid="agent-command-history-toggle"], [data-testid="agent-command-history-menu"]')) return; closeHistory(); };
  const onDocumentKeydown = (event) => { if (event.key !== 'Escape' || !historyOpen) return; closeHistory(); toggle?.focus(); };
  const onViewport = () => { if (historyOpen) placeMenu(); hideDetail(); };
  element.addEventListener('click', onHistoryClick);
  element.addEventListener('keydown', onHistoryKeydown);
  portal.addEventListener('click', onHistoryClick);
  portal.addEventListener('keydown', onHistoryKeydown);
  portal.addEventListener('mouseover', onHistoryHover); portal.addEventListener('mouseout', onHistoryHoverOut); portal.addEventListener('focusin', onHistoryHover); portal.addEventListener('focusout', onHistoryHoverOut);
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('keydown', onDocumentKeydown);
  window.addEventListener('resize', onViewport);
  window.addEventListener('scroll', onViewport, true);
  form?.addEventListener('submit', (event) => { event.preventDefault(); void submit(); });
  input?.addEventListener('keydown', (event) => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); void submit(); } });
  void refresh();
  return {
    closeHistory,
    stop: () => {
      if (pollTimer) window.clearInterval(pollTimer);
      pollTimer = null; pollCommandId = null;
      element.removeEventListener('click', onHistoryClick); element.removeEventListener('keydown', onHistoryKeydown);
      portal.removeEventListener('click', onHistoryClick); portal.removeEventListener('keydown', onHistoryKeydown);
      document.removeEventListener('click', onDocumentClick); document.removeEventListener('keydown', onDocumentKeydown);
      window.removeEventListener('resize', onViewport); window.removeEventListener('scroll', onViewport, true);
      portal.removeEventListener('mouseover', onHistoryHover); portal.removeEventListener('mouseout', onHistoryHoverOut); portal.removeEventListener('focusin', onHistoryHover); portal.removeEventListener('focusout', onHistoryHoverOut); detailPortal.remove();
      portal.remove();
    },
  };
}

export function mountAgentDetailContent(tab, { workspace = {}, onOpenFile = () => undefined, onReady = () => undefined, onError = () => undefined, detail: detailKind = 'overview', onDetailChange = () => undefined } = {}) {
  const element = document.createElement('section'); element.className = 'content-pane agent-detail-content'; element.dataset.testid = 'agent-detail';
  let disposed = false;
  let stopSession = null;
  let closeSessionHistory = null;
  const agentId = tab.agentId ?? tab.id.replace(/^agent:/, '');
  const detail = buildAgentDetail(workspace, agentId);
  if (!detail) {
    element.innerHTML = `<div class="content-state" data-testid="agent-detail-empty"><strong>未找到 declared Agent</strong><span>${escapeHtml(agentId)} 不在当前声明式 family 目录中，不补造节点。</span></div>`;
    return { element, destroy: () => { disposed = true; } };
  }
  const { node, incoming, outgoing } = detail;
  const isLead = agentId === 'lead';
  const scope = node.scope === 'workspace' ? `workspace · ${escapeHtml(node.workspaceId ?? 'current')}` : escapeHtml(node.scope ?? 'unknown');
  element.innerHTML = `${isLead ? detailHeaderMarkup(detailKind) : tabsMarkup(detailKind)}
    <div data-agent-detail-panel="overview">
    <div class="detail-fields" data-testid="agent-detail-fields">
      <div><span>id</span><strong>${escapeHtml(node.id)}</strong></div><div><span>role</span><strong>${escapeHtml(node.role ?? '未知')}</strong></div><div><span>layer</span><strong>${escapeHtml(node.layer)}</strong></div>
      <div><span>scope</span><strong>${scope}</strong></div><div><span>status</span><strong>${escapeHtml(node.status ?? 'unknown')}</strong></div><div><span>source</span><strong>${escapeHtml(node.source ?? 'declared')}</strong></div>
    </div>
    <div class="detail-edges"><section><h2>入边 ${incoming.length}</h2><ul data-testid="agent-incoming-edges">${incoming.length ? incoming.join('') : '<li class="detail-edge detail-edge--empty">无</li>'}</ul></section><section><h2>出边 ${outgoing.length}</h2><ul data-testid="agent-outgoing-edges">${outgoing.length ? outgoing.join('') : '<li class="detail-edge detail-edge--empty">无</li>'}</ul></section></div>
    </div>
    ${sessionMarkup(isLead)}
    ${filesSectionMarkup()}`;
  const historyBar = element.querySelector('[data-testid="agent-detail-history-bar"]');
  let currentDetail = DETAIL_KINDS.has(detailKind) ? detailKind : 'overview';
  const setDetail = (kind, notify = true) => {
    if (!DETAIL_KINDS.has(kind)) return;
    currentDetail = kind;
    element.querySelectorAll('[data-agent-detail]').forEach((button) => { const active = button.dataset.agentDetail === kind; button.classList.toggle('is-active', active); button.setAttribute('aria-selected', String(active)); });
    element.querySelectorAll('[data-agent-detail-panel]').forEach((panel) => { panel.hidden = panel.dataset.agentDetailPanel !== kind; });
    if (historyBar) historyBar.hidden = !isSessionDetail(kind);
    const resultBand = element.querySelector('[data-testid="agent-command-result"]'); if (resultBand) resultBand.hidden = !isSessionDetail(kind);
    if (!isSessionDetail(kind)) closeSessionHistory?.();
    if (notify) onDetailChange(kind);
  };
  element.querySelector('[data-testid="agent-detail-tabs"]')?.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('[data-agent-detail]') : null;
    if (button) setDetail(button.dataset.agentDetail);
  });
  setDetail(currentDetail, false);
  if (isLead) {
    const session = mountLeadSession(element, { isDisposed: () => disposed, activeDetail: () => currentDetail });
    stopSession = session.stop;
    closeSessionHistory = session.closeHistory;
  }
  const fileList = element.querySelector('[data-testid="agent-session-files"]');
  fileList?.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('[data-agent-file-path]') : null;
    if (!button) return;
    const workspaceId = tab.workspaceId ?? workspace.id ?? 'chorus';
    openFileReference(onOpenFile, { workspaceId, path: button.getAttribute('data-agent-file-path') ?? '', title: button.textContent ?? '' });
  });
  void api.getWorkspaceTree('', 1).then((data) => {
    if (disposed || !fileList) return;
    const files = (Array.isArray(data?.entries) ? data.entries : []).filter((entry) => entry?.type === 'file' && typeof entry.path === 'string').slice(0, 8).map((entry) => entry.path);
    fileList.innerHTML = filesMarkup(files);
    onReady(files);
  }).catch(() => {
    if (!disposed) { element.insertAdjacentHTML('beforeend', '<div class="agent-session-error" data-testid="agent-session-error">工作区文件引用读取失败。</div>'); onError(new Error('workspace-tree-failed')); }
  });
  return {
    element,
    setDetail: (kind) => setDetail(kind, false),
    destroy: () => { disposed = true; stopSession?.(); },
  };
}
