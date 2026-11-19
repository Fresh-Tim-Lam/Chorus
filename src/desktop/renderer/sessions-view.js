/**
 * Sessions 视图（task-79 / UI-17..20）：纯函数 HTML。混合流 = user/status/route/slow/worker/answer/error/decision；
 * 没有字段就不渲染；阶段卡统一标注“完成后摘要”，不伪造实时进度。
 */
import { escapeHtml, formatTime } from './render-utils.js';
import { badge, button, chip } from './ui/primitives.js';
import { emptyState } from './ui/feedback.js';
import { renderCommandRows, renderRuntimeQueueBanner } from './command-view.js';
import {
  SESSION_FILTERS,
  SESSION_STATE_LABELS,
  contextItems,
  durationLabel,
  errorSummary,
  relativeTime,
  routeSummary,
  slowSummary,
  textPreview,
  workerSummary,
} from './sessions-model.js';

const STATE_TONES = { active: 'warn', waiting: 'neutral', 'needs-decision': 'warn', done: 'ok', failed: 'bad' };

function stateBadge(state) {
  return badge({ label: SESSION_STATE_LABELS[state] ?? state, tone: STATE_TONES[state] ?? 'neutral', size: 'xs', attrs: { 'data-session-state': state } });
}

function renderFilters(view) {
  return SESSION_FILTERS.map((filter) => chip({ label: filter.label, active: view.filter === filter.id, count: view.counts[filter.id] ?? 0, testid: `sessions-filter-${filter.id}`, attrs: { 'data-session-filter': filter.id } })).join('');
}

function metaLine(result) {
  const parts = [];
  if (typeof result?.durationMs === 'number') parts.push(`${result.durationMs}ms`);
  if (result?.finishReason) parts.push(`finish=${result.finishReason}`);
  if (typeof result?.attempt === 'number') parts.push(`attempt=${result.attempt}`);
  if (result?.resumed === true) parts.push('resumed');
  return parts.map((part) => `<span>${escapeHtml(part)}</span>`).join(' · ');
}

function renderList(view) {
  const { sessions, filteredSessions, selectedId, listError, loading } = view;
  let body;
  if (loading) body = '<div class="c-session-skeleton" aria-hidden="true"><span></span><span></span><span></span><span></span></div>';
  else if (listError) body = `<div class="c-session-list-error" data-testid="sessions-error" role="alert">${escapeHtml(listError)}<button type="button" class="c-button c-button--secondary c-button--sm" data-action="session-retry">重试</button></div>`;
  else if (sessions.length === 0) body = `<div data-testid="sessions-empty">${emptyState('还没有会话', '发一条消息开始；旧记录/派发在 Advanced。')}</div>`;
  else if (filteredSessions.length === 0) body = `<div data-testid="sessions-empty">${emptyState('当前筛选无会话', '切换筛选或在下方发送新消息。')}</div>`;
  else {
    body = filteredSessions.map((session) => {
      const selected = session.id === selectedId;
      return `<button type="button" class="c-session-item${selected ? ' is-selected' : ''}" role="option" aria-selected="${selected ? 'true' : 'false'}" data-testid="sessions-list-item" data-command-id="${escapeHtml(session.id)}">
        <span class="c-session-item__top"><span class="c-session-item__dot" data-state="${escapeHtml(session.state)}" aria-hidden="true"></span><code>${escapeHtml(session.id)}</code><time>${escapeHtml(relativeTime(session.command.ts, view.now))}</time></span>
        <span class="c-session-item__text" title="${escapeHtml(session.command.text)}">${escapeHtml(textPreview(session.command.text, 76))}</span>
        <span class="c-session-item__badges">${stateBadge(session.state)}${session.result?.route ? badge({ label: session.result.route, tone: 'neutral', size: 'xs' }) : ''}${session.result?.truncated === true ? badge({ label: 'truncated', tone: 'bad', size: 'xs' }) : ''}</span>
      </button>`;
    }).join('');
  }
  return `<aside class="c-sessions-list" data-testid="sessions-list" role="listbox" aria-label="会话列表">
    <div class="c-sessions-list__head"><span class="c-sessions-list__label">Runs</span><button type="button" class="c-icon-button c-sessions-list__collapse" data-action="session-list-toggle" aria-label="折叠会话列表" aria-expanded="${view.listCollapsed ? 'false' : 'true'}">‹</button></div>
    <div class="c-sessions-list__body">${body}</div>
    ${renderAdvanced(view)}
  </aside>`;
}

