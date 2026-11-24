import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TaskStore } from '../../src/tasks/task-store.js';

const EVIDENCE = 'src/tasks/task-store.ts';

describe('D-170 task board lock boundary', () => {
  it('does not let two stale TaskStore instances both claim or complete the same task', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'task-board-lock-'));
    try {
      const seed = new TaskStore({ rootDir: root, now: () => 1 });
      seed.create({ id: 'T-LOCK-1', title: '锁定边界' });
      const a = new TaskStore({ rootDir: root, now: () => 2 });
      const b = new TaskStore({ rootDir: root, now: () => 2 });
      expect(a.get('T-LOCK-1')?.status).toBe('ready');
      expect(b.get('T-LOCK-1')?.status).toBe('ready');

      const firstClaim = a.claim('T-LOCK-1', 'agent-a');
      const secondClaim = b.claim('T-LOCK-1', 'agent-b');
      expect(firstClaim.ok).toBe(true);
      expect(secondClaim.ok).toBe(false);
      expect(secondClaim.reason).toContain('already-owned');

      const loserComplete = b.complete('T-LOCK-1', 'agent-b', [EVIDENCE]);
      expect(loserComplete.ok).toBe(false);
      expect(loserComplete.reason).toContain('not-owner');
      const winnerComplete = a.complete('T-LOCK-1', 'agent-a', [EVIDENCE]);
      expect(winnerComplete.ok).toBe(true);
      expect(winnerComplete.task?.status).toBe('completed');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
