import { describe, expect, it } from 'vitest';
import {
  buildSessions,
  contextItems,
  errorSummary,
  filterCounts,
  filterSessions,
  queueInfo,
  relativeTime,
  resolveSelectedId,
  routeSummary,
  sessionState,
  slowSummary,
  textPreview,
  workerSummary,
} from '../../src/desktop/renderer/sessions-model';

const queue = { depth: 1, running: 'C-0003', queued: ['C-0002'], total: 2 };
const decisions = [{ id: 'D-1', status: 'pending', kind: 'approve', title: '需要拍板', requestedBy: { command: 'C-0003', task: 'T-1' } }];
const commands = [
  { id: 'C-0001', text: '旧任务失败', actor: 'user', status: 'pending', channel: 'runtime', ts: 1000, result: { status: 'failed', attempt: 2, error: { category: 'timeout', message: 'x' } } },
  { id: 'C-0002', text: '排队中的任务', actor: 'user', status: 'pending', channel: 'runtime', ts: 2000 },
  { id: 'C-0003', text: '运行中的任务', actor: 'user', status: 'pending', channel: 'runtime', ts: 3000, result: { status: 'running', startedAt: 3100 } },
  { id: 'C-0004', text: '完成的 delegate', actor: 'user', status: 'pending', channel: 'runtime', ts: 4000, result: { status: 'completed', route: 'delegate', slowReview: true, slowLeaderStatus: 'completed', slowLeaderDissent: true, truncated: true, result: 'answer', durationMs: 12, sessionId: 's1', finishReason: 'completed', resumed: true, attempt: 1 } },
  { id: 'C-0005', text: 'legacy 仅记录', actor: 'user', status: 'pending', channel: 'legacy', ts: 5000 },
];

describe('sessions model', () => {
  it('maps runtime runs to five states with needs-decision priority', () => {
    const sessions = buildSessions(commands, queue, decisions);
    expect(sessions.map((session) => session.id)).toEqual(['C-0004', 'C-0003', 'C-0002', 'C-0001']);
    expect(sessions.find((session) => session.id === 'C-0004')?.state).toBe('done');
    expect(sessions.find((session) => session.id === 'C-0003')?.state).toBe('needs-decision');
    expect(sessions.find((session) => session.id === 'C-0002')?.state).toBe('waiting');
    expect(sessions.find((session) => session.id === 'C-0001')?.state).toBe('failed');
    expect(sessionState(commands[3], queue, [])).toBe('done');
    expect(sessions.find((session) => session.id === 'C-0003')?.decisions).toHaveLength(1);
  });

  it('filters, counts, resolves selection and deep-link fallback', () => {
    const sessions = buildSessions(commands, queue, decisions);
    expect(filterSessions(sessions, 'failed')).toHaveLength(1);
    expect(filterSessions(sessions, 'all')).toHaveLength(4);
    expect(filterCounts(sessions)).toMatchObject({ all: 4, failed: 1, 'needs-decision': 1, waiting: 1, done: 1, active: 0 });
    expect(resolveSelectedId(sessions, 'C-0002')).toBe('C-0002');
    expect(resolveSelectedId(sessions, 'C-9999')).toBe('C-0004');
    expect(resolveSelectedId(sessions, 'C-9999', false)).toBeNull();
    expect(resolveSelectedId([], 'C-0001')).toBeNull();
    expect(queueInfo(queue, 'C-0002')).toMatchObject({ isQueued: true, position: 1, depth: 1 });
    expect(queueInfo(queue, 'C-0003').isRunning).toBe(true);
  });

  it('derives post-hoc summaries without inventing progress', () => {
    const completed = commands[3].result;
    expect(routeSummary(completed)).toMatchObject({ route: 'delegate' });
    expect(slowSummary(completed)).toMatchObject({ status: 'dissent', tone: 'warn' });
    expect(workerSummary(completed)).toMatchObject({ status: 'completed' });
    expect(routeSummary(commands[0].result)).toBeNull();
    expect(slowSummary(commands[0].result)).toBeNull();
    expect(workerSummary(commands[0].result)).toBeNull();
    expect(errorSummary(commands[0].result)).toMatchObject({ category: 'timeout', attempt: 2 });
    expect(slowSummary({ route: 'delegate', slowLeaderStatus: 'failed' })).toMatchObject({ status: 'failed' });
    expect(slowSummary({ route: 'delegate', slowLeaderStatus: 'skipped' })).toMatchObject({ status: 'skipped' });
    expect(textPreview('  a\n b  ', 80)).toBe('a b');
    expect(relativeTime(Date.now() - 120_000)).toBe('2 分钟前');
  });

  it('builds context values and marks unavailable model data', () => {
    const done = buildSessions(commands, queue, decisions).find((session) => session.id === 'C-0004');
    const items = contextItems(done, { queue });
    expect(items.find((item) => item.key === 'route')?.value).toBe('delegate');
    expect(items.find((item) => item.key === 'truncated')?.value).toBe('true');
    expect(items.find((item) => item.key === 'model')?.value).toContain('API 未暴露');
    expect(items.find((item) => item.key === 'queue')?.value).toContain('depth');
  });
});