function renderAdvanced(view) {
  const commands = Array.isArray(view.advancedCommands) ? view.advancedCommands : [];
  const rows = commands.length > 0 ? `<ul class="command-list">${renderCommandRows(commands)}</ul>` : emptyState('暂无 legacy 命令', '「仅记录」写入命令日志、需手动派发。');
  return `<details class="c-sessions-advanced" data-testid="sessions-advanced">
    <summary data-testid="session-advanced-toggle">Advanced · legacy / 仅记录 / 派发</summary>
    <div class="c-sessions-advanced__body">
      <div class="c-banner banner banner-info" data-testid="command-note" role="status"><strong>Advanced</strong><span>「仅记录」写入 commands.jsonl、不自动执行；旧「派发到 Lead」保留可回退；runtime 主流程见上方 Sessions composer。</span></div>
      <div data-runtime-queue-slot>${renderRuntimeQueueBanner(view.queue)}</div>
      <form class="c-session-advanced-form" data-command-form>
        <label class="c-field"><span>命令文本</span><textarea class="c-textarea" name="text" rows="2" maxlength="4000" data-testid="command-input" placeholder="仅记录到 .chorus/commands.jsonl，不自动执行"></textarea></label>
        <div class="form-row">
          <label class="c-field c-field--inline"><span>actor</span><input class="c-input" name="actor" value="user" data-testid="command-actor" /></label>
          <button type="submit" class="c-button c-button--secondary c-button--sm" data-testid="command-submit">仅记录</button>
          <button type="submit" class="c-button c-button--primary c-button--sm" data-testid="runtime-submit">发送到运行时</button>
          <span class="form-message" data-command-message aria-live="polite"></span>
        </div>
      </form>
      <div data-testid="command-list" data-command-list>${rows}</div>
      <a class="c-button c-button--ghost c-button--sm" href="#/decisions" data-goto="#/decisions" data-testid="decisions-entry">Decisions Inbox</a>
    </div>
  </details>`;
}

function card({ testid, title, tone = 'neutral', meta = '', body = '', extra = '' }) {
  return `<section class="c-session-card c-session-card--${tone}" data-testid="${testid}">
    <div class="c-session-card__head"><h3>${escapeHtml(title)}</h3>${meta}</div>
    <div class="c-session-card__body">${body}</div>${extra}
  </section>`;
}

