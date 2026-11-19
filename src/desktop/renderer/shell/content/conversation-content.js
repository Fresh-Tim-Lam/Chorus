/** UI-30 conversation tab：Lead 只读展示现有 /api/commands + result；其他 Agent 明确 P1 未接入。 */
import { api } from '../../api.js';
import { escapeHtml, formatTime } from '../../render-utils.js';

export const AGENT_CHANNEL_UNAVAILABLE = '子 Agent 直连会话通道未接入（P1）';

export function normalizeCommand(command) {
  const result = command?.result ?? null;
  const ts = typeof command?.ts === 'number' && Number.isFinite(command.ts) ? command.ts : null;
  const completedAt = typeof result?.completedAt === 'string' ? Date.parse(result.completedAt) : Number.NaN;
  return {
    id: typeof command?.id === 'string' ? command.id : '',
    text: typeof command?.text === 'string' ? command.text : '',
    actor: typeof command?.actor === 'string' ? command.actor : 'user',
    channel: command?.channel === 'runtime' ? 'runtime' : 'legacy',
    status: typeof result?.status === 'string' ? result.status : command?.channel === 'runtime' ? 'queued' : 'pending',
    time: formatTime(ts),
    resultText: typeof result?.result === 'string' ? result.result : '',
    finishReason: typeof result?.finishReason === 'string' ? result.finishReason : null,
    completedTime: Number.isFinite(completedAt) ? formatTime(completedAt) : null,
    durationMs: typeof result?.durationMs === 'number' ? result.durationMs : null,
    error: result?.error && typeof result.error === 'object' ? {
      category: typeof result.error.category === 'string' ? result.error.category : 'unknown',
      message: typeof result.error.message === 'string' ? result.error.message : '',
    } : null,
  };
}

export function normalizeCommands(commands) {
  return (Array.isArray(commands) ? commands : []).map(normalizeCommand).sort((left, right) => right.id.localeCompare(left.id));
}

function resultMarkup(command) {
  if (command.error) return `<div class="command-result command-result--error" data-testid="command-error"><span class="command-result-label">错误 · ${escapeHtml(command.error.category)}</span><span>${escapeHtml(command.error.message)}</span></div>`;
  if (command.status === 'running') return '<div class="command-result command-result--muted" data-testid="command-result">运行中（结果记录 running）</div>';
  if (command.status === 'completed') {
    const meta = [command.completedTime ? `完成 ${escapeHtml(command.completedTime)}` : null, command.durationMs !== null ? `${command.durationMs}ms` : null].filter(Boolean).join(' · ');
    const body = command.resultText || `（无结果文本${command.finishReason ? `，finish=${escapeHtml(command.finishReason)}` : ''}）`;
    return `<div class="command-result" data-testid="command-result"><span class="command-result-label">结果${meta ? ` · ${meta}` : ''}</span><pre class="command-result-text">${escapeHtml(body)}</pre></div>`;
  }
  return `<div class="command-result command-result--muted" data-testid="command-result">等待结果（${escapeHtml(command.status)}）</div>`;
}

export function renderLeadCommands(commands) {
  const normalized = normalizeCommands(commands);
  if (normalized.length === 0) return '<div class="content-state" data-testid="conversation-empty">暂无 Lead 命令记录</div>';
  return `<div class="conversation-list" data-testid="conversation-list">${normalized.map((command) => `<article class="command-card" data-testid="conversation-command" data-command-id="${escapeHtml(command.id)}" data-command-status="${escapeHtml(command.status)}">
    <header class="command-card-head"><code>${escapeHtml(command.id)}</code><span class="command-status" data-testid="command-status">${escapeHtml(command.status)}</span><time class="command-time" data-testid="command-time">${escapeHtml(command.time)}</time></header>
    <p class="command-text">${escapeHtml(command.text)}</p>
    <div class="command-meta"><span>${escapeHtml(command.actor)}</span><span>${escapeHtml(command.channel)}</span></div>
    ${resultMarkup(command)}
  </article>`).join('')}</div>`;
}

export function mountLeadConversationContent() {
  const element = document.createElement('section');
  element.className = 'content-pane conversation-content';
  element.dataset.testid = 'conversation-lead';
  let destroyed = false;
  const renderLoading = () => { element.innerHTML = '<div class="content-state" data-testid="conversation-loading">加载 Lead 命令记录…</div>'; };
  const renderError = (error) => {
    element.innerHTML = `<div class="content-state content-state--error" data-testid="conversation-error"><strong>命令记录加载失败</strong><span>${escapeHtml(error?.message ?? '请求本地 daemon 失败')}</span><button class="content-action" type="button" data-conversation-retry>重试</button></div>`;
  };
  const load = async () => {
    renderLoading();
    try {
      const commands = await api.getCommands();
      if (!destroyed) element.innerHTML = `<header class="content-header"><div class="content-heading"><span class="content-title">Lead / Fast Coordinator</span><span class="content-badge">command 记录 · 只读</span></div><span class="content-meta">/api/commands</span></header>${renderLeadCommands(commands)}`;
    } catch (error) {
      if (!destroyed) renderError(error);
    }
  };
  element.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-conversation-retry]') : null;
    if (target) load();
  });
  load();
  return { element, destroy: () => { destroyed = true; } };
}

export function mountAgentUnavailableContent(tab) {
  const element = document.createElement('section');
  element.className = 'content-pane conversation-content';
  element.dataset.testid = 'conversation-unavailable';
  const name = typeof tab?.title === 'string' && tab.title !== '' ? tab.title : (tab?.agentId ?? '该 Agent');
  element.innerHTML = `<div class="content-state" data-testid="conversation-unavailable-state"><strong>${escapeHtml(name)}</strong><span>${escapeHtml(AGENT_CHANNEL_UNAVAILABLE)}</span><span class="content-note">当前只有 Lead 连接真实的 command/result 数据；不伪造子 Agent 对话。</span></div>`;
  return { element, destroy: () => undefined };
}
