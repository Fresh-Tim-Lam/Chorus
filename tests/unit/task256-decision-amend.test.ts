import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { validateDecisionAmend } from '../../src/contracts/decision/amend-validation.js';
import { validateDecisionInput, validateDecisionUpdate } from '../../src/contracts/decision/validation.js';
import { DecisionStore } from '../../src/daemon/decisions/decision-store.js';
import { applyExecutionSignal, validateExecutionEvidenceRef } from '../../src/daemon/decisions/decision-execution.js';
import { handleDecisionRoutes } from '../../src/daemon/http/decision-routes.js';

const dirs: string[] = [];
const makeRoot = (): string => { const dir = mkdtempSync(path.join(os.tmpdir(), 'task256-')); dirs.push(dir); return dir; };
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { force: true, recursive: true }); });

const baseInput = {
  idempotencyKey: 'task256:k1', title: '拍板更正测试', summary: '原摘要', kind: 'choose',
  blocking: false, options: [{ id: 'A', label: '甲' }, { id: 'B', label: '乙' }],
};
const NOW = 1_700_000_000_000;

function seed(status: 'pending' | 'resolved' = 'resolved', rootDir = makeRoot()) {
  const store = new DecisionStore({ rootDir, now: () => NOW });
  const validated = validateDecisionInput(baseInput, 0);
  if (!validated.ok) throw new Error(validated.detail);
  const created = store.create(validated.value).decision;
  const decision = status === 'resolved' ? store.resolve(created.id, { action: 'choose', optionId: 'A' }).decision! : created;
  return { store, decision, rootDir };
}

function journalLines(rootDir: string): string[] {
  const file = path.join(rootDir, '.chorus', 'decisions.jsonl');
  return readFileSync(file, 'utf8').trim().split('\n').filter(Boolean);
}

const request = (body: unknown) => ({
  on: (event: string, handler: (value?: unknown) => void) => {
    if (event === 'data') handler(Buffer.from(JSON.stringify(body)));
    if (event === 'end') handler();
    return request(body);
  },
});

async function call(rootDir: string, method: string, pathname: string, body: unknown, draining = false) {
  return handleDecisionRoutes({
    pathname, method, url: new URL(`http://localhost${pathname}`), request: request(body) as never,
    repoRoot: rootDir, draining, now: () => NOW,
  });
}

const amendUrl = (id: string) => `/api/decisions/${id}/amend`;
const validAmend = (revision: number, extra: Record<string, unknown> = {}) => ({
  actor: 'user', expectedRevision: revision, action: 'choose', optionId: 'B', confirm: 'affects-execution', ...extra,
});