function renderFlow(session, view) {
  const command = session.command;
  const result = session.result;
  const cards = [];
  cards.push(card({
    testid: 'session-user',
    title: 'User message',
    meta: `<span class="muted">${escapeHtml(command.actor ?? 'user')} · ${escapeHtml(formatTime(command.ts))}</span>`,
    body: `<pre class="c-session-user-text">${escapeHtml(command.text)}</pre>`,
  }));
  const queueText = view.queue ? (session.queue.isRunning ? `运行中 · 队列 depth ${session.queue.depth}` : session.queue.isQueued ? `排队第 ${session.queue.position} 位 · depth ${session.queue.depth}` : '等待中 · 未在队列中') : '队列不可用';
  cards.push(card({
    testid: 'session-status-card',
    title: 'Run status',
    meta: stateBadge(session.state),
    body: `<div class="c-session-kv"><span>状态</span><strong>${escapeHtml(SESSION_STATE_LABELS[session.state])}</strong><span>队列</span><strong>${escapeHtml(queueText)}</strong>${result?.startedAt ? `<span>开始</span><strong>${escapeHtml(formatTime(result.startedAt))}</strong>` : ''}${result?.attempt ? `<span>attempt</span><strong>${escapeHtml(String(result.attempt))}</strong>` : ''}${result?.resumed === true ? '<span>session</span><strong>resumed</strong>' : ''}</div>${session.state === 'active' || session.state === 'waiting' ? '<p class="muted c-session-note">结果完成后显示阶段摘要；当前不显示实时 fast/slow/worker 进度。</p>' : ''}`,
  }));
  const route = routeSummary(result);
  if (route) cards.push(card({ testid: 'session-phase-route', title: 'Route（完成后摘要）', meta: badge({ label: route.route, tone: route.route === 'delegate' ? 'warn' : 'ok', size: 'xs' }), body: `<p>${escapeHtml(route.label)}</p>` }));
  const slow = slowSummary(result);
  if (slow) cards.push(card({ testid: 'session-phase-slow', title: `Slow leader（完成后摘要）`, tone: slow.tone, meta: badge({ label: slow.status, tone: slow.tone, size: 'xs' }), body: `<strong>${escapeHtml(slow.title)}</strong><p>${escapeHtml(slow.detail)}</p>` }));
  const worker = workerSummary(result);
  if (worker) cards.push(card({ testid: 'session-phase-worker', title: 'Worker（完成后摘要）', tone: worker.tone, meta: badge({ label: worker.status, tone: worker.tone, size: 'xs' }), body: `<strong>${escapeHtml(worker.title)}</strong><p>${escapeHtml(worker.detail)}</p>` }));
  if (result?.truncated === true) cards.push(card({ testid: 'session-truncated', title: '结果被截断', tone: 'bad', body: '<p>worker 输出因 max tokens 被截断，结果不完整；状态仍为 done。</p>' }));
  if (result?.status === 'completed') {
    cards.push(card({
      testid: 'session-answer',
      title: 'Answer',
      body: result.result ? `<pre class="c-session-answer-text">${escapeHtml(result.result)}</pre>` : '<p class="muted">结果为空</p>',
      extra: `<div class="c-session-card__meta">${metaLine(result)}</div>`,
    }));
  }
  const error = errorSummary(result);
  if (error) cards.push(card({ testid: 'session-error', title: 'Error', tone: 'bad', body: `<p><strong>${escapeHtml(error.category)}</strong>${error.attempt ? ` · attempt ${escapeHtml(String(error.attempt))}` : ''}</p><pre class="c-session-error-text" role="alert">${escapeHtml(error.message)}</pre><button type="button" class="c-button c-button--secondary c-button--sm" data-action="session-retry" data-command-id="${escapeHtml(session.id)}">重试</button>` }));
  const decisions = session.decisions ?? [];
  if (decisions.length > 0) {
    const first = decisions[0];
    const more = decisions.length > 1 ? ` · +${decisions.length - 1}` : '';
    cards.push(card({
      testid: 'session-decision-link',
      title: 'Decision 引用',
      tone: 'warn',
      meta: badge({ label: first.kind ?? 'decision', tone: 'warn', size: 'xs' }),
      body: `<p><strong>${escapeHtml(first.title ?? first.id ?? '待决决策')}</strong>${more}</p><p class="muted">${escapeHtml(first.summary ?? '')}</p>${first.blocking ? `<p>${badge({ label: 'blocking', tone: 'bad', size: 'xs' })}</p>` : ''}${first.risk?.level ? `<p>${badge({ label: `risk:${first.risk.level}`, tone: 'warn', size: 'xs' })}</p>` : ''}<a class="c-button c-button--secondary c-button--sm" href="#/decisions/${encodeURIComponent(first.id)}" data-goto="#/decisions/${encodeURIComponent(first.id)}">去 Decisions 处理</a>${first.requestedBy?.task ? `<a class="c-button c-button--ghost c-button--sm" href="#/tasks" data-goto="#/tasks">任务 ${escapeHtml(first.requestedBy.task)}</a>` : ''}<p class="muted">Session 内不内联审批；决策内容只读引用。</p>`,
    }));
  }
  return cards.join('');
}

function renderMain(view) {
  const session = view.selected;
  if (!session) {
    return `<main class="c-session-main" data-testid="session-main" aria-label="会话详情"><div class="c-session-no-selection">${emptyState('选择左侧会话', '或发送一条消息开始新的 runtime run。')}</div></main>`;
  }
  return `<main class="c-session-main" data-testid="session-main" aria-label="会话详情">
    <header class="c-session-main__head" data-testid="session-title">
      <div><code>${escapeHtml(session.id)}</code><p>${escapeHtml(textPreview(session.command.text, 120))}</p></div>
      <div class="c-session-main__meta">${stateBadge(session.state)}<span class="muted">${escapeHtml(durationLabel(session.result))}</span>${button({ label: '刷新', variant: 'ghost', size: 'sm', testid: 'session-refresh', attrs: { 'data-action': 'session-refresh' } })}</div>
    </header>
    <div class="c-session-flow" data-testid="session-flow" aria-live="polite">${renderFlow(session, view)}</div>
    ${renderComposer(view)}
  </main>`;
}

function renderComposer(view) {
  return `<form class="c-session-composer" data-testid="session-composer" data-session-composer>
    <label for="session-composer-input">发送消息</label>
    <textarea id="session-composer-input" class="c-textarea" data-testid="session-input" name="text" rows="2" maxlength="4000" placeholder="输入自然语言指令；Ctrl/Cmd+Enter 发送，Enter 换行"${view.submitting ? ' disabled' : ''}>${escapeHtml(view.composerValue ?? '')}</textarea>
    <div class="c-session-composer__row">
      <span class="muted c-session-composer__hint">仅自然语言 · 无附件/富文本/@ · 单 worker 排队</span>
      <span class="form-message" data-session-composer-status data-tone="${escapeHtml(view.composerTone ?? 'neutral')}" aria-live="polite">${escapeHtml(view.composerStatus ?? '')}</span>
      <button type="submit" class="c-button c-button--primary c-button--sm" data-testid="session-send"${view.submitting || !String(view.composerValue ?? '').trim() ? ' disabled' : ''}>${view.submitting ? '发送中…' : '发送'}</button>
    </div>
  </form>`;
}

