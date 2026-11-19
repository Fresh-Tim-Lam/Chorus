/**
 * Command 屏（S3-3c → UI-4/S3-3g）：迁移到 ui 工厂；保留运行时发送/仅记录/派发/队列/
 * 慢 leader/截断行为与选择器。Command 仅保留 Decisions 紧凑入口，详细决策在独立屏。
 */
import { escapeHtml, formatTime } from './render-utils.js';
import { badge, button, textArea, textInput } from './ui/primitives.js';
import { statusBadge } from './ui/status.js';
import { emptyState } from './ui/feedback.js';
import { panel } from './ui/panels.js';

/** 队列快照 → banner HTML；queue 缺失/为空显示“队列空闲”。 */
export function renderRuntimeQueueBanner(queue) {
  const depth = typeof queue?.depth === 'number' ? queue.depth : 0;
  const running = typeof queue?.running === 'string' && queue.running !== '' ? queue.running : null;
  const queued = Array.isArray(queue?.queued) ? queue.queued : [];
  const total = typeof queue?.total === 'number' ? queue.total : depth + (running ? 1 : 0);
  const queuedText = queued.length > 0 ? ` · 排队：${queued.map((id) => escapeHtml(id)).join('、')}` : '';
  const runningText = running ? `运行中 ${escapeHtml(running)}` : '空闲';
  return `<div class="c-banner banner banner-info runtime-queue-banner" data-testid="runtime-queue" data-depth="${escapeHtml(String(depth))}" data-running="${escapeHtml(running ?? '')}">
    <strong>运行时队列</strong>
    <span>${escapeHtml(runningText)} · 排队 ${depth} 条${queuedText} · 待处理总数 ${total}（单 worker 串行，完成后自动下一条；失败不自动重试）</span>
  </div>`;
}

function commandResult(command) {
  const result = command.result ?? null;
  const channel = command.channel === 'runtime' ? 'runtime' : 'legacy';
  const status = result?.status ?? (channel === 'runtime' ? 'queued' : command.status ?? 'pending');
  const channelBadge = badge({ label: channel, tone: channel === 'runtime' ? 'warn' : 'neutral', size: 'xs', attrs: { 'data-channel': channel, 'data-command-channel': channel } });
  const routeBadge = result?.route ? badge({ label: `route:${result.route}`, tone: 'warn', size: 'xs', attrs: { 'data-route': result.route } }) : '';
  const slowBadge = result?.route === 'delegate' && result?.slowLeaderStatus === 'completed'
    ? badge({ label: `慢 leader ${result.slowLeaderDissent === true ? '有异议' : '已审查'}`, tone: result.slowLeaderDissent === true ? 'bad' : 'warn', size: 'xs', attrs: { 'data-slow-review': result.slowLeaderDissent === true ? 'dissent' : 'reviewed' } })
    : result?.route === 'delegate' && result?.slowLeaderStatus === 'failed'
      ? badge({ label: '慢 leader 失败', tone: 'bad', size: 'xs', attrs: { 'data-slow-review': 'failed' } })
      : result?.route === 'delegate' && result?.slowLeaderStatus === 'skipped'
        ? badge({ label: '慢 leader 未触发', tone: 'neutral', size: 'xs', attrs: { 'data-slow-review': 'skipped' } })
        : '';
  const truncatedBadge = result?.truncated === true ? badge({ label: '结果截断', tone: 'bad', size: 'xs', attrs: { 'data-truncated': 'true' } }) : '';
  const dispatchButton = !result && channel === 'legacy'
    ? button({ label: '派发到 Lead', variant: 'secondary', size: 'sm', attrs: { 'data-dispatch-command': command.id, 'data-testid': `dispatch-${command.id}` } })
    : '';
  const retryButton = result?.status === 'failed'
    ? button({ label: '重试', variant: 'ghost', size: 'sm', attrs: { 'data-retry-command': command.id, 'data-testid': `retry-${command.id}` } })
    : '';
  const waiting = !result && channel === 'runtime'
    ? '<span class="command-result-line muted">已发送到运行时队列：等待当前任务完成或排队执行（无需再次派发）。</span>'
    : '';
  const running = result?.status === 'running'
    ? '<span class="command-result-line muted">运行中…（单 worker；完成后自动下一条）</span>'
    : '';
  const completed = result?.status === 'completed'
    ? `<span class="command-result-line muted">${escapeHtml(String(result.durationMs ?? 0))}ms · session ${escapeHtml(result.sessionId ?? '—')} · finish=${escapeHtml(result.finishReason ?? '—')} · ${escapeHtml(result.resumed === true ? 'resumed' : 'new-session')}</span>
       <p class="command-result-text">${escapeHtml(result.result ?? '')}</p>`
    : '';
  const failed = result?.status === 'failed'
    ? `<span class="command-result-line command-result-error">尝试 ${escapeHtml(String(result.attempt ?? 1))} 失败 · ${escapeHtml(result.error?.category ?? 'unknown')} · ${escapeHtml(result.error?.message ?? '')}</span>`
    : '';
  const resultBlock = result || waiting
    ? `<div class="command-result" data-result-status="${escapeHtml(result?.status ?? 'queued')}">${waiting}${running}${completed}${failed}</div>`
    : '';
  return `<li class="command-row" data-command-id="${escapeHtml(command.id)}" data-command-channel="${channel}">
    <code class="command-id">${escapeHtml(command.id)}</code>
    <span class="command-text">${escapeHtml(command.text)}</span>
    <span class="command-actor">${escapeHtml(command.actor ?? 'user')}</span>
    ${channelBadge}${statusBadge(status, { size: 'xs' })}${routeBadge}${slowBadge}${truncatedBadge}
    <time class="command-time">${formatTime(command.ts)}</time>
    ${dispatchButton}${retryButton}
    ${resultBlock}
  </li>`;
}

