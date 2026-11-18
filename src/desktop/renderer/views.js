/**
 * Chorus 五屏视图渲染（S2-2）：纯函数 —— 输入 daemon API 数据，输出 HTML 字符串。
 *
 * 不做 fetch、不碰 DOM、不持有状态；所有来自 API/用户的数据都经 escapeHtml 转义。
 * 三态：loading / error / empty 由本文件提供，app.js 负责切换。
 */

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const STATUS_TONE = {
  completed: 'ok',
  active: 'ok',
  in_progress: 'warn',
  pending: 'warn',
  ready: 'info',
  blocked: 'bad',
};

export function formatTime(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return '—';
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return '—';
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function badge(status) {
  const tone = STATUS_TONE[status] ?? 'neutral';
  return `<span class="badge badge-${tone}">${escapeHtml(status ?? 'unknown')}</span>`;
}

export function loadingState(label) {
  return `<div class="state state-loading" data-testid="loading-state"><span class="spinner" aria-hidden="true"></span><span>${escapeHtml(label)}</span></div>`;
}

export function errorState(message) {
  return `<div class="state state-error" data-testid="error-state"><strong>加载失败</strong><p>${escapeHtml(message)}</p><button class="btn" type="button" data-retry>重试</button></div>`;
}

export function emptyState(title, hint) {
  return `<div class="state state-empty" data-testid="empty-state"><strong>${escapeHtml(title)}</strong><p>${escapeHtml(hint)}</p></div>`;
}

function panel(title, body, extraClass = '') {
  return `<section class="panel ${extraClass}"><h2 class="panel-title">${escapeHtml(title)}</h2>${body}</section>`;
}

function countCard(label, value, hint) {
  return `<article class="count-card"><span class="count-label">${escapeHtml(label)}</span><strong class="count-value">${escapeHtml(value)}</strong><span class="count-hint">${escapeHtml(hint)}</span></article>`;
}

function kv(rows) {
  const items = rows
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `<div class="kv-row"><dt>${escapeHtml(key)}</dt><dd>${escapeHtml(value)}</dd></div>`)
    .join('');
  return `<dl class="kv">${items}</dl>`;
}

export function renderEventRows(events) {
  return events
    .map(
      (event) => `<li class="event-row">
        <span class="event-kind">${badge(event.kind ?? 'event')}</span>
        <span class="event-text">${escapeHtml(event.task ?? event.taskId ?? '—')}${event.agent ? ` · ${escapeHtml(event.agent)}` : ''}</span>
        <time class="event-time">${formatTime(event.ts)}</time>
      </li>`,
    )
    .join('');
}

