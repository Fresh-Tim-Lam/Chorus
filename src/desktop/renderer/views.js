/**
 * Chorus 六屏中的四屏视图渲染（S2-2；S3-3f 迁移四屏到 ui 工厂）：纯函数 —— API 数据 → HTML 字符串。
 *
 * 不做 fetch、不碰 DOM、不持状态；动态数据全部经 escapeHtml；控件来自 ui/ 工厂
 * （buttons/panels/cards/rows/state），旧 command-view 收进 Sessions Advanced；
 * 三态：loading / error / empty 由 ui/feedback 提供，app.js 负责切换。
 */
import { escapeHtml, formatTime } from './render-utils.js';
import { button, chip } from './ui/primitives.js';
import { banner, emptyState as emptyBlock, errorState as errorBlock, loadingState as loadingBlock } from './ui/feedback.js';
import { card, kvList, listRow, panel, splitPane, statTile, toolbar } from './ui/panels.js';
import { statusBadge } from './ui/status.js';
import { renderCommandRows } from './command-view.js';

export { badge, escapeHtml, formatTime } from './render-utils.js';
export { renderCommandRows, renderCommandScreen, renderRuntimeQueueBanner } from './command-view.js';

export function loadingState(label) {
  return loadingBlock(label);
}

export function errorState(message) {
  return errorBlock(message);
}

export function emptyState(title, hint) {
  return emptyBlock(title, hint);
}

function eventRow(event) {
  const task = escapeHtml(event.task ?? event.taskId ?? '—');
  const agent = event.agent ? ` · ${escapeHtml(event.agent)}` : '';
  return listRow({
    tag: 'li',
    extraClass: 'event-row',
    content: `<span class="event-kind">${statusBadge(event.kind ?? 'event', { size: 'xs' })}</span><span class="event-text">${task}${agent}</span><time class="event-time">${formatTime(event.ts)}</time>`,
  });
}

export function renderEventRows(events) {
  return (Array.isArray(events) ? events : []).map(eventRow).join('');
}

export function renderWorkspaceScreen(snapshot) {
  if (!snapshot || !snapshot.workspace) {
    return emptyState('暂无工作区数据', 'daemon 未返回 workspace 快照，请确认 dev server 已启动。');
  }
  const { workspace, team, counts, recentEvents, recentCommands, warnings } = snapshot;
  const byStatus = counts?.byStatus ?? {};
  const statusText = Object.entries(byStatus).map(([status, amount]) => `${status} ${amount}`).join(' · ');
  const warningsText = [];
  if (warnings?.invalidWorkspaceJson) warningsText.push('workspace.json 非法，已回退默认值');
  if (warnings?.corruptJsonLines > 0) warningsText.push(`${warnings.corruptJsonLines} 行 JSONL 损坏已跳过`);
  if (warnings?.missingFiles?.length) warningsText.push(`缺失：${warnings.missingFiles.join('、')}`);
  const events = recentEvents ?? [];
  const commands = recentCommands ?? [];

  return `<div class="screen" data-screen="workspace">
    <div class="workspace-mode-bar" data-testid="files-mode-switch" role="group" aria-label="Workspace 模式">
      ${chip({ label: 'Overview', active: true, attrs: { 'data-goto': '#/workspace', 'data-testid': 'files-mode-overview', 'aria-current': 'page' } })}
      ${chip({ label: 'Files', active: false, attrs: { 'data-goto': '#/workspace/files', 'data-testid': 'files-mode-files' } })}
    </div>
    ${warningsText.length > 0 ? banner({ tone: 'warn', title: '读取告警', message: warningsText.join('；'), testid: 'workspace-warnings' }) : ''}
    <div class="c-stat-grid count-grid">
      ${statTile({ label: '任务', value: counts?.tasks ?? 0, hint: statusText || '任务板' })}
      ${statTile({ label: '事件', value: counts?.events ?? 0, hint: 'metrics events' })}
      ${statTile({ label: '命令', value: counts?.commands ?? 0, hint: `${counts?.commandsPending ?? 0} 条 pending` })}
      ${statTile({ label: '团队', value: team?.developmentTeam?.length ?? 0, hint: 'developmentTeam' })}
    </div>
    <div class="split">
      ${panel({
        title: '工作区',
        body: `${kvList([
          ['id', workspace.id],
          ['name', workspace.name],
          ['root', workspace.root],
          ['status', workspace.status],
          ['schema', workspace.schema],
        ])}
        <div class="quick-links">
          ${button({ label: '查看任务', variant: 'secondary', attrs: { 'data-goto': '#/tasks' } })}
          ${button({ label: '查看团队', variant: 'secondary', attrs: { 'data-goto': '#/team' } })}
          ${button({ label: '打开 Sessions', variant: 'secondary', attrs: { 'data-goto': '#/sessions' } })}
        </div>`,
      })}
      ${panel({
        title: `最近事件（${events.length}）`,
        body: events.length > 0 ? `<ul class="event-list">${renderEventRows(events)}</ul>` : emptyState('暂无事件', '任务板操作会写入 .chorus/metrics/events.jsonl。'),
      })}
    </div>
    ${panel({
      title: `最近命令（${commands.length}）`,
      body: commands.length > 0 ? `<ul class="command-list">${renderCommandRows(commands)}</ul>` : emptyState('暂无命令', 'Command 屏可提交第一条命令（只记录，待 S3 执行）。'),
    })}
  </div>`;
}

