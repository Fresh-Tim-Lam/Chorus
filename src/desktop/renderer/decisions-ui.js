/**
 * Decisions 独立屏交互（UI-6，S3-3g）：加载/刷新列表、用户 resolve、待决 badge。
 * 不新增 API/存储；备注写入 resolution.note；无用户 cancel；不可逆动作用原生 dialog 确认。
 */
import { api } from './api.js';
import { escapeHtml } from './render-utils.js';
import { renderDecisionsScreen } from './decisions-view.js';
import { syncLayoutDom } from './ui/layout-ui.js';

function message(text, tone) {
  const node = document.querySelector('[data-decision-message]');
  if (!node) return;
  node.textContent = text;
  node.dataset.tone = tone;
}

export function syncDecisionsBadge(data) {
  const count = typeof data?.pending === 'number' ? data.pending : (data?.decisions ?? []).filter((decision) => decision.status === 'pending').length;
  const badge = document.querySelector('[data-decisions-badge]');
  if (badge) {
    badge.dataset.count = count > 99 ? '99+' : String(count);
    badge.hidden = count === 0;
    badge.setAttribute('aria-label', `待决决策 ${count} 项`);
  }
  const entry = document.querySelector('[data-decisions-entry-count]');
  if (entry) entry.textContent = count === 0 ? '无待决' : `${count} 项待决`;
}

export async function refreshDecisionsBadge() {
  try {
    const data = await api.getDecisions();
    syncDecisionsBadge(data);
    return data;
  } catch {
    return null;
  }
}

export async function refreshDecisionsScreen() {
  const container = document.querySelector('#screen-root');
  if (!container) return null;
  try {
    const data = await api.getDecisions();
    const selected = container.querySelector('[data-decision-select].is-selected')?.getAttribute('data-decision-id') ?? undefined;
    container.innerHTML = renderDecisionsScreen(data, selected);
    syncLayoutDom();
    syncDecisionsBadge(data);
    return data;
  } catch (error) {
    message(`决策加载失败：${error instanceof Error ? error.message : String(error)}`, 'error');
    return null;
  }
}

function selectedOptionId(detail, decisionId) {
  const checked = document.querySelector(`input[data-decision-option][data-decision-id="${CSS.escape(decisionId)}"]:checked`);
  return checked instanceof HTMLInputElement ? checked.value : undefined;
}

function confirmIrreversible(decision) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'c-dialog decision-confirm-dialog';
    dialog.setAttribute('data-testid', 'decision-confirm-dialog');
    dialog.innerHTML = `<form method="dialog" class="c-dialog__body">
      <h2>确认不可逆操作</h2>
      <p>该决定标记为不可逆：${escapeHtml(decision.risk?.impact ?? decision.summary)}</p>
      <p class="muted">${escapeHtml(decision.risk?.notes ?? '请确认已理解风险；确认后将记录用户决议。')}</p>
      <div class="c-dialog__actions">
        <button class="c-button c-button--secondary" value="cancel" type="submit">取消</button>
        <button class="c-button c-button--primary" value="confirm" type="submit">确认不可逆并批准</button>
      </div>
    </form>`;
    document.body.append(dialog);
    let settled = false;
    const close = (value) => {
      if (settled) return;
      settled = true;
      dialog.close();
      dialog.remove();
      resolve(value === 'confirm');
    };
    dialog.addEventListener('close', () => {
      if (!settled) {
        settled = true;
        dialog.remove();
        resolve(false);
      }
    }, { once: true });
    dialog.querySelector('button[value="cancel"]')?.addEventListener('click', (event) => {
      event.preventDefault();
      close('cancel');
    }, { once: true });
    dialog.querySelector('button[value="confirm"]')?.addEventListener('click', (event) => {
      event.preventDefault();
      close('confirm');
    }, { once: true });
    dialog.showModal();
    dialog.querySelector('button[value="cancel"]')?.focus();
  });
}

export async function handleDecisionAction(button) {
  const detail = button.closest('[data-decision-id]');
  if (!detail) return;
  const id = detail.getAttribute('data-decision-id') ?? '';
  const action = button.getAttribute('data-decision-action') ?? '';
  const detailNode = document.querySelector(`[data-testid="decision-detail"][data-decision-id="${CSS.escape(id)}"]`);
  const record = detailNode;
  const optionId = action === 'choose' ? selectedOptionId(detailNode, id) : undefined;
  const note = detailNode?.querySelector('[data-decision-note]')?.value?.trim() ?? '';
  if (action === 'choose' && optionId === undefined) {
    message('请选择一个选项后再确认', 'error');
    return;
  }
  if (action === 'request_changes' && note === '') {
    message('要求修改时必须填写备注', 'error');
    return;
  }
  if (button.getAttribute('data-irreversible') === 'true') {
    const decision = { risk: { impact: record?.querySelector('.decision-risk p')?.textContent ?? '该操作不可逆', notes: '' }, summary: record?.querySelector('.decision-summary')?.textContent ?? '' };
    if (!(await confirmIrreversible(decision))) return;
  }
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  message(`提交 ${id} 决议中…`, 'pending');
  try {
    await api.resolveDecision(id, { action, ...(optionId === undefined ? {} : { optionId }), ...(note ? { note } : {}), actor: 'user' });
    await refreshDecisionsScreen();
    await refreshDecisionsBadge();
    message(`${id} 已记录用户决议（${action}）`, 'ok');
  } catch (error) {
    message(`决议失败：${error instanceof Error ? error.message : String(error)}`, 'error');
    button.disabled = false;
    button.removeAttribute('aria-busy');
  }
}

/** 旧 Command Inbox 接口名兼容；task-65 后 Command 仅保留紧凑入口。 */
export async function refreshDecisionsPanel() {
  return refreshDecisionsScreen();
}