function commandStatusTone(status) {
  return status === 'completed' ? 'ok' : status === 'failed' ? 'bad' : status === 'running' ? 'warn' : 'info';
}
export function renderCommandRows(commands) {
  return commands
    .map((command) => {
      const result = command.result ?? null;
      const status = result?.status ?? command.status ?? 'pending';
      const tone = commandStatusTone(status);
      const badgeHtml = `<span class="badge badge-${tone}">${escapeHtml(status)}</span>`;
      const dispatchButton = result
        ? ''
        : `<button class="btn btn-small btn-dispatch" type="button" data-dispatch-command="${escapeHtml(command.id)}" data-testid="dispatch-${escapeHtml(command.id)}">派发到 Lead</button>`;
      const retryButton = result?.status === 'failed'
        ? `<button class="btn btn-small btn-retry" type="button" data-retry-command="${escapeHtml(command.id)}" data-testid="retry-${escapeHtml(command.id)}">重试</button>`
        : '';
      const running = result?.status === 'running'
        ? '<span class="command-result-line muted">运行中…（单 Lead session；完成后自动刷新）</span>'
        : '';
      const completed = result?.status === 'completed'
        ? `<span class="command-result-line muted">${escapeHtml(String(result.durationMs ?? 0))}ms · session ${escapeHtml(result.sessionId ?? '—')} · finish=${escapeHtml(result.finishReason ?? '—')} · ${escapeHtml(result.resumed === true ? 'resumed' : 'new-session')}</span>
           <p class="command-result-text">${escapeHtml(result.result ?? '')}</p>`
        : '';
      const failed = result?.status === 'failed'
        ? `<span class="command-result-line command-result-error">尝试 ${escapeHtml(String(result.attempt ?? 1))} 失败 · ${escapeHtml(result.error?.category ?? 'unknown')} · ${escapeHtml(result.error?.message ?? '')}</span>`
        : '';
      const resultBlock = result
        ? `<div class="command-result" data-result-status="${escapeHtml(result.status)}">${running}${completed}${failed}</div>`
        : '';
      return `<li class="command-row" data-command-id="${escapeHtml(command.id)}">
        <code class="command-id">${escapeHtml(command.id)}</code>
        <span class="command-text">${escapeHtml(command.text)}</span>
        <span class="command-actor">${escapeHtml(command.actor ?? 'user')}</span>
        ${badgeHtml}
        <time class="command-time">${formatTime(command.ts)}</time>
        ${dispatchButton}${retryButton}
        ${resultBlock}
      </li>`;
    })
    .join('');
}
export function renderWorkspaceScreen(snapshot) {
  if (!snapshot || !snapshot.workspace) {
    return emptyState('暂无工作区数据', 'daemon 未返回 workspace 快照，请确认 dev server 已启动。');
  }
  const { workspace, team, counts, recentEvents, recentCommands, warnings } = snapshot;
  const byStatus = counts?.byStatus ?? {};
  const statusText = Object.entries(byStatus)
    .map(([status, amount]) => `${status} ${amount}`)
    .join(' · ');
  const warningsText = [];
  if (warnings?.invalidWorkspaceJson) warningsText.push('workspace.json 非法，已回退默认值');
  if (warnings?.corruptJsonLines > 0) warningsText.push(`${warnings.corruptJsonLines} 行 JSONL 损坏已跳过`);
  if (warnings?.missingFiles?.length) warningsText.push(`缺失：${warnings.missingFiles.join('、')}`);

  const events = recentEvents ?? [];
  const commands = recentCommands ?? [];
  return `<div class="screen" data-screen="workspace">
    ${
      warningsText.length > 0
        ? `<div class="banner banner-warn" data-testid="workspace-warnings"><strong>读取告警</strong><span>${escapeHtml(warningsText.join('；'))}</span></div>`
        : ''
    }
    <div class="count-grid">
      ${countCard('任务', counts?.tasks ?? 0, statusText || '任务板')}
      ${countCard('事件', counts?.events ?? 0, 'metrics events')}
      ${countCard('命令', counts?.commands ?? 0, `${counts?.commandsPending ?? 0} 条 pending`)}
      ${countCard('团队', team?.developmentTeam?.length ?? 0, 'developmentTeam')}
    </div>
    <div class="split">
      ${panel(
        '工作区',
        `${kv([
          ['id', workspace.id],
          ['name', workspace.name],
          ['root', workspace.root],
          ['status', workspace.status],
          ['schema', workspace.schema],
        ])}
        <div class="quick-links">
          <button class="btn" type="button" data-goto="#/tasks">查看任务</button>
          <button class="btn" type="button" data-goto="#/team">查看团队</button>
          <button class="btn" type="button" data-goto="#/command">提交命令</button>
        </div>`,
      )}
      ${panel(
        `最近事件（${events.length}）`,
        events.length > 0 ? `<ul class="event-list">${renderEventRows(events)}</ul>` : emptyState('暂无事件', '任务板操作会写入 .chorus/metrics/events.jsonl。'),
      )}
    </div>
    ${panel(
      `最近命令（${commands.length}）`,
      commands.length > 0 ? `<ul class="command-list">${renderCommandRows(commands)}</ul>` : emptyState('暂无命令', 'Command 屏可提交第一条命令（只记录，待 S3 执行）。'),
    )}
  </div>`;
}

function memberCard(member) {
  return `<article class="member-card">
    <div class="member-head"><strong>${escapeHtml(member.name ?? member.id)}</strong>${badge(member.status ?? 'active')}</div>
    <div class="member-meta"><span>${escapeHtml(member.role ?? '—')}</span><span class="muted">domain · ${escapeHtml(member.domain ?? '—')}</span></div>
  </article>`;
}

export function renderTeamScreen(team) {
  const members = team?.developmentTeam ?? [];
  const taskTeams = team?.taskTeams ?? [];
  return `<div class="screen" data-screen="team">
    <p class="screen-lead">当前开发团队（developmentTeam）；任务团队（taskTeams）在 S3 迁移后出现。</p>
    <div class="member-grid">${members.length > 0 ? members.map(memberCard).join('') : emptyState('暂无团队成员', '.chorus/workspace.json 的 developmentTeam 为空。')}</div>
    ${panel(
      `任务团队（${taskTeams.length}）`,
      taskTeams.length > 0
        ? `<ul class="task-team-list">${taskTeams
            .map((taskTeam) => `<li><strong>${escapeHtml(taskTeam.name ?? taskTeam.id)}</strong>${badge(taskTeam.status ?? 'active')}</li>`)
            .join('')}</ul>`
        : emptyState('暂无任务团队', 'S3 迁移后出现：任务团队与任务/记忆卡将由 S3 导入，当前 developmentTeam 仅用于 S2 展示。'),
    )}
  </div>`;
}

function taskRow(task) {
  return `<button class="task-row" type="button" data-task-id="${escapeHtml(task.id)}">
    <code class="task-id">${escapeHtml(task.id)}</code>
    <span class="task-title">${escapeHtml(task.title ?? '（无标题）')}</span>
    ${badge(task.status ?? 'unknown')}
    <span class="task-owner">${escapeHtml(task.ownerId ?? '—')}</span>
    <span class="task-rev">r${escapeHtml(task.revision ?? 0)}</span>
  </button>`;
}

