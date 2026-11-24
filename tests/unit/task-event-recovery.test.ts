import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TaskStore } from '../../src/tasks/task-store.js';

describe('D-169 board/events recovery', () => {
  it('appends a recovered completion event when board has completed but events are missing', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'task-event-recovery-'));
    try {
      mkdirSync(path.join(root, '.chorus', 'tasks'), { recursive: true });
      const task = {
        id: 'T-REC-1', title: 'recovered', writeScopes: [], evidence: ['src/tasks/task-store.ts'],
        status: 'completed', revision: 1, attempts: 1, createdAt: 1, completedAt: 5,
        ownerId: 'agent-a',
      };
      writeFileSync(path.join(root, '.chorus', 'tasks', 'board.jsonl'), `${JSON.stringify({ schema: 'chorus/task-record/v1', seq: 1, ts: 5, type: 'completed', task })}\n`);
      new TaskStore({ rootDir: root });
      const events = readFileSync(path.join(root, '.chorus', 'metrics', 'events.jsonl'), 'utf8');
      expect(events).toContain('task.completed');
      expect(events).toContain('"recovered":true');
      new TaskStore({ rootDir: root });
      const again = readFileSync(path.join(root, '.chorus', 'metrics', 'events.jsonl'), 'utf8').trim().split(/\r?\n/);
      expect(again).toHaveLength(1);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
