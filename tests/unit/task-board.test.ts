import { describe, expect, it } from 'vitest';
import { EventLog } from '../../src/metrics/event-log';
import { TaskBoard } from '../../src/tasks/task-board';

describe('TaskBoard', () => {
  it('enforces CAS claim, ownership and evidence on complete', () => {
    const events = new EventLog();
    let now = 0;
    const board = new TaskBoard(events, () => now);
    board.add({ id: 'T-1', class: 'doc', title: 'demo', evidence: ['a.md'], writeScopes: ['x'] });
    board.markReady('T-1');

    expect(board.claim('T-1', 'agent-1').ok).toBe(true);
    expect(board.claim('T-1', 'agent-2').ok).toBe(false);
    expect(board.complete('T-1', 'agent-2', ['a.md']).ok).toBe(false);
    expect(board.complete('T-1', 'agent-1', []).ok).toBe(false);

    now = 10;
    expect(board.complete('T-1', 'agent-1', ['a.md']).ok).toBe(true);
    expect(board.get('T-1').status).toBe('completed');
    expect(events.list('claim')).toHaveLength(1);
    expect(events.list('complete_rejected')).toHaveLength(1);
  });

  it('reopens a missing-evidence completion back to ready', () => {
    const events = new EventLog();
    let now = 0;
    const board = new TaskBoard(events, () => now);
    board.add({ id: 'T-2', class: 'doc', title: 'demo', evidence: ['b.md'] });
    board.markReady('T-2');
    expect(board.claim('T-2', 'agent-1').ok).toBe(true);
    expect(board.complete('T-2', 'agent-1', []).ok).toBe(false);
    board.reopen('T-2', 'agent-1', 'missing-evidence');
    expect(board.get('T-2').status).toBe('ready');
    expect(board.claim('T-2', 'agent-2').ok).toBe(true);
  });
});