function memberCard(member) {
  return card({
    extraClass: 'member-card',
    body: `<div class="member-head"><strong>${escapeHtml(member.name ?? member.id)}</strong>${statusBadge(member.status ?? 'active')}</div>
    <div class="member-meta"><span>${escapeHtml(member.role ?? '—')}</span><span class="muted">domain · ${escapeHtml(member.domain ?? '—')}</span></div>`,
  });
}

export function renderTeamScreen(team) {
  const members = team?.developmentTeam ?? [];
  const taskTeams = team?.taskTeams ?? [];
  return `<div class="screen" data-screen="team">
    <p class="screen-lead">当前开发团队（developmentTeam）；任务团队（taskTeams）在 S3 迁移后出现。</p>
    <div class="member-grid">${members.length > 0 ? members.map(memberCard).join('') : emptyState('暂无团队成员', '.chorus/workspace.json 的 developmentTeam 为空。')}</div>
    ${panel({
      title: `任务团队（${taskTeams.length}）`,
      body: taskTeams.length > 0
        ? `<ul class="task-team-list">${taskTeams
          .map((taskTeam) => listRow({ tag: 'li', content: `<strong>${escapeHtml(taskTeam.name ?? taskTeam.id)}</strong>${statusBadge(taskTeam.status ?? 'active')}` }))
          .join('')}</ul>`
        : emptyState('暂无任务团队', 'S3 迁移后出现：任务团队与任务/记忆卡将由 S3 导入，当前 developmentTeam 仅用于 S2 展示。'),
    })}
  </div>`;
}

function taskRow(task) {
  return listRow({
    extraClass: 'task-row',
    attrs: { 'data-task-id': task.id },
    content: `<code class="task-id">${escapeHtml(task.id)}</code><span class="task-title">${escapeHtml(task.title ?? '（无标题）')}</span>${statusBadge(task.status ?? 'unknown')}<span class="task-owner">${escapeHtml(task.ownerId ?? '—')}</span><span class="task-rev">r${escapeHtml(task.revision ?? 0)}</span>`,
  });
}

export function renderTasksScreen(tasks, filter = 'all') {
  const list = Array.isArray(tasks) ? tasks : [];
  const filters = [['all', '全部'], ['ready', 'ready'], ['in_progress', 'in_progress'], ['completed', 'completed']];
  const filtered = filter === 'all' ? list : list.filter((task) => task.status === filter);
  const filterBar = filters
    .map(([value, label]) => chip({ label, active: value === filter, attrs: { 'data-task-filter': value } }))
    .join('');
  return `<div class="screen" data-screen="tasks">
    ${toolbar({ content: filterBar, meta: `共 ${list.length} 个任务 · 当前 ${filtered.length} 个` })}
    ${splitPane({
      extraClass: 'split-tasks',
      testid: 'task-split',
      start: panel({
        extraClass: 'panel-list',
        testid: 'task-list',
        body: filtered.length > 0 ? `<div class="task-list">${filtered.map(taskRow).join('')}</div>` : emptyState('暂无任务', '任务板为空；B0-1 任务会写入 .chorus/tasks/board.jsonl。'),
      }),
      end: panel({
        tag: 'aside',
        id: 'task-detail',
        extraClass: 'panel-detail',
        testid: 'task-detail',
        body: emptyState('选择任务', '点击左侧任务查看 acceptance / writeScopes / evidence / owner / 时间；本屏只读，不改任务状态。'),
      }),
    })}
  </div>`;
}

export function renderTaskDetail(task) {
  if (!task || !task.id) return emptyState('任务不存在', 'daemon 未返回该任务。');
  const scopes = (task.writeScopes ?? []).map((scope) => `<code class="chip">${escapeHtml(scope)}</code>`).join('');
  const evidence = (task.evidence ?? []).map((item) => `<li><code>${escapeHtml(item)}</code></li>`).join('');
  return `<h2 class="c-panel__title panel-title">${escapeHtml(task.id)} · ${escapeHtml(task.title ?? '（无标题）')}</h2>
    <div class="detail-status">${statusBadge(task.status ?? 'unknown')}${task.ownerId ? `<span class="muted">owner · ${escapeHtml(task.ownerId)}</span>` : ''}</div>
    ${kvList([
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

export function renderTimelineScreen(events) {
  const list = Array.isArray(events) ? events : [];
  return `<div class="screen" data-screen="timeline">
    <p class="screen-lead">metrics 事件流（倒序，最多 50 条）；只读视图，事件来自 .chorus/metrics/events.jsonl。</p>
    ${panel({
      title: `事件（${list.length}）`,
      body: list.length > 0 ? `<ol class="event-list timeline">${renderEventRows(list)}</ol>` : emptyState('暂无时间线事件', '任务板操作与命令提交会写入事件流。'),
    })}
  </div>`;
}
