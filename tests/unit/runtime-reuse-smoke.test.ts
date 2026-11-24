import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createDefaultSliceFactories } from '../../src/daemon/commands/slice-factories.js';

describe('D-189 runtime factory reuse', () => {
  it('does not hand back a closed runtime on the next command', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'runtime-reuse-'));
    try {
      const harnessFactory = async () => ({
        run: async () => ({ finalResponse: 'OK', finishReason: 'stop', sessionId: 'fake', events: [], notifications: [] }),
        close: async () => undefined,
      });
      const factories = createDefaultSliceFactories(root, harnessFactory as never, { DEEPSEEK_API_KEY: 'sk-test-key-123456' });
      const first = factories.roleRuntimeFactory!('lead');
      expect((await first.runLeadTurn('first')).finalResponse).toBe('OK');
      await first.close();
      const second = factories.roleRuntimeFactory!('lead');
      expect(second).not.toBe(first);
      expect((await second.runLeadTurn('second')).finalResponse).toBe('OK');
      await factories.close?.();
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});
