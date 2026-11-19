import { describe, expect, it } from 'vitest';
import { renderSessionsScreen } from '../../src/desktop/renderer/sessions-view';
import { buildSessions, filterCounts, filterSessions, selectSession } from '../../src/desktop/renderer/sessions-model';

const queue = { depth: 1, running: 'C-0003', queued: ['C-0002'], total: 2 };
const decisions = [
  { id: 'D-1', status: 'pending', kind: 'approve', title: '需要拍板', summary: '说明', blocking: true, requestedBy: { command: 'C-0003', task: 'T-1' } },
  { id: 'D-2', status: 'pending', kind: 'choose', title: '完成后的待决', summary: '说明 2', blocking: false, requestedBy: { command: 'C-0004' } },
];
const commands = [
  { id: 'C-0001', text: '失败任务', actor: 'user', status: 'pending', channel: 'runtime', ts: 1000, result: { status: 'failed', attempt: 2, error: { category: 'timeout', message: '超时' } } },
  { id: 'C-0002', text: '排队任务', actor: 'user', status: 'pending', channel: 'runtime', ts: 2000 },
  { id: 'C-0003', text: '运行任务', actor: 'user', status: 'pending', channel: 'runtime', ts: 3000, result: { status: 'running' } },
  { id: 'C-0004', text: '完成 delegate', actor: 'user', status: 'pending', channel: 'runtime', ts: 4000, result: { status: 'completed', route: 'delegate', slowReview: true, slowLeaderStatus: 'completed', slowLeaderDissent: true, truncated: true, result: '最终回答', durationMs: 12, sessionId: 's1', finishReason: 'completed', resumed: true, attempt: 1 } },
];
const sessions = buildSessions(commands, queue, decisions);
const base = { sessions, filteredSessions: filterSessions(sessions, 'all'), selected: selectSession(sessions, 'C-0004'), selectedId: 'C-0004', filter: 'all', counts: filterCounts(sessions), queue, advancedCommands: commands };

describe('sessions view', () => {
  it('renders list/filter/main/context/composer/Advanced structure', () => {
    const html = renderSessionsScreen(base);
    expect(html).toContain('data-screen="sessions"');
    expect(html).toContain('data-testid="sessions-screen"');
    expect(html).toContain('role="listbox"');
    expect(html).toContain('data-testid="sessions-list-item"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('data-testid="sessions-filter-needs-decision"');
    expect(html).toContain('data-testid="session-queue"');
    expect(html).toContain('data-testid="session-main"');
    expect(html).toContain('data-testid="session-title"');
    expect(html).toContain('data-testid="session-user"');
    expect(html).toContain('data-testid="session-status-card"');
    expect(html).toContain('data-testid="session-phase-route"');
    expect(html).toContain('data-testid="session-phase-slow"');
    expect(html).toContain('data-testid="session-phase-worker"');
    expect(html).toContain('data-testid="session-truncated"');
    expect(html).toContain('data-testid="session-answer"');
    expect(html).toContain('data-testid="session-context"');
    expect(html).toContain('data-testid="session-context-toggle"');
    expect(html).toContain('data-testid="session-composer"');
    expect(html).toContain('data-testid="session-input"');
    expect(html).toContain('maxlength="4000"');
    expect(html).toContain('data-testid="session-send"');
    expect(html).toContain('data-testid="sessions-advanced"');
    expect(html).toContain('data-testid="session-advanced-toggle"');
    expect(html).toContain('data-testid="command-note"');
    expect(html).toContain('data-testid="command-input"');
    expect(html).toContain('data-testid="command-list"');
    expect(html).toContain('data-testid="runtime-queue"');
    expect(html).toContain('data-resizer="sessions-list"');
    expect(html).toContain('data-resizer="sessions-context"');
    expect(html).toContain('aria-live="polite"');
  });

  it('shows answered/slow/worker/decision facts but never fake live phases or inline approval', () => {
    const html = renderSessionsScreen(base);
    expect(html).toContain('最终回答');
    expect(html).toContain('慢 leader 有异议');
    expect(html).toContain('非审批');
    expect(html).toContain('完成后摘要');
    expect(html).toContain('data-testid="session-decision-link"');
    expect(html).toContain('href="#/decisions/D-2"');
    expect(html).not.toContain('data-decision-action');
    expect(html).not.toContain('data-decision-select');
    expect(html).not.toMatch(/streaming|模拟进度|阶段完成/);
    expect(html).not.toContain('data-progress');
  });

  it('shows waiting/active state without post-hoc cards and supports empty/error/collapsed states', () => {
    const waiting = { ...base, selected: selectSession(sessions, 'C-0002'), selectedId: 'C-0002' };
    const html = renderSessionsScreen(waiting);
    expect(html).toContain('结果完成后显示阶段摘要');
    expect(html).not.toContain('data-testid="session-phase-route"');
    expect(html).not.toContain('data-testid="session-answer"');
    const withDecision = renderSessionsScreen({ ...base, selected: selectSession(sessions, 'C-0003'), selectedId: 'C-0003' });
    expect(withDecision).toContain('data-testid="session-decision-link"');
    expect(withDecision).toContain('href="#/decisions/D-1"');
    const empty = renderSessionsScreen({ sessions: [], filteredSessions: [], selected: null, counts: { all: 0 }, contextCollapsed: true, listError: null });
    expect(empty).toContain('data-testid="sessions-empty"');
    expect(empty).toContain('is-context-collapsed');
    const error = renderSessionsScreen({ ...base, selected: null, listError: '加载失败' });
    expect(error).toContain('data-testid="sessions-error"');
    if (error.includes('失败任务')) expect(error).not.toContain('data-testid="session-error"');
  });

  it('renders failed error card and retry hook', () => {
    const failed = { ...base, selected: selectSession(sessions, 'C-0001'), selectedId: 'C-0001' };
    const html = renderSessionsScreen(failed);
    expect(html).toContain('data-testid="session-error"');
    expect(html).toContain('data-action="session-retry"');
    expect(html).toContain('timeout');
    expect(html).toContain('role="alert"');
  });
});