function renderContext(view) {
  const session = view.selected;
  const items = session ? contextItems(session, { queue: view.queue }) : [];
  const rows = items.map((item) => `<div class="c-session-context__row" data-context-key="${escapeHtml(item.key)}"><span>${escapeHtml(item.label)}</span><strong title="${escapeHtml(item.value)}">${escapeHtml(item.value)}</strong></div>`).join('');
  return `<aside class="c-session-context${view.contextCollapsed ? ' is-collapsed' : ''}" data-testid="session-context" aria-label="会话上下文">
    <div class="c-session-context__head"><h3>Context</h3><button type="button" class="c-icon-button" data-action="session-context-toggle" aria-label="折叠上下文" aria-expanded="${view.contextCollapsed ? 'false' : 'true'}">×</button></div>
    ${view.queueError ? '<p class="c-session-context__error" role="status">队列暂不可用</p>' : ''}
    ${view.decisionsError ? '<p class="c-session-context__error" role="status">决策引用暂不可用（只读查询失败）</p>' : ''}
    <div class="c-session-context__body">${session ? rows : '<p class="muted">未选择会话</p>'}</div>
    <div class="c-session-context__links"><a class="c-button c-button--secondary c-button--sm" href="#/tasks" data-goto="#/tasks">Tasks</a><a class="c-button c-button--secondary c-button--sm" href="#/workspace/files" data-goto="#/workspace/files">Files</a><a class="c-button c-button--secondary c-button--sm" href="#/decisions" data-goto="#/decisions">Decisions</a></div>
  </aside>`;
}

export function renderSessionsScreen(view = {}) {
  const sessions = Array.isArray(view.sessions) ? view.sessions : [];
  const filteredSessions = Array.isArray(view.filteredSessions) ? view.filteredSessions : sessions;
  const counts = view.counts ?? { all: sessions.length };
  const normalized = { ...view, sessions, filteredSessions, counts, now: view.now ?? Date.now() };
  const queueText = view.queue ? `队列 depth ${view.queue.depth ?? 0} · running ${view.queue.running ?? '—'}` : '队列不可用';
  return `<div class="screen c-sessions-screen${view.contextCollapsed ? ' is-context-collapsed' : ''}${view.listCollapsed ? ' is-list-collapsed' : ''}" data-screen="sessions" data-testid="sessions-screen">
    <div class="c-sessions-toolbar" role="toolbar" aria-label="Sessions 工具">
      <span class="c-sessions-toolbar__queue" data-testid="session-queue">${escapeHtml(queueText)}</span>
      <div class="c-sessions-toolbar__filters">${renderFilters(normalized)}</div>
      <span class="c-sessions-toolbar__spacer"></span>
      <button type="button" class="c-button c-button--ghost c-button--sm" data-action="session-list-toggle" aria-expanded="${view.listCollapsed ? 'false' : 'true'}">${view.listCollapsed ? '显示会话列表' : '隐藏会话列表'}</button>
      <button type="button" class="c-button c-button--ghost c-button--sm" data-action="session-context-toggle" data-testid="session-context-toggle" aria-expanded="${view.contextCollapsed ? 'false' : 'true'}">${view.contextCollapsed ? '显示上下文' : '隐藏上下文'}</button>
      ${button({ label: '刷新', variant: 'secondary', size: 'sm', testid: 'session-refresh', attrs: { 'data-action': 'session-refresh' } })}
    </div>
    <div class="c-sessions-body">
      ${renderList(normalized)}
      <button type="button" class="c-resizer c-resizer--sessions-list" data-resizer="sessions-list" role="separator" aria-orientation="vertical" aria-label="调整会话列表宽度" aria-valuemin="240" aria-valuemax="320" aria-valuenow="${view.listCollapsed ? 0 : (view.listWidth ?? 260)}"></button>
      ${renderMain(normalized)}
      <button type="button" class="c-resizer c-resizer--sessions-context" data-resizer="sessions-context" role="separator" aria-orientation="vertical" aria-label="调整上下文宽度" aria-valuemin="240" aria-valuemax="320" aria-valuenow="${view.contextCollapsed ? 0 : (view.contextWidth ?? 260)}"></button>
      ${renderContext(normalized)}
    </div>
  </div>`;
}
