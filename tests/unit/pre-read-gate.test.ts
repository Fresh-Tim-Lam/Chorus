import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { PREREAD_CONFIG_SCHEMA, type PrereadRoleConfig } from '../../src/contracts/pre-read/gate.js';
import { appendPrereadEvidence, evaluatePreread } from '../../src/daemon/pre-read/gate-runtime.js';
import { buildWorkerPrompt } from '../../src/runtime/slice/worker-prompt.js';
import { taskGateHook } from '../../src/daemon/pre-read/gate-runtime.js';
import { TaskStore } from '../../src/tasks/task-store.js';

const dirs: string[] = [];
const root = (): string => { const dir = mkdtempSync(path.join(os.tmpdir(), 'pre-read-gate-')); dirs.push(dir); return dir; };
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }); });

function roleConfig(overrides: Partial<PrereadRoleConfig> = {}): PrereadRoleConfig {
  return {
    schema: PREREAD_CONFIG_SCHEMA, role: 'worker', revision: 1, enabled: true,
    source: 'human', actor: 'lead', locked: true,
    sources: [{ id: 'rules', type: 'doc', ref: 'docs/rules.md' }],
    limits: { max_bytes_per_source: 1024, max_total_bytes: 2048 },
    over_limit_policy: 'truncate', updated_at: 1, ...overrides,
  };
}
function writeConfig(rootDir: string, config: unknown): void {
  const file = path.join(rootDir, '.chorus', 'pre-read', 'config.json');
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ schema: PREREAD_CONFIG_SCHEMA, revision: 1, agents: { worker: config } }), 'utf8');
}
function writeSource(rootDir: string, text: string): void {
  const file = path.join(rootDir, 'docs', 'rules.md');
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text, 'utf8');
}

describe('Pre-Read Gate A1–A5', () => {
  it('missing config is explicitly not required', () => {
    const result = evaluatePreread({ rootDir: root(), role: 'worker', task: 'T-1' });
    expect(result).toMatchObject({ decision: 'not_required', configured: false, package: null });
  });

  it('invalid config fails closed', () => {
    const rootDir = root();
    writeConfig(rootDir, { schema: 'bad', role: 'worker' });
    expect(evaluatePreread({ rootDir, role: 'worker', task: 'T-1' })).toMatchObject({ decision: 'blocked', reason: 'invalid_config' });
  });

  it('resolves a doc source with hash/bytes metadata and no body in evidence', () => {
    const rootDir = root();
    writeConfig(rootDir, roleConfig());
    writeSource(rootDir, '必读规则：先读后答。');
    const result = evaluatePreread({ rootDir, role: 'worker', task: 'T-1' });
    expect(result.decision).toBe('passed');
    expect(result.configured).toBe(true);
    expect(result.package?.text).toContain('必读规则：先读后答。');
    const meta = result.package?.summary.sources[0];
    expect(meta?.hash).toMatch(/^[a-f0-9]{64}$/);
    expect(meta?.bytes).toBeGreaterThan(0);
    appendPrereadEvidence(rootDir, result);
    const line = readFileSync(path.join(rootDir, '.chorus', 'pre-read', 'evidence.jsonl'), 'utf8');
    expect(line).toContain('injected_bytes');
    expect(line).not.toContain('必读规则');
  });

  it('fail_closed rejects oversized source; truncate marks explicit truncation', () => {
    const rootDir = root();
    writeConfig(rootDir, roleConfig({ over_limit_policy: 'fail_closed' }));
    writeSource(rootDir, 'x'.repeat(1500));
    expect(evaluatePreread({ rootDir, role: 'worker', task: 'T-1' })).toMatchObject({ decision: 'blocked', reason: 'over_limit_source' });

    writeConfig(rootDir, roleConfig());
    const truncated = evaluatePreread({ rootDir, role: 'worker', task: 'T-1' });
    expect(truncated.decision).toBe('passed_truncated');
    expect(truncated.package?.summary.truncated).toBe(true);
  });

  it('intent source is not silently resolved', () => {
    const rootDir = root();
    writeConfig(rootDir, roleConfig({ sources: [{ id: 'intent-1', type: 'intent', ref: 'intent:x' }] }));
    expect(evaluatePreread({ rootDir, role: 'worker', task: 'T-1' })).toMatchObject({ decision: 'blocked', reason: 'invalid_source_ref' });
  });

  it('injects pre-read package into worker prompt without altering base constraints', () => {
    const prompt = buildWorkerPrompt('做任务', undefined, { text: '必读内容', summary: { sources: 1, bytes: 7, injected_bytes: 7, truncated: false, configRevision: 1 } });
    expect(prompt).toContain('[强制必读');
    expect(prompt).toContain('必读内容');
    expect(prompt).toContain('只读单轮');
  });

  it('A6 blocks claim/complete when the configured source is unreadable', () => {
    const rootDir = root();
    writeConfig(rootDir, roleConfig());
    const store = new TaskStore({ rootDir, now: () => 1, gateHook: taskGateHook(rootDir, 'worker'), evidenceRootDir: rootDir });
    const task = store.create({ id: 'T-GATE-1', title: '任务' });
    const claimed = store.claim(task.id, 'worker');
    expect(claimed.ok).toBe(false);
    expect(claimed.reason).toContain('pre-read:unreadable_source');
    writeSource(rootDir, '必读规则');
    const claimedAfter = store.claim(task.id, 'worker');
    expect(claimedAfter.ok).toBe(true);
    const completed = store.complete(task.id, 'worker', ['docs/rules.md']);
    expect(completed.ok).toBe(true);
    const evidence = readFileSync(path.join(rootDir, '.chorus', 'pre-read', 'evidence.jsonl'), 'utf8');
    expect(evidence).toContain('injected_bytes');
  });
});
