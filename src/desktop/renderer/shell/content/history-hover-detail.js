/** D-220/T-0023: history-hover read-only detail — evidence-only field mapping, tooltip markup and detail-overlay lifecycle. */
import { escapeHtml } from '../../render-utils.js';

/** Shared zh-CN 24h formatter; lives with the hover helpers and is imported back by the content pane. */
export const formatTime = (value) => {
  if (!value) return '—';
  const date = typeof value === 'number' ? new Date(value) : new Date(String(value));
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('zh-CN', { hour12: false });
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

/** D-220: one dedicated portal + one additive fixed overlay; never selects a command or touches the composer. */
export function createHistoryDetailOverlay({ commands = () => [], visible = () => false } = {}) {
  const detailPortal = document.createElement('div');
  detailPortal.className = 'agent-command-history-detail-portal';
  detailPortal.dataset.testid = 'agent-command-history-detail-portal';
  document.body.appendChild(detailPortal);
  let detailRowId = null;
  const hideDetail = () => { detailRowId = null; detailPortal.replaceChildren(); };
  const placeDetail = (row) => {
    const id = row.getAttribute('data-archive-command');
    if (detailRowId === id && detailPortal.firstElementChild) return;
    const command = commands().find((item) => item?.id === id);
    if (!command) return hideDetail();
    detailRowId = id; detailPortal.innerHTML = historyDetailMarkup(command);
    const popover = detailPortal.firstElementChild, rect = row.getBoundingClientRect(), width = popover.offsetWidth || 280, height = popover.offsetHeight || 180;
    const left = rect.right + 8 + width <= window.innerWidth ? rect.right + 8 : Math.max(8, rect.left - width - 8), top = Math.max(8, Math.min(rect.top, window.innerHeight - height - 8));
    popover.style.top = `${top}px`; popover.style.left = `${left}px`;
  };
  const onHistoryHover = (event) => {
    if (!(event.target instanceof Element) || !visible()) return;
    const row = event.target.closest('[data-archive-command]');
    if (row) placeDetail(row); else if (event.target.closest('[data-testid="agent-command-history-menu"]')) hideDetail();
  };
  const onHistoryHoverOut = (event) => { if (!(event.target instanceof Element)) return; const row = event.target.closest('[data-archive-command]'); if (row && !row.contains(event.relatedTarget)) hideDetail(); };
  const attach = (portal) => {
    portal.addEventListener('mouseover', onHistoryHover); portal.addEventListener('mouseout', onHistoryHoverOut);
    portal.addEventListener('focusin', onHistoryHover); portal.addEventListener('focusout', onHistoryHoverOut);
  };
  const detach = (portal) => {
    portal.removeEventListener('mouseover', onHistoryHover); portal.removeEventListener('mouseout', onHistoryHoverOut);
    portal.removeEventListener('focusin', onHistoryHover); portal.removeEventListener('focusout', onHistoryHoverOut);
    detailPortal.remove();
  };
  return { detailPortal, hideDetail, placeDetail, onHistoryHover, onHistoryHoverOut, attach, detach };
}