export function renderTasksScreen(tasks, filter = 'all') {
  const list = Array.isArray(tasks) ? tasks : [];
  const filters = [
    ['all', '全部'],
    ['ready', 'ready'],
    ['in_progress', 'in_progress'],
    ['completed', 'completed'],
  ];
  const filtered = filter === 'all' ? list : list.filter((task) => task.status === filter);
  const filterBar = filters
    .map(
      ([value, label]) =>
        `<button class="chip ${value === filter ? 'is-active' : ''}" type="button" data-task-filter="${value}">${escapeHtml(label)}</button>`,
    )
    .join('');
  return `<div class="screen" data-screen="tasks">
    <div class="toolbar">${filterBar}<span class="muted">共 ${list.length} 个任务 · 当前 ${filtered.length} 个</span></div>
    <div class="split split-tasks">
      <section class="panel panel-list" data-testid="task-list">
        ${
          filtered.length > 0
            ? `<div class="task-list">${filtered.map(taskRow).join('')}</div>`
            : emptyState('暂无任务', '任务板为空；B0-1 任务会写入 .chorus/tasks/board.jsonl。')
        }
      </section>
      <aside class="panel panel-detail" id="task-detail" data-testid="task-detail">
        ${emptyState('选择任务', '点击左侧任务查看 acceptance / writeScopes / evidence / owner / 时间；本屏只读，不改任务状态。')}
      </aside>
    </div>
  </div>`;
}

export function renderTaskDetail(task) {
  if (!task || !task.id) return emptyState('任务不存在', 'daemon 未返回该任务。');
  const scopes = (task.writeScopes ?? []).map((scope) => `<code class="chip">${escapeHtml(scope)}</code>`).join('');
  const evidence = (task.evidence ?? []).map((item) => `<li><code>${escapeHtml(item)}</code></li>`).join('');
  return `<h2 class="panel-title">${escapeHtml(task.id)} · ${escapeHtml(task.title ?? '（无标题）')}</h2>
    <div class="detail-status">${badge(task.status ?? 'unknown')}${task.ownerId ? `<span class="muted">owner · ${escapeHtml(task.ownerId)}</span>` : ''}</div>
    ${kv([
      ['revision', task.revision],
      ['attempts', task.attempts],
      ['createdAt', formatTime(task.createdAt)],
      ['claimedAt', task.claimedAt ? formatTime(task.claimedAt) : ''],
      ['completedAt', task.completedAt ? formatTime(task.completedAt) : ''],
      ['readyAt', task.readyAt ? formatTime(task.readyAt) : ''],
      ['acceptance', task.acceptance ?? ''],
    ])}
    <h3 class="detail-sub">writeScopes</h3>
    <div class="chip-row">${scopes || '<span class="muted">—</span>'}</div>
    <h3 class="detail-sub">evidence</h3>
    ${evidence ? `<ul class="evidence-list">${evidence}</ul>` : '<p class="muted">暂无 evidence</p>'}
    ${(task.blockedBy ?? []).length > 0 ? `<h3 class="detail-sub">blockedBy</h3><p>${escapeHtml((task.blockedBy ?? []).join('、'))}</p>` : ''}`;
}

export function renderCommandScreen(commands) {
  const list = Array.isArray(commands) ? commands : [];
  return `<div class="screen" data-screen="command">
    <div class="banner banner-info" data-testid="command-note">
      <strong>S3-3a：单 Lead 只读 session 真实派发。</strong>
      <span>提交只记录命令（不会自动执行）；点「派发到 Lead」才会启动本机只读 runtime 执行。当前只建 1 个 Lead session，不建 6 角色；写操作会被拦截，结果写入 .chorus/command-results.jsonl，失败不伪造成功。</span>
    </div>
    ${panel(
      '提交命令',
      `<form class="command-form" data-command-form>
        <label class="field"><span>命令文本</span><textarea data-testid="command-input" name="text" rows="3" maxlength="4000" placeholder="例如：只回复 CHORUS_LEAD_OK，不要修改任何文件" required></textarea></label>
        <div class="form-row">
          <label class="field field-inline"><span>actor</span><input data-testid="command-actor" name="actor" value="user" /></label>
          <button class="btn btn-primary" type="submit" data-testid="command-submit">提交命令</button>
          <span class="form-message" data-command-message aria-live="polite"></span>
        </div>
      </form>`,
    )}
    ${panel(
      `命令记录（${list.length}）`,
      `<div data-command-list data-testid="command-list">${list.length > 0 ? `<ul class="command-list">${renderCommandRows(list)}</ul>` : emptyState('暂无命令', '提交后以 C-#### 递增写入命令日志；点击「派发到 Lead」才会真实执行。')}</div>`,
    )}
  </div>`;
}

export function renderTimelineScreen(events) {
  const list = Array.isArray(events) ? events : [];
  return `<div class="screen" data-screen="timeline">
    <p class="screen-lead">metrics 事件流（倒序，最多 50 条）；只读视图，事件来自 .chorus/metrics/events.jsonl。</p>
    ${panel(
      `事件（${list.length}）`,
      list.length > 0 ? `<ol class="event-list timeline">${renderEventRows(list)}</ol>` : emptyState('暂无时间线事件', '任务板操作与命令提交会写入事件流。'),
    )}
  </div>`;
}