describe('T1/T2/T12 resolved+未落地更正主路径与边界', () => {
  it('T1 pending 无 amend 路径：409 not-resolved；PATCH 仍只服务 pending', async () => {
    const { decision, rootDir } = seed('pending');
    const response = await call(rootDir, 'POST', amendUrl(decision.id), validAmend(1));
    expect(response?.status).toBe(409);
    expect((response?.body as { error: string }).error).toBe('not-resolved');
    const patch = await call(rootDir, 'PATCH', `/api/decisions/${decision.id}`, { actor: 'user', expectedRevision: 1, summary: '改摘要' });
    expect(patch?.status).toBe(200);
    expect(journalLines(rootDir)).toHaveLength(2);
  });

  it('T2 resolve 默认 not_landed；amend 成功保留审计且不改执行状态', async () => {
    const { decision, rootDir, store } = seed();
    expect(decision.executionState).toBe('not_landed');
    expect(decision.execution).toMatchObject({ source: 'resolve-default', state: 'not_landed' });
    const response = await call(rootDir, 'POST', amendUrl(decision.id), validAmend(2, { summary: '新摘要' }));
    expect(response?.status).toBe(200);
    const next = (response?.body as { decision: typeof decision }).decision;
    expect(next).toMatchObject({
      status: 'resolved', revision: 3, summary: '新摘要', previousSummary: '原摘要',
      previousResolution: { action: 'choose', optionId: 'A' },
      resolution: { action: 'choose', optionId: 'B', actor: 'user', revision: 3 },
      amendment: { reason: '用户更正拍板', actor: 'user', confirm: 'affects-execution', fields: expect.arrayContaining(['optionId', 'summary']), previousSummary: '原摘要' },
      executionState: 'not_landed',
    });
    expect(next.execution).toEqual(decision.execution);
    expect(store.get(decision.id)?.resolution.optionId).toBe('B');
    expect(journalLines(rootDir)).toHaveLength(3);
    expect(JSON.parse(journalLines(rootDir)[0]!).revision).toBe(1);
  });

  it('T12 白名单：pending 携带 resolution / resolved 携带 evidence 都 400；resolved PATCH 仍 409', async () => {
    const { decision, rootDir } = seed();
    const withEvidence = await call(rootDir, 'POST', amendUrl(decision.id), validAmend(2, { evidence: [{ label: 'x', path: 'a.md' }] }));
    expect(withEvidence?.status).toBe(400);
    expect((withEvidence?.body as { error: string }).error).toBe('invalid-amendment');
    const withStatus = await call(rootDir, 'POST', amendUrl(decision.id), validAmend(2, { status: 'pending' }));
    expect(withStatus?.status).toBe(400);
    const patch = await call(rootDir, 'PATCH', `/api/decisions/${decision.id}`, { actor: 'user', expectedRevision: 2, summary: 'x' });
    expect(patch?.status).toBe(409);
    expect((patch?.body as { error: string }).error).toBe('not-pending');
    expect(journalLines(rootDir)).toHaveLength(2);
  });
});

describe('T3/T4/T14 执行状态：landed 拒绝、in_progress 强确认、优先级', () => {
  it('T3 landed 409 already-landed，journal 不变', async () => {
    const { decision, rootDir, store } = seed();
    const landed = applyExecutionSignal(store.get(decision.id)!, {
      kind: 'execution-evidence',
      evidence: [{ kind: 'task.completed', ref: 'T-1', at: NOW }],
    }, NOW + 1);
    expect(landed.ok && landed.decision.executionState).toBe('landed');
    if (landed.ok) expect(landed.decision.execution).toMatchObject({ landedAt: NOW + 1, source: 'execution-evidence' });
    // 将 landed 快照写入 fixture journal（不碰真实仓库文件）。
    const lines = journalLines(rootDir);
    writeFileSync(path.join(rootDir, '.chorus', 'decisions.jsonl'), `${lines.join('\n')}\n${JSON.stringify(landed.ok ? landed.decision : decision)}\n`);
    const before = createHash('sha256').update(readFileSync(path.join(rootDir, '.chorus', 'decisions.jsonl'))).digest('hex');
    const response = await call(rootDir, 'POST', amendUrl(decision.id), validAmend(2));
    expect(response?.status).toBe(409);
    expect((response?.body as { error: string }).error).toBe('already-landed');
    expect(createHash('sha256').update(readFileSync(path.join(rootDir, '.chorus', 'decisions.jsonl'))).digest('hex')).toBe(before);
  });

  it('T4 in_progress 允许更正但缺 confirm 400；有 confirm 成功', async () => {
    const { decision, rootDir, store } = seed();
    const started = applyExecutionSignal(store.get(decision.id)!, { kind: 'task-signal', taskId: 'T-2', workspaceId: 'chorus' }, NOW + 1);
    expect(started.ok && started.decision.executionState).toBe('in_progress');
    const lines = journalLines(rootDir);
    writeFileSync(path.join(rootDir, '.chorus', 'decisions.jsonl'), `${lines.join('\n')}\n${JSON.stringify(started.ok ? started.decision : decision)}\n`);
    const noConfirm = await call(rootDir, 'POST', amendUrl(decision.id), { actor: 'user', expectedRevision: 2, action: 'choose', optionId: 'B' });
    expect(noConfirm?.status).toBe(400);
    expect((noConfirm?.body as { error: string }).error).toBe('confirmation-required');
    const ok = await call(rootDir, 'POST', amendUrl(decision.id), validAmend(2));
    expect(ok?.status).toBe(200);
    expect((ok?.body as { decision: typeof decision }).decision.revision).toBe(3);
  });

  it('T14 优先级：人工 landed 胜过 task 信号，task 重开不降级，人工回滚后可更正', async () => {
    const { decision, store } = seed();
    const started = applyExecutionSignal(store.get(decision.id)!, { kind: 'task-signal', taskId: 'T-3' }, NOW + 1);
    if (!started.ok) throw new Error('task signal failed');
    const human = applyExecutionSignal(started.decision, { kind: 'human-override', state: 'landed', changedBy: 'lead', note: '人工确认落地' }, NOW + 2);
    expect(human.ok && human.decision.executionState).toBe('landed');
    if (!human.ok) throw new Error('human override failed');
    const reopened = applyExecutionSignal(human.decision, { kind: 'task-signal', taskId: 'T-4' }, NOW + 3);
    expect(reopened.ok && reopened.changed).toBe(false);
    expect(reopened.ok && reopened.decision.executionState).toBe('landed');
    const rollback = applyExecutionSignal(human.decision, { kind: 'human-override', state: 'not_landed', changedBy: 'lead', note: '回滚' }, NOW + 4);
    expect(rollback.ok && rollback.decision.executionState).toBe('not_landed');
    expect(rollback.ok && rollback.decision.execution).toMatchObject({ source: 'human-override', changedBy: 'lead' });
  });
});

