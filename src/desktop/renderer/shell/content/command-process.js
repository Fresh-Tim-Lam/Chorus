/** D-196：命令过程时间线；只渲染 runtime 已记录的可证事件。 */
import { escapeHtml } from '../../render-utils.js';

export async function renderCommandProcess(node, api, commandId) {
  if (!node) return;
  if (!api?.getRuntimeEvents) { node.textContent = '过程未接入'; node.dataset.process = 'unavailable'; return; }
  try {
    const body = await api.getRuntimeEvents(commandId);
    const events = Array.isArray(body?.events) ? body.events : [];
    if (events.length === 0) { node.textContent = '未记录可证过程事件'; node.dataset.process = 'empty'; return; }
    node.innerHTML = `<div class="command-process-head">可证过程事件</div><ol class="command-process-list">${events.map((event) => `<li><time>${escapeHtml(event.ts ?? '')}</time><span class="command-process-name">${escapeHtml(event.event ?? '')}</span><span class="command-process-meta">${escapeHtml(event.phase ?? '')}${event.route ? ` · ${escapeHtml(event.route)}` : ''}${event.error ? ` · ${escapeHtml(event.error)}` : ''}</span></li>`).join('')}</ol>`;
    node.dataset.process = 'ready';
  } catch {
    node.textContent = '过程读取失败'; node.dataset.process = 'error';
  }
}
