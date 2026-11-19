/**
 * Command 屏视图（S3-3c 队列 + 最小 UI）：命令行、运行时队列 banner、命令屏结构。
 * 纯函数（输入 API 数据 → HTML 字符串），所有外部数据经 escapeHtml 转义。
 */
import { escapeHtml, formatTime } from './render-utils.js';

function commandStatusTone(status) {
  return status === 'completed' ? 'ok' : status === 'failed' ? 'bad' : status === 'running' ? 'warn' : status === 'queued' ? 'info' : 'neutral';
}

/** 队列快照 → banner HTML；queue 缺失/为空显示“队列空闲”。 */
export function renderRuntimeQueueBanner(queue) {
  const depth = typeof queue?.depth === 'number' ? queue.depth : 0;
  const running = typeof queue?.running === 'string' && queue.running !== '' ? queue.running : null;
  const queued = Array.isArray(queue?.queued) ? queue.queued : [];
  const total = typeof queue?.total === 'number' ? queue.total : depth + (running ? 1 : 0);
  const queuedText = queued.length > 0 ? ` · 排队：${queued.map((id) => escapeHtml(id)).join('、')}` : '';
  const runningText = running ? `运行中 ${escapeHtml(running)}` : '空闲';
  return `<div class="banner banner-info runtime-queue-banner" data-testid="runtime-queue" data-depth="${escapeHtml(String(depth))}" data-running="${escapeHtml(running ?? '')}">
    <strong>运行时队列</strong>
    <span>${escapeHtml(runningText)} · 排队 ${depth} 条${queuedText} · 待处理总数 ${total}（单 worker 串行，完成后自动下一条；失败不自动重试）</span>
  </div>`;
}

export function renderCommandRows(commands) {
  return commands
    .map((command) => {
      const result = command.result ?? null;
      const channel = command.channel === 'runtime' ? 'runtime' : 'legacy';
      const status = result?.status ?? (channel === 'runtime' ? 'queued' : command.status ?? 'pending');
      const tone = commandStatusTone(status);
      const badgeHtml = `<span class="badge badge-${tone}">${escapeHtml(status)}</span>`;
      const channelBadge = `<span class="badge badge-channel badge-channel-${channel}" data-channel="${channel}">${channel}</span>`;
      const routeBadge = result?.route ? `<span class="badge badge-route" data-route="${escapeHtml(result.route)}">route:${escapeHtml(result.route)}</span>` : '';
      const slowBadge = result?.route === 'delegate' && result?.slowLeaderStatus === 'completed'
        ? `<span class="badge badge-slow-${result.slowLeaderDissent === true ? 'dissent' : 'reviewed'}" data-slow-review="${result.slowLeaderDissent === true ? 'dissent' : 'reviewed'}">慢 leader ${result.slowLeaderDissent === true ? '有异议' : '已审查'}</span>`
        : result?.route === 'delegate' && result?.slowLeaderStatus === 'failed'
          ? '<span class="badge badge-slow-failed" data-slow-review="failed">慢 leader 失败</span>'
          : result?.route === 'delegate' && result?.slowLeaderStatus === 'skipped'
            ? '<span class="badge badge-slow-skipped" data-slow-review="skipped">慢 leader 未触发</span>'
            : '';
      const truncatedBadge = result?.truncated === true
        ? '<span class="badge badge-bad" data-truncated="true">结果截断</span>'
        : '';
      const dispatchButton = !result && channel === 'legacy'
        ? `<button class="btn btn-small btn-dispatch" type="button" data-dispatch-command="${escapeHtml(command.id)}" data-testid="dispatch-${escapeHtml(command.id)}">派发到 Lead</button>`
        : '';
      const retryButton = result?.status === 'failed'
        ? `<button class="btn btn-small btn-retry" type="button" data-retry-command="${escapeHtml(command.id)}" data-testid="retry-${escapeHtml(command.id)}">重试</button>`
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
        ${channelBadge}${badgeHtml}${routeBadge}${slowBadge}${truncatedBadge}
        <time class="command-time">${formatTime(command.ts)}</time>
        ${dispatchButton}${retryButton}
        ${resultBlock}
      </li>`;
    })
    .join('');
}

export function renderCommandScreen(commands) {
  const list = Array.isArray(commands) ? commands : [];
  return `<div class="screen" data-screen="command">
    <div class="banner banner-info" data-testid="command-note">
      <strong>S3-3c：发送到运行时（单 worker 队列，只读 runtime，不建 6 角色）。</strong>
      <span>主按钮「发送到运行时」会把命令写入 channel=runtime 并自动排队，单 worker 串行执行、完成后自动下一条；失败不自动重试。「仅记录」保持旧行为（不会自动执行），旧「派发到 Lead」路径仍保留可回退。写操作会被拦截，结果在 .chorus/command-results.jsonl，C-#### 按顺序执行。</span>
    </div>
    <div data-runtime-queue-slot>${renderRuntimeQueueBanner(null)}</div>
    <div data-decisions-panel><section class="panel"><p class="muted">决策加载中…</p></section></div>
    ${panel(
      '发送命令',
      `<form class="command-form" data-command-form>
        <label class="field"><span>命令文本</span><textarea data-testid="command-input" name="text" rows="3" maxlength="4000" placeholder="例如：总结当前工作区的任务和团队状态" required></textarea></label>
        <div class="form-row">
          <label class="field field-inline"><span>actor</span><input data-testid="command-actor" name="actor" value="user" /></label>
          <button class="btn btn-primary" type="submit" data-testid="runtime-submit">发送到运行时</button>
          <button class="btn" type="submit" data-testid="command-submit">仅记录</button>
          <span class="form-message" data-command-message aria-live="polite"></span>
        </div>
      </form>`,
    )}
    ${panel(
      `命令记录（${list.length}）`,
      `<div data-command-list data-testid="command-list">${list.length > 0 ? `<ul class="command-list">${renderCommandRows(list)}</ul>` : emptyState('暂无命令', '「发送到运行时」自动排队执行；「仅记录」写入命令日志、需手动派发。')}</div>`,
    )}
  </div>`;
}

function panel(title, body) {
  return `<section class="panel"><h2 class="panel-title">${escapeHtml(title)}</h2>${body}</section>`;
}

function emptyState(title, hint) {
  return `<div class="state state-empty" data-testid="empty-state"><strong>${escapeHtml(title)}</strong><p>${escapeHtml(hint)}</p></div>`;
}
