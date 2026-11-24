import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { CommandRecord } from '../../src/contracts/daemon-api.js';
import { createDefaultSliceFactories } from '../../src/daemon/commands/slice-factories.js';
import { runSlice } from '../../src/runtime/slice/runtime-slice.js';

const dirs: string[] = [];
const root = (): string => { const dir = mkdtempSync(path.join(os.tmpdir(), 'runtime-migration-')); dirs.push(dir); return dir; };
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }); });

function seedWorkspace(rootDir: string): void {
  const frozen = path.join(rootDir, 'docs', 'migration', 'dsh-transition-2026-11-18');
  mkdirSync(frozen, { recursive: true });
  for (const name of ['roster.json', 'manifest.json']) {
    copyFileSync(path.join(process.cwd(), path.relative(rootDir, frozen), name), path.join(frozen, name));
  }
  mkdirSync(path.join(rootDir, '.chorus', 'runtime'), { recursive: true });
  const config = JSON.parse(readFileSync(path.join(process.cwd(), '.chorus', 'runtime.json'), 'utf8'));
  config.defaults.provider = 'deepseek-official';
  config.defaults.model = 'deepseek-v4-flash';
  writeFileSync(path.join(rootDir, '.chorus', 'runtime.json'), `${JSON.stringify(config, null, 2)}\n`);
}

describe('D28 runtime migration smoke', () => {
  it('routes a command through lead/worker role sessions with fake harness', async () => {
    const rootDir = root();
    seedWorkspace(rootDir);
    let calls = 0;
    const harnessFactory = async () => ({
      run: async () => {
        calls += 1;
        if (calls === 1) {
          return {
            finalResponse: JSON.stringify({ route: 'delegate', task: 'do work', reply: '交给 worker', slowReview: false }),
            finishReason: 'stop', sessionId: 'lead', events: [], notifications: [],
          };
        }
        return { finalResponse: 'RESULT-OK', finishReason: 'stop', sessionId: 'worker', events: [], notifications: [] };
      },
      close: async () => undefined,
    });
    const factories = createDefaultSliceFactories(rootDir, harnessFactory, { DEEPSEEK_API_KEY: 'sk-test-key-123456' });
    const command: CommandRecord = { id: 'C-SMOKE-1', text: 'do work', actor: 'user', status: 'pending', ts: 1, channel: 'runtime' };
    const result = await runSlice(command, { repoRoot: rootDir, ...factories });
    expect(result.route).toBe('delegate');
    expect(result.finalResponse).toContain('RESULT-OK');
    expect(calls).toBe(2);
    await factories.close?.();
  });
});
