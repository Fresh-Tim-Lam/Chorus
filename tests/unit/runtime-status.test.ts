import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { deriveRuntimeStatuses, readCommandProcess } from '../../src/runtime/session/runtime-status.js';

const event = (commandId: string, phase: string, name: string, ts: string) => JSON.stringify({ schema: 'chorus/runtime-slice-events/v1', ts, event: name, commandId, phase });

describe('D-195 runtime status derivation', () => {
  it('derives per-role status from slice events and keeps unknown roles honest', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'runtime-status-'));
    try {
      mkdirSync(path.join(root, '.chorus', 'runtime'), { recursive: true });
      writeFileSync(path.join(root, '.chorus', 'runtime', 'slice-events.jsonl'), [
        event('C-1', 'fast-leader', 'fast-leader.completed', '2026-11-24T00:00:01.000Z'),
        event('C-2', 'worker', 'worker.started', '2026-11-24T00:00:02.000Z'),
      ].join('\n') + '\n');
      const statuses = deriveRuntimeStatuses(root, { running: 'C-2', queued: [] });
      const byRole = new Map(statuses.map((item) => [item.roleId, item]));
      expect(byRole.get('lead')).toMatchObject({ status: 'completed', commandId: 'C-1' });
      expect(byRole.get('dev-implementer')).toMatchObject({ status: 'running', commandId: 'C-2' });
      expect(byRole.get('dev-reviewer')?.status).toBe('unknown');
      const process = readCommandProcess(root, 'C-2');
      expect(process.events).toHaveLength(1);
      expect(process.events[0]?.event).toBe('worker.started');
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});
