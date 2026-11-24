import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { validateDecisionInput } from '../../src/contracts/decision/validation.js';
import { DecisionStore } from '../../src/daemon/decisions/decision-store.js';
import { applyDecisionExecutionSignal } from '../../src/daemon/decisions/execution-signal-service.js';
import { applyTaskCompletionSignals } from '../../src/daemon/decisions/task-completion-signal.js';
import type { StoredTask } from '../../src/tasks/task-store.js';

const dirs: string[] = [];
const root = (): string => { const dir = mkdtempSync(path.join(os.tmpdir(), 'execution-signals-')); dirs.push(dir); return dir; };
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }); });
const NOW = 1_700_000_000_000;

function resolvedDecision(rootDir: string) {
  const store = new DecisionStore({ rootDir, now: () => NOW });
  const validated = validateDecisionInput({
    idempotencyKey: 'execution-signals:k1', title: '落地信号测试', summary: '原摘要', kind: 'choose',
    blocking: false, options: [{ id: 'A', label: '甲' }],
  }, 0);
  if (!validated.ok) throw new Error(validated.detail);
  const created = store.create(validated.value).decision;
  const decision = store.resolve(created.id, { action: 'choose', optionId: 'A' }).decision!;
  return { store, decision };
}

const signal = (decisionId: string, extra: Record<string, unknown> = {}) => ({
  signalId: `task.completed:T-1:1:${decisionId}`,
  kind: 'task.completed',
  ref: 'T-1',
  decisionRefs: [decisionId],
  ...extra,
});

describe('D-144 explicit execution signals', () => {
  it('explicit decisionRef advances resolved decision to landed and is idempotent', () => {
    const rootDir = root();
    const { decision } = resolvedDecision(rootDir);
    const first = applyDecisionExecutionSignal(rootDir, decision.id, signal(decision.id), NOW + 1);
    expect(first).toMatchObject({ ok: true, changed: true, duplicate: false });
    expect(first.decision?.status).toBe('resolved');
    expect(first.decision?.executionState).toBe('landed');

    const duplicate = applyDecisionExecutionSignal(rootDir, decision.id, signal(decision.id), NOW + 2);
    expect(duplicate).toMatchObject({ ok: true, changed: false, duplicate: true });
  });

  it('missing decisionRefs and cross-workspace refs are rejected without writes', () => {
    const rootDir = root();
    const { decision } = resolvedDecision(rootDir);
    const missing = applyDecisionExecutionSignal(rootDir, decision.id, { signalId: 's1', kind: 'task.completed', ref: 'T-1', decisionRefs: [] }, NOW + 1);
    expect(missing).toMatchObject({ ok: false, code: 'invalid-signal' });
    const cross = applyDecisionExecutionSignal(rootDir, decision.id, signal(decision.id, { workspaceId: 'elsewhere' }), NOW + 2);
    expect(cross).toMatchObject({ ok: false, code: 'cross-workspace' });
  });

  it('task completion signal maps explicit task decisionRefs to execution signals', () => {
    const rootDir = root();
    const { decision } = resolvedDecision(rootDir);
    const task = {
      id: 'T-1', title: '任务', acceptance: '', status: 'completed', writeScopes: [], evidence: [],
      attempts: 0, createdAt: NOW, readyAt: NOW, completedAt: NOW, revision: 1, ownerId: 'dev-implementer',
      decisionRefs: [decision.id],
    } as StoredTask;
    const report = applyTaskCompletionSignals(rootDir, task, NOW + 3);
    expect(report.decisionRefs).toEqual([decision.id]);
    expect(report.signals).toHaveLength(1);
    expect(report.signals[0]).toMatchObject({ ok: true, decisionId: decision.id });
  });
});