export function renderCommandRows(commands) {
  return (Array.isArray(commands) ? commands : []).map(commandResult).join('');
}
export function renderCommandScreen(commands) {
  const list = Array.isArray(commands) ? commands : [];
  const commandNote = bannerNote();
  return `<div class="screen" data-screen="command">
    ${commandNote}
    <div data-runtime-queue-slot>${renderRuntimeQueueBanner(null)}</div>
    ${decisionEntry()}
    ${panel({
      title: '发送命令',
      body: `<form class="command-form" data-command-form>
        ${textArea({ name: 'text', label: '命令文本', rows: 3, maxlength: 4000, required: true, placeholder: '例如：总结当前工作区的任务和团队状态', testid: 'command-input' })}
        <div class="form-row">
          ${textInput({ name: 'actor', value: 'user', label: 'actor', testid: 'command-actor' })}
          ${button({ label: '发送到运行时', variant: 'primary', type: 'submit', testid: 'runtime-submit' })}
          ${button({ label: '仅记录', variant: 'secondary', type: 'submit', testid: 'command-submit' })}
          <span class="form-message" data-command-message aria-live="polite"></span>
        </div>
      </form>`,
    })}
    ${panel({
      title: `命令记录（${list.length}）`,
      body: `<div data-command-list data-testid="command-list">${list.length > 0 ? `<ul class="command-list">${renderCommandRows(list)}</ul>` : emptyState('暂无命令', '「发送到运行时」自动排队执行；「仅记录」写入命令日志、需手动派发。')}</div>`,
    })}
  </div>`;
}

function bannerNote() {
  return `<div class="c-banner banner banner-info" data-testid="command-note" role="status">
    <strong>S3-3c：发送到运行时（单 worker 队列，只读 runtime，不建 6 角色）。</strong>
    <span>主按钮「发送到运行时」会把命令写入 channel=runtime 并自动排队，单 worker 串行执行、完成后自动下一条；失败不自动重试。「仅记录」保持旧行为（不会自动执行），旧「派发到 Lead」路径仍保留可回退。写操作会被拦截，结果在 .chorus/command-results.jsonl，C-#### 按顺序执行。</span>
  </div>`;
}

function decisionEntry() {
  return `<section class="c-panel decisions-entry" data-decisions-panel data-testid="decisions-entry">
    <div class="decisions-entry__head"><h2 class="c-panel__title">决策</h2><span class="c-badge" data-decisions-entry-count>—</span></div>
    <p class="muted">待决决策已移到独立的 Decisions 屏；Command 不再重复展示 Inbox。</p>
    <a class="c-button c-button--secondary c-button--sm" href="#/decisions" data-goto="#/decisions">查看 Decisions Inbox</a>
  </section>`;
}
