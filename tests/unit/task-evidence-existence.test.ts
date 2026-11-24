import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TaskStore } from '../../src/tasks/task-store.js';

describe('D-168 task evidence existence', () => {
  it('rejects completion evidence that does not exist on disk', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'task-evidence-'));
    try {
      const store = new TaskStore({ rootDir: root });
      store.create({ title: 'missing evidence' });
      store.claim('T-0001', 'agent-a');
      const result = store.complete('T-0001', 'agent-a', ['tests/unit/does-not-exist.md']);
      expect(result.ok).toBe(false);
      expect(result.reason).toContain('missing-evidence-file');
      expect(store.get('T-0001')?.status).toBe('in_progress');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
