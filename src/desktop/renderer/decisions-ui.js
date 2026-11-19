/**
 * Decisions Inbox 交互（S3-3d 最小闭环）：刷新面板、用户 resolve。
 * 用户点击后局部刷新一次；不轮询/不重复通知。视觉由设计团队后续重做。
 */
import { api } from './api.js';
import { escapeHtml } from './render-utils.js';
import { renderDecisionsPanel } from './decisions-view.js';

function panelMessage(text, tone) {
  const node = document.querySelector('[data-decision-message]');
  if (!node) return;
  node.textContent = text;
  node.dataset.tone = tone;
}

export async function refreshDecisionsPanel() {
  const node = document.querySelector('[data-decisions-panel]');
  if (!node) return null;
  try {
    const data = await api.getDecisions();
    node.outerHTML = renderDecisionsPanel(data.decisions ?? []);
    return data;
  } catch (error) {
    node.innerHTML = `<div class="state state-error" data-testid="decisions-error"><strong>决策加载失败</strong><p>${escapeHtml(error instanceof Error ? error.message : String(error))}</p><button class="btn" type="button" data-decisions-retry>重试</button></div>`;
    return null;
  }
}

export async function handleDecisionAction(button) {
  const card = button.closest('[data-decision-id]');
  if (!card) return;
  const id = card.getAttribute('data-decision-id') ?? '';
  const action = button.getAttribute('data-decision-action') ?? '';
  const optionId = button.getAttribute('data-option-id') ?? undefined;
  const note = card.querySelector('[data-decision-note]')?.value?.trim() ?? '';
  if (action === 'request_changes' && note === '') {
    panelMessage('要求修改时必须填写备注', 'error');
    return;
  }
  button.disabled = true;
  panelMessage(`提交 ${id} 决议中…`, 'pending');
  try {
    await api.resolveDecision(id, { action, ...(optionId ? { optionId } : {}), ...(note ? { note } : {}), actor: 'user' });
    await refreshDecisionsPanel();
    panelMessage(`${id} 已记录用户决议（${action}）`, 'ok');
  } catch (error) {
    panelMessage(`决议失败：${error instanceof Error ? error.message : String(error)}`, 'error');
    button.disabled = false;
  }
}

export function refreshDecisionsAfterAction() {
  return refreshDecisionsPanel();
}