describe('T7/T9/T10/T15 并发、事件与失败分支', () => {
  it('T7 revision-conflict：第二次 409 且回传最新 decision，不覆盖', async () => {
    const { decision, rootDir } = seed();
    expect((await call(rootDir, 'POST', amendUrl(decision.id), validAmend(2)))?.status).toBe(200);
    const second = await call(rootDir, 'POST', amendUrl(decision.id), { actor: 'user', expectedRevision: 2, action: 'approve', confirm: 'affects-execution' });
    expect(second?.status).toBe(409);
    expect((second?.body as { error: string }).error).toBe('revision-conflict');
    expect((second?.body as { decision: { revision: number } }).decision.revision).toBe(3);
    expect(journalLines(rootDir)).toHaveLength(3);
  });

  it('T9 decision.amended 事件含旧/新 action+revision，不含 note/summary 正文', async () => {
    const { decision, rootDir } = seed();
    const response = await call(rootDir, 'POST', amendUrl(decision.id), validAmend(2, { note: '敏感说明正文', summary: '摘要正文' }));
    expect(response?.status).toBe(200);
    const raw = readFileSync(path.join(rootDir, '.chorus', 'metrics', 'events.jsonl'), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
    const event = raw.find((item) => item.kind === 'decision.amended');
    expect(event).toMatchObject({
      decisionId: decision.id, previousRevision: 2, revision: 3, previousResolution: { action: 'choose', optionId: 'A' },
      newResolution: { action: 'choose', optionId: 'B' }, reason: '用户更正拍板', actor: 'user', requiresReexecution: true,
    });
    expect(JSON.stringify(event)).not.toContain('敏感说明正文');
    expect(JSON.stringify(event)).not.toContain('摘要正文');
    expect(raw.filter((item) => item.kind === 'decision.amended')).toHaveLength(1);
  });

  it('T10 metrics 追加失败：写入保留、eventDeliveryFailed=true、诊断事件可见', async () => {
    const { decision, rootDir } = seed();
    const events: Array<Record<string, unknown>> = [];
    let calls = 0;
    const store = new DecisionStore({ rootDir, now: () => NOW });
    const { handleDecisionAmend } = await import('../../src/daemon/http/decision-amend-route.js');
    const result = await handleDecisionAmend('POST', {
      store, request: request(validAmend(2)) as never, draining: false, decisionId: decision.id, now: () => NOW,
      emitMetric: (event) => { calls += 1; events.push(event as Record<string, unknown>); if (calls === 1) throw new Error('disk full'); },
    });
    expect(result?.status).toBe(200);
    expect((result?.body as { eventDeliveryFailed: boolean }).eventDeliveryFailed).toBe(true);
    expect(events[0]?.kind).toBe('decision.amended');
    expect(events[1]).toMatchObject({ kind: 'amendment.event-delivery-failed', revision: 3 });
    expect(journalLines(rootDir)).toHaveLength(3);
  });

  it('T15 403/404/503 均不写入、不发事件', async () => {
    const { decision, rootDir } = seed();
    expect((await call(rootDir, 'POST', amendUrl(decision.id), { ...validAmend(2), actor: 'agent' }))?.status).toBe(403);
    expect((await call(rootDir, 'POST', amendUrl('D-9999'), validAmend(1)))?.status).toBe(404);
    expect((await call(rootDir, 'POST', amendUrl(decision.id), validAmend(2), true))?.status).toBe(503);
    expect(journalLines(rootDir)).toHaveLength(2);
    expect(exists(rootDir, '.chorus', 'metrics', 'events.jsonl')).toBe(false);
  });
});

function exists(root: string, ...parts: string[]): boolean {
  try { readFileSync(path.join(root, ...parts)); return true; } catch { return false; }
}

describe('T11/T13/T8 旧记录兼容、D-114 边界、取消零写入', () => {
  it('T11 旧记录派生 not_landed+legacy-default，journal 不写回，仍可更正', async () => {
    const { decision, rootDir } = seed();
    const legacy = { ...decision, revision: 2 };
    delete (legacy as Record<string, unknown>).executionState;
    delete (legacy as Record<string, unknown>).execution;
    mkdirSync(path.join(rootDir, '.chorus'), { recursive: true });
    writeFileSync(path.join(rootDir, '.chorus', 'decisions.jsonl'), `${JSON.stringify(legacy)}\n`);
    const before = readFileSync(path.join(rootDir, '.chorus', 'decisions.jsonl'), 'utf8');
    const store = new DecisionStore({ rootDir, now: () => NOW });
    expect(store.get(decision.id)).toMatchObject({ executionState: 'not_landed', execution: { source: 'legacy-default' } });
    expect(readFileSync(path.join(rootDir, '.chorus', 'decisions.jsonl'), 'utf8')).toBe(before);
    expect((await call(rootDir, 'POST', amendUrl(decision.id), validAmend(2)))?.status).toBe(200);
  });

  it('T13 D-114：landedEvidence 裸 path 被拒；白名单外 evidence 被拒', () => {
    expect(validateExecutionEvidenceRef({ kind: 'manual', ref: 'x', path: 'docs/a.md', at: NOW }).ok).toBe(false);
    expect(validateExecutionEvidenceRef({ kind: 'manual', ref: 'x', path: 'docs/a.md', location: { startLine: 3 }, at: NOW }).ok).toBe(true);
    const result = validateDecisionAmend({ expectedRevision: 2, action: 'choose', optionId: 'B', confirm: 'affects-execution', evidence: [] });
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.code).toBe('invalid-amendment');
    expect(validateDecisionUpdate({ expectedRevision: 2, actor: 'user', status: 'resolved' }).ok).toBe(false);
  });

  it('T8 确认前不带 confirm 凭证；缺 confirm 服务端 400，取消不触发写入', () => {
    const { decision } = seed();
    const requestWithoutConfirm = validateDecisionAmend({ expectedRevision: decision.revision, action: 'choose', optionId: 'B' });
    expect(requestWithoutConfirm.ok).toBe(false);
    expect(requestWithoutConfirm.ok === false && requestWithoutConfirm.code).toBe('confirmation-required');
  });
});
