/**
 * Command 屏交互（S3-3c）：发送到运行时（队列）/ 仅记录（legacy）/ 刷新列表与队列 / 轮询结果。
 * 纯 DOM + API；不持有跨屏状态，失败只提示不伪造成功。
 */
import { api } from './api.js';
import { emptyState } from './views.js';
import { renderCommandRows, renderRuntimeQueueBanner } from './command-view.js';

const POLL_INTERVAL_MS = 1500;
const POLL_ATTEMPTS = 120;

export function commandMessage(text, tone) {
  const message = document.querySelector('[data-command-message]');
  if (!message) return;
  message.textContent = text;
  message.dataset.tone = tone;
}

export async function refreshCommandList() {
  const container = document.querySelector('[data-command-list]');
  if (!container) return null;
  try {
    const commands = await api.getCommands();
    container.innerHTML =
      commands.length > 0
        ? `<ul class="command-list">${renderCommandRows(commands)}</ul>`
        : emptyState('暂无命令', '「发送到运行时」自动排队执行；「仅记录」写入命令日志、需手动派发。');
    return commands;
  } catch {
    return null;
  }
}

export async function refreshRuntimeQueue() {
  try {
    const queue = await api.getRuntimeQueue();
    const node = document.querySelector('[data-runtime-queue]');
    if (node) node.outerHTML = renderRuntimeQueueBanner(queue);
  } catch {
    /* 队列横幅刷新失败不覆盖命令列表/提示；下次轮询会再试。 */
  }
}

async function pollDispatchResult(commandId) {
  for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    const commands = await refreshCommandList();
    await refreshRuntimeQueue();
    if (!commands) continue;
    const record = commands.find((command) => command.id === commandId)?.result;
    if (!record) continue;
    if (record.status === 'completed') {
      commandMessage(
        `完成 ${commandId} · ${record.durationMs ?? 0}ms · route=${record.route ?? '—'} · session ${record.sessionId ?? '—'}`,
        'ok',
      );
      return;
    }
    if (record.status === 'failed') {
      commandMessage(`失败 ${commandId} · ${record.error?.category ?? 'unknown'} · ${record.error?.message ?? ''}`, 'error');
      return;
    }
  }
  commandMessage(`${commandId} 仍在运行（可稍后刷新 Command 屏查看结果）`, 'pending');
}

export async function dispatchCommand(commandId) {
  commandMessage(`派发 ${commandId} 中…`, 'pending');
  try {
    const dispatch = await api.dispatchCommand(commandId);
    commandMessage(`已派发 ${commandId} · ${dispatch.status}（旧单 Lead 路径）`, 'pending');
  } catch (error) {
    commandMessage(`派发失败：${error instanceof Error ? error.message : String(error)}`, 'error');
    await refreshCommandList();
    return;
  }
  await pollDispatchResult(commandId);
}

/** 失败命令人工重试：runtime 命令重新入队（新 command），legacy 仍走旧 dispatch。 */
export async function retryCommand(commandId) {
  const commands = await refreshCommandList();
  const command = commands?.find((item) => item.id === commandId);
  if (!command) {
    commandMessage(`找不到 ${commandId}，无法重试`, 'error');
    return;
  }
  if (command.channel === 'runtime') {
    await submitText(command.text, `retry:${commandId}`, 'runtime');
    return;
  }
  await dispatchCommand(commandId);
}

async function submitText(text, actor, mode) {
  const form = document.querySelector('[data-command-form]');
  if (!form) return;
  commandMessage(mode === 'runtime' ? '发送到运行时…' : '记录中…', 'pending');
  const buttons = Array.from(form.querySelectorAll('button[type="submit"]'));
  buttons.forEach((button) => {
    button.disabled = true;
  });
  try {
    if (mode === 'runtime') {
      const result = await api.postRuntimeMessage(text, actor);
      commandMessage(`已发送到运行时 ${result.commandId} · ${result.status === 'running' ? '运行中' : '排队中'} · 队列深度 ${result.depth}`, 'ok');
      await refreshCommandList();
      await refreshRuntimeQueue();
      // 队列已接收就立即恢复按钮；后台轮询只负责更新结果，不阻塞继续发送下一条。
      void pollDispatchResult(result.commandId).catch(() => undefined);
    } else {
      const command = await api.postCommand(text, actor);
      commandMessage(`已记录 ${command.id} · 仅记录，不自动执行（需手动派发）`, 'ok');
      await refreshCommandList();
    }
  } catch (error) {
    commandMessage(`提交失败：${error instanceof Error ? error.message : String(error)}`, 'error');
  } finally {
    buttons.forEach((button) => {
      button.disabled = false;
    });
  }
}

function readForm(form) {
  const textarea = form.querySelector('[data-testid="command-input"]');
  const actorInput = form.querySelector('[data-testid="command-actor"]');
  return { text: textarea?.value?.trim() ?? '', actor: actorInput?.value?.trim() || 'user' };
}

export async function submitLegacyCommand(form) {
  const { text, actor } = readForm(form);
  if (text === '') {
    commandMessage('命令文本不能为空', 'error');
    return;
  }
  const textarea = form.querySelector('[data-testid="command-input"]');
  if (textarea) textarea.value = '';
  await submitText(text, actor, 'legacy');
}

export async function submitRuntimeMessage(form) {
  const { text, actor } = readForm(form);
  if (text === '') {
    commandMessage('命令文本不能为空', 'error');
    return;
  }
  const textarea = form.querySelector('[data-testid="command-input"]');
  if (textarea) textarea.value = '';
  await submitText(text, actor, 'runtime');
}
